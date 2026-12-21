import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  MassTemplatesService,
  MAX_WEEKS_AHEAD,
} from '../mass-templates/mass-templates.service';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CalendarItemDto } from './dto/calendar-item.dto';
import { CalendarReportQueryDto } from './dto/calendar-report-query.dto';
import { assertValidRange } from '../common/utils/date-range.util';
import {
  brtDayEnd,
  brtDayStart,
  CalendarReportData,
  isRealYmd,
} from './utils/calendar-report.util';

const MAX_RANGE_DAYS = 366;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly massTemplatesService: MassTemplatesService,
  ) {}

  async findAll(query: CalendarQueryDto): Promise<CalendarItemDto[]> {
    const start = new Date(query.start);
    const end = new Date(query.end);
    assertValidRange(start, end, MAX_RANGE_DAYS); // 400 se invertido ou > 366 dias

    // A geração de recorrentes é efeito colateral de um GET público: se falhar,
    // a leitura NÃO pode cair (devolve o que já existe e registra o problema).
    try {
      await this.massTemplatesService.ensureGenerated(end);
    } catch (error) {
      this.logger.warn(
        `ensureGenerated falhou; devolvendo calendário sem geração. ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const [masses, events] = await Promise.all([
      this.prismaService.mass.findMany({
        where: { dateTime: { gte: start, lte: end } },
        select: { id: true, title: true, dateTime: true },
      }),
      this.prismaService.event.findMany({
        where: { startDate: { gte: start, lte: end }, status: 'ACTIVE' },
        select: { id: true, name: true, slug: true, startDate: true },
      }),
    ]);

    const massItems: CalendarItemDto[] = masses.map((mass) => ({
      id: mass.id,
      title: mass.title,
      date: mass.dateTime.toISOString(),
      type: 'mass',
    }));

    const eventItems: CalendarItemDto[] = events.map((event) => ({
      id: event.id,
      title: event.name,
      date: event.startDate.toISOString(),
      type: 'event',
      slug: event.slug,
    }));

    return [...massItems, ...eventItems].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }

  /** Dados do PDF da programação. Sem escalas nem voluntários (só o que é público). */
  async findForReport(
    query: CalendarReportQueryDto,
  ): Promise<CalendarReportData> {
    if (!isRealYmd(query.startDate) || !isRealYmd(query.endDate)) {
      throw new BadRequestException('Data inválida.');
    }
    const start = brtDayStart(query.startDate);
    const end = brtDayEnd(query.endDate);
    assertValidRange(start, end, MAX_RANGE_DAYS);

    try {
      await this.massTemplatesService.ensureGenerated(end);
    } catch (error) {
      this.logger.warn(
        `ensureGenerated falhou no relatório; seguindo sem geração. ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    const [masses, events] = await Promise.all([
      this.prismaService.mass.findMany({
        where: { dateTime: { gte: start, lte: end } },
        orderBy: { dateTime: 'asc' },
        select: { title: true, dateTime: true },
      }),
      // Evento que cruza o período entra; cancelado nunca entra.
      this.prismaService.event.findMany({
        where: {
          status: 'ACTIVE',
          OR: [
            { startDate: { gte: start, lte: end } },
            { startDate: { lt: start }, endDate: { gte: start } },
          ],
        },
        orderBy: { startDate: 'asc' },
        select: { name: true, startDate: true, endDate: true },
      }),
    ]);

    // Recorrentes só são geradas até MAX_WEEKS_AHEAD; além disso o PDF avisa.
    const generatedUntil = new Date(Date.now() + MAX_WEEKS_AHEAD * WEEK_MS);
    return {
      masses,
      events,
      recurrenceLimit: end > generatedUntil ? generatedUntil : null,
    };
  }
}
