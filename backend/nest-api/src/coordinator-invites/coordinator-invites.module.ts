import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { CoordinatorInvitesController } from './coordinator-invites.controller';
import { CoordinatorInvitesService } from './coordinator-invites.service';

@Module({
  imports: [
    AuditLogsModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }]),
  ],
  controllers: [CoordinatorInvitesController],
  providers: [CoordinatorInvitesService],
})
export class CoordinatorInvitesModule {}
