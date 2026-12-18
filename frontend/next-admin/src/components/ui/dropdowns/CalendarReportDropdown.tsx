'use client';

import { useRef, useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import ActionButton from '@/components/ui/buttons/ActionButton';
import { useOnClickOutside } from '@/hooks/ui/useOnClickOutside';

interface CalendarReportDropdownProps {
  /** Dia selecionado na grade, AAAA-MM-DD. */
  dayYmd: string;
  /** Primeiro e último dia do mês exibido, AAAA-MM-DD. */
  monthStartYmd: string;
  monthEndYmd: string;
}

const MAX_DAYS = 366;

function daysBetween(a: string, b: string) {
  return (new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86_400_000;
}

async function readError(res: Response): Promise<string> {
  const body = await res.json().catch(() => null);
  const msg = body && typeof body.message === 'string' ? body.message : '';
  return msg || 'Não foi possível gerar a programação. Tente de novo.';
}

async function downloadPdf(startDate: string, endDate: string) {
  const query = new URLSearchParams({ startDate, endDate });
  const res = await fetch(`/api/calendar/report/export?${query.toString()}`);
  if (!res.ok) throw new Error(await readError(res));

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `programacao-${startDate}_${endDate}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default function CalendarReportDropdown({
  dayYmd,
  monthStartYmd,
  monthEndYmd,
}: CalendarReportDropdownProps) {
  const [open, setOpen] = useState(false);
  const [choosingPeriod, setChoosingPeriod] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useOnClickOutside(ref, () => close());

  function close() {
    setOpen(false);
    setChoosingPeriod(false);
    setError(null);
  }

  async function run(startDate: string, endDate: string) {
    setError(null);
    setLoading(true);
    try {
      await downloadPdf(startDate, endDate);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível gerar a programação.');
    } finally {
      setLoading(false);
    }
  }

  function handlePeriod() {
    if (!from || !to) return setError('Escolha a data de início e a data de fim.');
    if (from > to) return setError('A data de início deve ser antes da data de fim.');
    if (daysBetween(from, to) > MAX_DAYS) {
      return setError(`Escolha um período de até ${MAX_DAYS} dias.`);
    }
    void run(from, to);
  }

  const itemClass =
    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-50 disabled:opacity-50';

  return (
    <div className="relative" ref={ref}>
      <ActionButton
        action={{
          label: 'Baixar programação',
          icon: ChevronDown,
          iconPosition: 'right',
          onClick: () => (open ? close() : setOpen(true)),
        }}
      />

      {open && (
        <div className="absolute right-0 top-full z-10 mt-2 w-64 rounded-[12px] border border-gray-200 bg-white p-1 shadow-lg">
          {!choosingPeriod ? (
            <>
              <button onClick={() => run(dayYmd, dayYmd)} disabled={loading} className={itemClass}>
                <FileText size={14} />
                {loading ? 'Gerando...' : 'Dia selecionado'}
              </button>
              <button
                onClick={() => run(monthStartYmd, monthEndYmd)}
                disabled={loading}
                className={itemClass}
              >
                <FileText size={14} />
                Mês exibido
              </button>
              <button
                onClick={() => {
                  setError(null);
                  setChoosingPeriod(true);
                }}
                disabled={loading}
                className={itemClass}
              >
                <FileText size={14} />
                Escolher período
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2 p-2">
              <label className="text-xs text-gray-600">
                De
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm"
                />
              </label>
              <label className="text-xs text-gray-600">
                Até
                <input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 px-2 py-1 text-sm"
                />
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setChoosingPeriod(false);
                    setError(null);
                  }}
                  disabled={loading}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Voltar
                </button>
                <button
                  onClick={handlePeriod}
                  disabled={loading}
                  className="flex-1 rounded-lg bg-gray-900 px-3 py-2 text-sm text-white disabled:opacity-50"
                >
                  {loading ? 'Gerando...' : 'Baixar'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="px-3 pb-2 pt-1 text-xs text-red-600">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}