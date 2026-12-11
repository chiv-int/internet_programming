import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { aUser } from '../testing/fixtures.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  let passwordHash: string;

  const jwt = { signAsync: vi.fn().mockResolvedValue('signed.token.here') };

  beforeAll(async () => {
    passwordHash = await argon2.hash('student-pass');
  });

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwt.signAsync.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('can be created', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('stores a lower-case email and an argon2 hash, never the password', async () => {
      prisma.user.create.mockImplementation(async ({ data }) =>
        aUser({ ...data }),
      );

      const result = await service.register({
        email: 'DARA@EXAMPLE.EDU',
        name: 'Dara',
        password: 'student-pass',
      });
      const stored = prisma.user.create.mock.calls[0]![0].data;

      expect(stored.email).toBe('dara@example.edu');
      expect(await argon2.verify(stored.passwordHash, 'student-pass')).toBe(
        true,
      );
      expect(stored.passwordHash).not.toBe('student-pass');
      expect(stored).not.toHaveProperty('password');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('409 if the email is taken, in any letter case', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());

      await expect(
        service.register({
          email: 'DARA@EXAMPLE.EDU',
          name: 'Another Dara',
          password: 'student-pass',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@example.edu' },
      });
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a token with the user id as `sub`, and returns the user without the hash', async () => {
      const user = aUser({ passwordHash });
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({ email: 'DARA@EXAMPLE.EDU', password: 'student-pass' }),
      ).resolves.toEqual({
        accessToken: 'signed.token.here',
        user: expect.not.objectContaining({ passwordHash }),
      });
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@example.edu' },
      });
      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: user.id,
        email: user.email,
        role: user.role,
      });
    });

    it('the same 401 for a wrong password and for an unknown email', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(aUser({ passwordHash }))
        .mockResolvedValueOnce(null);

      await expect(
        service.login({
          email: 'dara@example.edu',
          password: 'incorrect-password',
        }),
      ).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
      await expect(
        service.login({
          email: 'unknown@example.edu',
          password: 'student-pass',
        }),
      ).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('returns the user without the hash', async () => {
      const user = aUser();
      prisma.user.findUnique.mockResolvedValue(user);

      const result = await service.me(user.id);

      expect(result).toEqual({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      });
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('401 if the account was deleted after the token was issued', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me(3)).rejects.toThrow(UnauthorizedException);
    });
  });
});
