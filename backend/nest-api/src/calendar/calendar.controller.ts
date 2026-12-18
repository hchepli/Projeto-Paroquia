import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';
import { CalendarService } from './calendar.service';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CalendarReportQueryDto } from './dto/calendar-report-query.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLE_NAMES } from '../common/constrants/role-names.constants';
import { buildCalendarPdf } from './utils/calendar-pdf.util';

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Public()
  @Get()
  findAll(@Query() query: CalendarQueryDto) {
    return this.calendarService.findAll(query);
  }

  /** PDF da programação (dia, período ou mês). Só admin; sem nomes escalados. */
  @ApiBearerAuth()
  @Roles(ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA, ROLE_NAMES.COORDENADOR)
  @Get('report/export')
  async exportReport(
    @Query() query: CalendarReportQueryDto,
    @Res() res: Response,
  ) {
    const data = await this.calendarService.findForReport(query);
    const doc = buildCalendarPdf(data, {
      startDate: query.startDate,
      endDate: query.endDate,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="programacao-${query.startDate}_${query.endDate}.pdf"`,
    );
    doc.pipe(res);
    doc.end();
  }
}
