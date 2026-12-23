import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ImageStorage } from './image-storage.js';
import type { Event, Prisma } from '../generated/prisma/client.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import type { AuthUser } from '../auth/auth-user.js';
import type { Page } from '../common/page.js';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: ImageStorage,
  ) {}

  async findAll(query: ListEventsQuery = {}): Promise<Page<Event>> {
    const { sort = 'startsAt', order = 'asc', page = 1, pageSize = 10 } = query;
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
    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: [{ [sort]: order }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.event.count({ where }),
    ]);
    return { items, total, page, pageSize };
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
    const event = await this.findOne(id); // 404 first
    if (event.organiserId !== user.id) {
      throw new ForbiddenException(
        'Only the organiser of this event can change it',
      );
    }
    return event;
  }

  async setImage(
    id: number,
    file: Express.Multer.File,
    user: AuthUser,
  ): Promise<Event> {
    const event = await this.findOwned(id, user);
    const imageUrl = await this.images.save(file);
    const updated = await this.prisma.event.update({
      where: { id },
      data: { imageUrl },
    });
    if (event.imageUrl) await this.images.remove(event.imageUrl); // the old picture
    return updated;
  }
}
