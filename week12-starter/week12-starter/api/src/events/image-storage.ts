import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

const EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

@Injectable()
export class ImageStorage {
  private readonly dir: string;

  constructor(config: ConfigService) {
    this.dir = resolve(config.getOrThrow<string>('UPLOAD_DIR'));
  }

  async save(file: Express.Multer.File): Promise<string> {
    const name = randomUUID() + EXTENSIONS[file.mimetype];
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, name), file.buffer);
    return `/uploads/${name}`;
  }

  async remove(url: string): Promise<void> {
    await rm(join(this.dir, basename(url)), { force: true });
  }
}
