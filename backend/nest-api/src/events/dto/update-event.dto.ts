// src/events/dto/update-event.dto.ts
import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { EventStatus } from '../../../generated/prisma/client';
import { CreateEventDto } from './create-event.dto';

export class UpdateEventDto extends PartialType(CreateEventDto) {
  @ApiPropertyOptional({
    description: 'Status do evento (RN — cancelamento sem exclusão)',
    enum: EventStatus,
    example: EventStatus.CANCELLED,
  })
  @IsEnum(EventStatus)
  @IsOptional()
  status?: EventStatus;

  @ApiPropertyOptional({
    description:
      'Remove a capa própria do evento (volta ao fallback do álbum). Ignorado se uma imagem nova for enviada.',
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  removeCover?: boolean;
}
