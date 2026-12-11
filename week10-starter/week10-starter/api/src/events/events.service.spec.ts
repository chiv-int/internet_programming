import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from './events.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { anEvent, club, organiser } from '../testing/fixtures.js';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [EventsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EventsService);
  });

  describe('findAll', () => {
    it('without filters: all events, soonest first', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll();
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('search looks in the title and the location, ignoring case and spaces around it', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '  Git  ' });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: {
          category: undefined,
          OR: [
            { title: { contains: 'Git', mode: 'insensitive' } },
            { location: { contains: 'Git', mode: 'insensitive' } },
          ],
        },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('an empty search is no search', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '   ' });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });
  });

  it('create sets the organiser from the logged-in user', async () => {
    const input = {
      title: 'New event',
      category: 'talk' as const,
      startsAt: new Date('2026-12-01T10:00:00.000Z'),
      location: 'Lab 1',
      capacity: 20,
      description: 'A talk',
    };
    const created = anEvent({ ...input, organiserId: organiser.id });
    prisma.event.create.mockResolvedValue(created);

    await expect(service.create(input, organiser)).resolves.toBe(created);
    expect(prisma.event.create).toHaveBeenCalledWith({
      data: { ...input, organiserId: organiser.id },
    });
  });

  describe('update and remove: only the event’s own organiser', () => {
    it('the owner may update', async () => {
      const event = anEvent({ organiserId: organiser.id });
      const changes = { title: 'Updated event' };
      prisma.event.findUnique.mockResolvedValue(event);
      prisma.event.update.mockResolvedValue({ ...event, ...changes });

      await expect(
        service.update(event.id, changes, organiser),
      ).resolves.toMatchObject(changes);
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: event.id },
        data: changes,
      });
    });

    it('another organiser gets 403 and nothing is written', async () => {
      prisma.event.findUnique.mockResolvedValue(
        anEvent({ organiserId: organiser.id }),
      );

      await expect(
        service.update(2, { title: 'Not allowed' }, club),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.event.update).not.toHaveBeenCalled();
    });

    it('a missing event is 404 before any ownership check', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(
        service.update(404, { title: 'Not found' }, club),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.event.update).not.toHaveBeenCalled();
    });

    it('the owner may remove an event', async () => {
      const event = anEvent({ organiserId: organiser.id });
      prisma.event.findUnique.mockResolvedValue(event);

      await expect(service.remove(event.id, organiser)).resolves.toBeUndefined();

      expect(prisma.event.delete).toHaveBeenCalledWith({
        where: { id: event.id },
      });
    });
  });
});
