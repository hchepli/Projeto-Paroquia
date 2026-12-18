import {
  brtDayEnd,
  brtDayStart,
  buildMonthPages,
  dayKeyBR,
  fmtHour,
  isRealYmd,
} from './calendar-report.util';

const cell = (
  pages: ReturnType<typeof buildMonthPages>,
  p: number,
  day: number,
) => pages[p].weeks.flat().find((c) => c.day === day)!;

describe('calendar-report.util', () => {
  it('dayKeyBR usa o dia de Brasília (22h30 BRT ainda é o dia anterior em UTC+)', () => {
    expect(dayKeyBR(new Date('2026-10-05T01:30:00Z'))).toBe('2026-10-04');
  });

  it('fmtHour: 19h30, 19h e 8h', () => {
    expect(fmtHour(new Date('2026-10-05T22:30:00Z'))).toBe('19h30');
    expect(fmtHour(new Date('2026-10-05T22:00:00Z'))).toBe('19h');
    expect(fmtHour(new Date('2026-10-05T11:00:00Z'))).toBe('8h');
  });

  it('início e fim do dia no fuso de Brasília', () => {
    expect(brtDayStart('2026-10-01').toISOString()).toBe(
      '2026-10-01T03:00:00.000Z',
    );
    expect(brtDayEnd('2026-10-01').toISOString()).toBe(
      '2026-10-02T02:59:59.999Z',
    );
  });

  it('isRealYmd recusa data que não existe', () => {
    expect(isRealYmd('2026-02-31')).toBe(false);
    expect(isRealYmd('2026-02-28')).toBe(true);
  });

  it('outubro/2026: 5 semanas, dia 1 na quinta, espaços vazios antes', () => {
    const pages = buildMonthPages('2026-10-01', '2026-10-31', [], []);
    expect(pages).toHaveLength(1);
    expect(pages[0].label).toBe('Outubro');
    expect(pages[0].weeks).toHaveLength(5);
    expect(pages[0].weeks[0][0].day).toBeNull();
    expect(pages[0].weeks[0][3].day).toBe(1);
    expect(pages[0].lastYmd).toBe('2026-10-31');
  });

  it('coloca a missa no dia certo, com hora e título', () => {
    const pages = buildMonthPages(
      '2026-10-01',
      '2026-10-31',
      [{ title: 'Missa', dateTime: new Date('2026-10-06T22:30:00Z') }],
      [],
    );
    expect(cell(pages, 0, 6).items).toEqual(['19h30 – Missa']);
    expect(pages[0].massCount).toBe(1);
  });

  it('ordena os itens do dia por horário, misturando missa e evento', () => {
    const pages = buildMonthPages(
      '2026-10-01',
      '2026-10-31',
      [
        { title: 'Noite', dateTime: new Date('2026-10-06T22:00:00Z') },
        { title: 'Manhã', dateTime: new Date('2026-10-06T11:00:00Z') },
      ],
      [
        {
          name: 'Tarde',
          startDate: new Date('2026-10-06T17:00:00Z'),
          endDate: null,
        },
      ],
    );
    expect(cell(pages, 0, 6).items).toEqual([
      '8h – Manhã',
      '14h – Tarde',
      '19h – Noite',
    ]);
  });

  it('período parcial: dias fora ficam inativos e não entram na contagem', () => {
    const pages = buildMonthPages(
      '2026-10-05',
      '2026-10-10',
      [
        { title: 'Fora', dateTime: new Date('2026-10-03T22:00:00Z') },
        { title: 'Dentro', dateTime: new Date('2026-10-07T22:00:00Z') },
      ],
      [],
    );
    expect(cell(pages, 0, 4).active).toBe(false);
    expect(cell(pages, 0, 5).active).toBe(true);
    expect(cell(pages, 0, 10).active).toBe(true);
    expect(cell(pages, 0, 11).active).toBe(false);
    expect(cell(pages, 0, 3).items).toEqual([]);
    expect(pages[0].massCount).toBe(1);
  });

  it('evento de vários dias mostra "de dia X até dia Y" no primeiro dia', () => {
    const pages = buildMonthPages(
      '2026-10-01',
      '2026-10-31',
      [],
      [
        {
          name: 'Retiro',
          startDate: new Date('2026-10-10T13:00:00Z'),
          endDate: new Date('2026-10-12T20:00:00Z'),
        },
      ],
    );
    expect(cell(pages, 0, 10).items).toEqual([
      '10h – Retiro (de 10/10 até 12/10)',
    ]);
    expect(cell(pages, 0, 11).items).toEqual([]);
  });

  it('evento que começou antes do período aparece no primeiro dia, sem hora', () => {
    const pages = buildMonthPages(
      '2026-10-01',
      '2026-10-31',
      [],
      [
        {
          name: 'Retiro',
          startDate: new Date('2026-09-30T13:00:00Z'),
          endDate: new Date('2026-10-02T20:00:00Z'),
        },
      ],
    );
    expect(cell(pages, 0, 1).items).toEqual(['Retiro (de 30/09 até 02/10)']);
  });

  it('período entre dois meses gera uma página por mês', () => {
    const pages = buildMonthPages('2026-10-20', '2026-11-05', [], []);
    expect(pages.map((p) => p.label)).toEqual(['Outubro', 'Novembro']);
    expect(cell(pages, 0, 19).active).toBe(false);
    expect(cell(pages, 0, 20).active).toBe(true);
    expect(cell(pages, 1, 5).active).toBe(true);
    expect(cell(pages, 1, 6).active).toBe(false);
  });
});
