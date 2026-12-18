import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export class CalendarReportQueryDto {
  @ApiProperty({
    example: '2026-10-01',
    description: 'Primeiro dia (AAAA-MM-DD)',
  })
  @Matches(YMD, { message: 'startDate deve estar no formato AAAA-MM-DD.' })
  startDate!: string;

  @ApiProperty({
    example: '2026-10-31',
    description: 'Último dia (AAAA-MM-DD)',
  })
  @Matches(YMD, { message: 'endDate deve estar no formato AAAA-MM-DD.' })
  endDate!: string;
}
