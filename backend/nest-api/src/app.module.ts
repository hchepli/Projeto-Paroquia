import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { VolunteersModule } from './volunteers/volunteers.module';
import { MassesModule } from './masses/masses.module';
import { EventsModule } from './events/events.module';
import { CategoriesModule } from './categories/categories.module';
import { SchedulesModule } from './schedules/schedules.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { AlbumsModule } from './albums/albums.module';
import { PhotosModule } from './photos/photos.module';
import { SacramentsModule } from './sacraments/sacraments.module';
import { PastoralGroupsModule } from './pastoral-groups/pastoral-groups.module';
import { AttendanceConfirmationsModule } from './attendance-confirmations/attendance-confirmations.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { ScheduleAssignmentModule } from './schedule-assignment/schedule-assignment.module';
import { PermissionModule } from './permission/permission.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guards';
import { StorageModule } from './storage/storage.module';
import { CalendarModule } from './calendar/calendar.module';
import { AuditInterceptor } from './audit-logs/interceptors/audit.interceptor';
import {
  envValidationSchema,
  envValidationOptions,
} from './config/env.validation';
import { HealthModule } from './health/health.module';
import { ContactMessagesModule } from './contact-messages/contact-messages.module';
import { NewsletterSubscribersModule } from './newsletter-subscribers/newsletter-subscribers.module';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { buildLoggerParams } from './common/logging/logger.config';
import { CoordinatorInvitesModule } from './coordinator-invites/coordinator-invites.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
      validationOptions: envValidationOptions,
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildLoggerParams,
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    RolesModule,
    VolunteersModule,
    MassesModule,
    EventsModule,
    CategoriesModule,
    SchedulesModule,
    AnnouncementsModule,
    AlbumsModule,
    PhotosModule,
    SacramentsModule,
    PastoralGroupsModule,
    AttendanceConfirmationsModule,
    AuditLogsModule,
    ScheduleAssignmentModule,
    PermissionModule,
    StorageModule,
    CalendarModule,
    ContactMessagesModule,
    NewsletterSubscribersModule,
    CoordinatorInvitesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
