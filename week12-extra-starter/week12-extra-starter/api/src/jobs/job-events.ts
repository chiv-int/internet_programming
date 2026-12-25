import { Injectable, type MessageEvent } from '@nestjs/common';
import { Observable, Subject, map } from 'rxjs';
import type { JobMessage } from './print-job.js';

@Injectable()
export class JobEvents {
  private readonly messages = new Subject<JobMessage>();

  publish(message: JobMessage): void {
    this.messages.next(message);
  }

  stream(): Observable<MessageEvent> {
    return this.messages.pipe(map((message) => ({
      type: message.type,
      data: message.data,
    })));
  }
}
