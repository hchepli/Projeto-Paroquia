import { Test } from '@nestjs/testing';
import { BadRequestException, Logger } from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { PrismaService } from '../prisma/prisma.service';
import { MassTemplatesService } from '../mass-templates/mass-templates.service';

const RANGE = {
  start: '2026-11-01T00:00:00.000Z',
  end: '2026-11-30T23:59:59.999Z',
};

describe('CalendarService', () => {
  let service: CalendarService;
  let prisma: any;
  let templates: any;
  let warnSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.resetAllMocks();
    warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    prisma = {
      mass: { findMany: jest.fn().mockResolvedValue([]) },
      event: { findMany: jest.fn().mockResolvedValue([]) },
    };
    templates = { ensureGenerated: jest.fn().mockResolvedValue(undefined) };

    const mod = await Test.createTestingModule({
      providers: [
        CalendarService,
        { provide: PrismaService, useValue: prisma },
        { provide: MassTemplatesService, useValue: templates },
      ],
    }).compile();
    service = mod.get(CalendarService);
  });

  describe('findAll', () => {
    it('400 se start > end, sem gerar nem consultar', async () => {
      await expect(
        service.findAll({ start: RANGE.end, end: RANGE.start }),
      ).rejects.toThrow(BadRequestException);
      expect(templates.ensureGenerated).not.toHaveBeenCalled();
      expect(prisma.mass.findMany).not.toHaveBeenCalled();
    });

    it('400 se a janela passa de 366 dias', async () => {
      await expect(
        service.findAll({
          start: '2026-01-01T00:00:00.000Z',
          end: '2027-03-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(templates.ensureGenerated).not.toHaveBeenCalled();
    });

    it('chama ensureGenerated com o fim do período, ANTES de consultar', async () => {
      await service.findAll(RANGE);
      expect(templates.ensureGenerated).toHaveBeenCalledWith(
        new Date(RANGE.end),
      );
      expect(
        templates.ensureGenerated.mock.invocationCallOrder[0],
      ).toBeLessThan(prisma.mass.findMany.mock.invocationCallOrder[0]);
    });

    it('junta Missas e Eventos ordenados por data, com type correto', async () => {
      prisma.mass.findMany.mockResolvedValue([
        { id: 1, title: 'Missa B', dateTime: new Date('2026-11-10T22:00:00Z') },
        { id: 2, title: 'Missa A', dateTime: new Date('2026-11-02T22:00:00Z') },
      ]);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 7,
          name: 'Festa',
          slug: 'festa',
          startDate: new Date('2026-11-05T20:00:00Z'),
        },
      ]);

      const r = await service.findAll(RANGE);

      expect(r.map((i) => `${i.type}:${i.id}`)).toEqual([
        'mass:2',
        'event:7',
        'mass:1',
      ]);
      expect(r[1]).toEqual({
        id: 7,
        title: 'Festa',
        date: '2026-11-05T20:00:00.000Z',
        type: 'event',
        slug: 'festa',
      });
    });

    it('só consulta eventos ACTIVE dentro do período', async () => {
      await service.findAll(RANGE);
      expect(prisma.event.findMany.mock.calls[0][0].where).toEqual({
        startDate: { gte: new Date(RANGE.start), lte: new Date(RANGE.end) },
        status: 'ACTIVE',
      });
    });

    it('se ensureGenerated falhar, ainda devolve a lista e registra warn', async () => {
      templates.ensureGenerated.mockRejectedValue(new Error('db off'));
      prisma.mass.findMany.mockResolvedValue([
        { id: 1, title: 'Missa', dateTime: new Date('2026-11-10T22:00:00Z') },
      ]);

      const r = await service.findAll(RANGE);

      expect(r).toHaveLength(1);
      expect(warnSpy).toHaveBeenCalled();
    });
  });

  describe('findForReport', () => {
    const Q = { startDate: '2026-10-01', endDate: '2026-10-31' };
    const START = new Date('2026-10-01T03:00:00.000Z');
    const END = new Date('2026-11-01T02:59:59.999Z');

    it('400 para data que não existe', async () => {
      await expect(
        service.findForReport({
          startDate: '2026-02-31',
          endDate: '2026-03-10',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.mass.findMany).not.toHaveBeenCalled();
    });

    it('400 se início depois do fim, sem gerar nem consultar', async () => {
      await expect(
        service.findForReport({
          startDate: '2026-10-31',
          endDate: '2026-10-01',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(templates.ensureGenerated).not.toHaveBeenCalled();
      expect(prisma.mass.findMany).not.toHaveBeenCalled();
    });

    it('400 se passa de 366 dias', async () => {
      await expect(
        service.findForReport({
          startDate: '2026-01-01',
          endDate: '2027-03-01',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(templates.ensureGenerated).not.toHaveBeenCalled();
    });

    it('missas: início e fim do dia no horário de Brasília', async () => {
      await service.findForReport(Q);
      expect(prisma.mass.findMany.mock.calls[0][0].where).toEqual({
        dateTime: { gte: START, lte: END },
      });
    });

    it('eventos: só ACTIVE e inclui o que cruza o início do período', async () => {
      await service.findForReport(Q);
      expect(prisma.event.findMany.mock.calls[0][0].where).toEqual({
        status: 'ACTIVE',
        OR: [
          { startDate: { gte: START, lte: END } },
          { startDate: { lt: START }, endDate: { gte: START } },
        ],
      });
    });

    it('não pede escalas nem voluntários', async () => {
      await service.findForReport(Q);
      const select = JSON.stringify([
        prisma.mass.findMany.mock.calls[0][0].select,
        prisma.event.findMany.mock.calls[0][0].select,
      ]);
      expect(select).not.toMatch(/schedule|volunteer|assignment/i);
    });

    it('gera recorrentes com o fim do período, ANTES de consultar', async () => {
      await service.findForReport(Q);
      expect(templates.ensureGenerated).toHaveBeenCalledWith(END);
      expect(
        templates.ensureGenerated.mock.invocationCallOrder[0],
      ).toBeLessThan(prisma.mass.findMany.mock.invocationCallOrder[0]);
    });

    it('se ensureGenerated falhar, ainda devolve os dados e registra warn', async () => {
      templates.ensureGenerated.mockRejectedValue(new Error('db off'));
      prisma.mass.findMany.mockResolvedValue([
        { title: 'Missa', dateTime: new Date('2026-10-10T22:00:00Z') },
      ]);

      const r = await service.findForReport(Q);

      expect(r.masses).toHaveLength(1);
      expect(warnSpy).toHaveBeenCalled();
    });

    it('recurrenceLimit: null perto, preenchido além das semanas geradas', async () => {
      const proximo = await service.findForReport(Q);
      expect(proximo.recurrenceLimit).toBeNull();

      const distante = await service.findForReport({
        startDate: '2099-01-01',
        endDate: '2099-01-31',
      });
      expect(distante.recurrenceLimit).toBeInstanceOf(Date);
    });
  });
});
