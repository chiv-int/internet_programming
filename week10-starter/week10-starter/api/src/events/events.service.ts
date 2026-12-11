import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Event, Prisma } from '../generated/prisma/client.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import type { AuthUser } from '../auth/auth-user.js';



@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListEventsQuery = {}): Promise<Event[]> {
    const search = query.search?.trim();
    const where: Prisma.EventWhereInput = {
      category: query.category,
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };
    return this.prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
  }

  async findOne(id: number): Promise<Event> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException(`Event ${id} not found`);
    return event;
  }

  create(dto: CreateEventDto, organiser: AuthUser): Promise<Event> {
    return this.prisma.event.create({
      data: { ...dto, organiserId: organiser.id },
    });
  }

  async update(
    id: number,
    dto: UpdateEventDto,
    user: AuthUser,
  ): Promise<Event> {
    await this.findOwned(id, user);
    return this.prisma.event.update({ where: { id }, data: dto });
  }

  async remove(id: number, user: AuthUser): Promise<void> {
    await this.findOwned(id, user);
    await this.prisma.event.delete({ where: { id } });
  }

  private async findOwned(id: number, user: AuthUser): Promise<Event> {
    const event = await this.findOne(id);
    if (event.organiserId !== user.id) {
      throw new ForbiddenException(
        'Only the organiser of this event can change it',
      );
    }
    return event;
  }
}
