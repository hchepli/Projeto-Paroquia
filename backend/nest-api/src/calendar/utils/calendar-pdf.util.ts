import PDFDocument from 'pdfkit';
import { formatDateTimeBR } from '../../schedules/utils/schedule-export.util';
import {
  buildMonthPages,
  CalendarCell,
  CalendarMonthPage,
  CalendarReportData,
  dayKeyBR,
  formatDateBR,
} from './calendar-report.util';

const WEEKDAYS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];
const MARGIN = 24;
const PAD = 3;
const FONT_MAX = 8;
const FONT_MIN = 5.5;
const WEEKDAY_H = 16;
const COUNT_H = 16;
const STAMP_RESERVE = 18;

export function buildCalendarPdf(
  data: CalendarReportData,
  period: { startDate: string; endDate: string },
): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: MARGIN,
    bufferPages: true,
  });
  const pages = buildMonthPages(
    period.startDate,
    period.endDate,
    data.masses,
    data.events,
  );
  const left = MARGIN;
  const tableW = doc.page.width - 2 * MARGIN;
  const colW = tableW / 7;
  const bottomLimit = () => doc.page.height - MARGIN - STAMP_RESERVE;
  const limitKey = data.recurrenceLimit ? dayKeyBR(data.recurrenceLimit) : null;

  const cellHeight = (c: CalendarCell, fs: number) => {
    doc.font('Helvetica').fontSize(fs);
    const text = c.items.reduce(
      (sum, t) => sum + doc.heightOfString(t, { width: colW - 2 * PAD }) + 1,
      0,
    );
    return PAD * 2 + fs + 2 + text;
  };

  const drawWeekdays = (y: number) => {
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#000');
    WEEKDAYS.forEach((label, i) => {
      const x = left + i * colW;
      doc
        .lineWidth(0.5)
        .strokeColor('#000')
        .rect(x, y, colW, WEEKDAY_H)
        .stroke();
      doc.text(label, x, y + 4, {
        width: colW,
        align: 'center',
        lineBreak: false,
      });
    });
  };

  const drawMonth = (pg: CalendarMonthPage) => {
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#000');
    doc.text('Paróquia — Atividades pastorais previstas', left, MARGIN, {
      width: tableW,
      align: 'center',
    });
    doc
      .fontSize(10)
      .text(
        `Calendário ${pg.year}  ·  Mês: ${pg.label.toUpperCase()}`,
        left,
        doc.y + 2,
        { width: tableW, align: 'center' },
      );
    if (limitKey && pg.lastYmd > limitKey && data.recurrenceLimit) {
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#444')
        .text(
          `Atenção: as missas recorrentes só foram geradas até ${formatDateBR(data.recurrenceLimit)}; depois dessa data podem faltar.`,
          left,
          doc.y + 2,
          { width: tableW, align: 'center' },
        );
      doc.fillColor('#000');
    }

    let y = doc.y + 8;
    drawWeekdays(y);
    y += WEEKDAY_H;

    // Maior letra em que o mês cabe numa folha; no mínimo FONT_MIN (aí continua na próxima).
    const avail = bottomLimit() - y - COUNT_H;
    let fs = FONT_MAX;
    let heights: number[] = [];
    for (; ; fs -= 0.5) {
      heights = pg.weeks.map((w) =>
        Math.max(...w.map((c) => cellHeight(c, fs))),
      );
      const sum = heights.reduce((a, b) => a + b, 0);
      if (sum <= avail) {
        const extra = (avail - sum) / pg.weeks.length;
        heights = heights.map((h) => h + extra);
        break;
      }
      if (fs <= FONT_MIN) break;
    }

    pg.weeks.forEach((week, w) => {
      const h = heights[w];
      if (y + h > bottomLimit()) {
        doc.addPage();
        y = MARGIN;
        drawWeekdays(y);
        y += WEEKDAY_H;
      }
      week.forEach((c, i) => {
        const x = left + i * colW;
        doc
          .lineWidth(0.5)
          .strokeColor(c.active ? '#000' : '#bbb')
          .rect(x, y, colW, h)
          .stroke();
        if (c.day === null || !c.active) return;
        doc
          .font('Helvetica-Bold')
          .fontSize(fs + 1)
          .fillColor('#000');
        doc.text(String(c.day), x + PAD, y + PAD, {
          width: colW - 2 * PAD,
          lineBreak: false,
        });
        let cy = y + PAD + fs + 2;
        doc.font('Helvetica').fontSize(fs);
        for (const t of c.items) {
          doc.text(t, x + PAD, cy, { width: colW - 2 * PAD });
          cy += doc.heightOfString(t, { width: colW - 2 * PAD }) + 1;
        }
      });
      y += h;
    });

    if (y + COUNT_H > bottomLimit()) {
      doc.addPage();
      y = MARGIN;
    }
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#000');
    doc.text(
      `${pg.massCount} ${pg.massCount === 1 ? 'Celebração Eucarística' : 'Celebrações Eucarísticas'}`,
      left,
      y + 5,
      { width: tableW, lineBreak: false },
    );
  };

  pages.forEach((pg, idx) => {
    if (idx > 0) doc.addPage();
    drawMonth(pg);
  });

  // Rodapé: margem inferior zerada para o PDFKit não criar página em branco.
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    const m = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#888')
      .text(
        `Gerado em ${formatDateTimeBR(new Date())} — Página ${i + 1} de ${range.count}`,
        left,
        doc.page.height - 18,
        { width: tableW, align: 'right', lineBreak: false },
      );
    doc.page.margins.bottom = m;
  }
  return doc;
}
