import { Global, Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway.js';
import { RemindersService } from './reminders.service.js';

@Global()
@Module({
  providers: [RealtimeGateway, RemindersService],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
