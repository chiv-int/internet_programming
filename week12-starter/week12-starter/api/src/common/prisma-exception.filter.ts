import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../generated/prisma/client.js';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const http = toHttpException(exception);
    super.catch(http ?? exception, host);
  }
}

export function toHttpException(
  e: Prisma.PrismaClientKnownRequestError,
): HttpException | undefined {
  switch (e.code) {
    case 'P2002': // unique constraint
      return new ConflictException('This already exists');
    case 'P2025': // the row to update or delete was not found
      return new NotFoundException('Not found');
    case 'P2003': // foreign key: the related row does not exist
      return new ConflictException('A related record is missing');
    default:
      return undefined;
  }
}
