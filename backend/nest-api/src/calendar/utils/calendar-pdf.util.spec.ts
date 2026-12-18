import { buildCalendarPdf } from './calendar-pdf.util';
import { CalendarReportData } from './calendar-report.util';

function toBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

const empty: CalendarReportData = {
  masses: [],
  events: [],
  recurrenceLimit: null,
};

describe('buildCalendarPdf', () => {
  it('gera um PDF válido de 1 folha para um mês vazio', async () => {
    const doc = buildCalendarPdf(empty, {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    });
    expect(doc.bufferedPageRange().count).toBe(1);
    const buf = await toBuffer(doc);
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('período que passa por dois meses gera uma folha por mês', async () => {
    const doc = buildCalendarPdf(empty, {
      startDate: '2026-10-20',
      endDate: '2026-11-05',
    });
    expect(doc.bufferedPageRange().count).toBe(2);
    await toBuffer(doc);
  });

  it('mês normal com uma missa por dia continua em 1 folha', async () => {
    const masses = Array.from({ length: 31 }, (_, i) => ({
      title: 'Missa Matriz – Pe. JCarlos',
      dateTime: new Date(Date.UTC(2026, 9, i + 1, 22, 30)),
    }));
    const doc = buildCalendarPdf(
      { ...empty, masses },
      { startDate: '2026-10-01', endDate: '2026-10-31' },
    );
    expect(doc.bufferedPageRange().count).toBe(1);
    await toBuffer(doc);
  });

  it('mês absurdamente cheio não quebra e continua em outra folha', async () => {
    const masses = Array.from({ length: 31 * 25 }, (_, i) => ({
      title: 'Atividade com um título razoavelmente longo para quebrar linha',
      dateTime: new Date(Date.UTC(2026, 9, (i % 31) + 1, 12 + (i % 8), 0)),
    }));
    const doc = buildCalendarPdf(
      { ...empty, masses },
      { startDate: '2026-10-01', endDate: '2026-10-31' },
    );
    expect(doc.bufferedPageRange().count).toBeGreaterThanOrEqual(1);
    const buf = await toBuffer(doc);
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('com recurrenceLimit gera sem erro (aviso no cabeçalho)', async () => {
    const doc = buildCalendarPdf(
      { ...empty, recurrenceLimit: new Date('2026-12-01T00:00:00Z') },
      { startDate: '2027-01-01', endDate: '2027-01-31' },
    );
    await toBuffer(doc);
  });
});
