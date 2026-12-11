import { Test } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { aBooking, anEvent, dara } from '../testing/fixtures.js';



describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BookingsService);
  });

  describe('create', () => {


    it('adds the seats only if they still fit, then saves the booking for the logged-in user', async () => {
      prisma.event.findUnique.mockResolvedValue(
        anEvent({ capacity: 30, booked: 27 }),
      );
      prisma.event.updateMany.mockResolvedValue({ count: 1 });
      prisma.booking.create.mockResolvedValue(aBooking());

      await service.create(2, { seats: 2 }, dara);

      expect(prisma.event.updateMany).toHaveBeenCalledWith({
        where: { id: 2, booked: { lte: 28 } },
        data: { booked: { increment: 2 } },
      });
      expect(prisma.booking.create).toHaveBeenCalledWith({
        data: { seats: 2, eventId: 2, userId: dara.id },
      });
    });


    it('404 when the event does not exist, without writing anything', async () => {
      prisma.event.findUnique.mockResolvedValue(null);
      await expect(service.create(99, { seats: 1 }, dara)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.event.updateMany).not.toHaveBeenCalled();
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('409 with the number of seats left when the update changed no row', async () => {
      prisma.event.findUnique.mockResolvedValue(
        anEvent({ capacity: 30, booked: 29 }),
      );
      prisma.event.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.create(2, { seats: 2 }, dara),
      ).rejects.toThrow('Only 1 seat(s) left');
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('never says a negative number of seats is left', async () => {
      prisma.event.findUnique.mockResolvedValue(
        anEvent({ capacity: 10, booked: 12 }),
      );
      prisma.event.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.create(2, { seats: 1 }, dara),
      ).rejects.toThrow('Only 0 seat(s) left');
    });

    it('turns the unique constraint error (P2002) into 409 "already booked"', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent());
      prisma.event.updateMany.mockResolvedValue({ count: 1 });
      prisma.booking.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed',
          { code: 'P2002', clientVersion: 'test' },
        ),
      );

      await expect(
        service.create(2, { seats: 1 }, dara),
      ).rejects.toThrow(new ConflictException('You already booked this event'));
    });

    it('lets other database errors through unchanged (they become a 500)', async () => {
      const databaseError = new Error('Database unavailable');
      prisma.event.findUnique.mockRejectedValue(databaseError);

      await expect(service.create(2, { seats: 1 }, dara)).rejects.toBe(
        databaseError,
      );
    });
  });

  describe('findOne and remove', () => {
    it('returns my own booking', async () => {
      const booking = aBooking({ userId: dara.id });
      prisma.booking.findUnique.mockResolvedValue(booking);

      await expect(service.findOne(booking.id, dara)).resolves.toBe(booking);
      expect(prisma.booking.findUnique).toHaveBeenCalledWith({
        where: { id: booking.id },
      });
    });

    it('403 for someone else’s booking, 404 for a missing one', async () => {
      prisma.booking.findUnique.mockResolvedValue(aBooking({ userId: 99 }));
      await expect(service.findOne(10, dara)).rejects.toThrow(
        ForbiddenException,
      );

      prisma.booking.findUnique.mockResolvedValue(null);
      await expect(service.findOne(404, dara)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('remove deletes the booking and gives the seats back, in one transaction', async () => {
      const booking = aBooking({ userId: dara.id, seats: 2, eventId: 7 });
      prisma.booking.findUnique.mockResolvedValue(booking);

      await service.remove(booking.id, dara);

      expect(prisma.booking.delete).toHaveBeenCalledWith({
        where: { id: booking.id },
      });
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: booking.eventId },
        data: { booked: { decrement: booking.seats } },
      });
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.$transaction).toHaveBeenCalledWith([undefined, undefined]);
    });
  });
});
