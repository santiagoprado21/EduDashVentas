import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import FilterSelect from '../components/FilterSelect';
import DailyCompareChart from '../components/charts/DailyCompareChart';
import { SERIES } from '../components/charts/theme';
import type { Dataset } from '../lib/sales';
import { delta, monthDetail, netThroughDay, type MonthDetail } from '../lib/metrics';
import { fmtCOP, fmtDelta, fmtInt } from '../lib/format';

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

type Mode = 'daily' | 'cumulative';

const cumulative = (values: (number | null)[]) => {
  let sum = 0;
  return values.map((v) => (v == null ? null : (sum += v)));
};

function Delta({ value }: { value: number | null }) {
  if (value == null) return <span className="text-brand-text-muted">—</span>;
  return <span className={value >= 0 ? 'delta-positive' : 'delta-negative'}>{fmtDelta(value)}</span>;
}

export default function MonthPage({ ds }: { ds: Dataset }) {
  const lastYear = ds.lastDate.getFullYear();
  const [month, setMonth] = useState(ds.lastDate.getMonth() + 1);
  const [years, setYears] = useState<number[]>(() => ds.years.filter((y) => y >= lastYear - 1));
  const [mode, setMode] = useState<Mode>('cumulative');

  const colorOf = (year: number) => SERIES[Math.max(ds.years.indexOf(year), 0) % SERIES.length];
  const toggleYear = (year: number) =>
    setYears((ys) => (ys.includes(year) ? ys.filter((y) => y !== year) : [...ys, year].sort((a, b) => b - a)));

  const view = useMemo(() => {
    const details = new Map<number, MonthDetail>();
    const detailOf = (y: number) => {
      if (!details.has(y)) details.set(y, monthDetail(ds, y, month));
      return details.get(y)!;
    };
    const selected = [...years].sort((a, b) => b - a).map(detailOf);
    const partialDay = selected.find((d) => d.partialDay != null)?.partialDay ?? null;

    const chart = Array.from({ length: 31 }, (_, i) => ({ day: i + 1 }) as { day: number } & Record<string, number | null>);
    for (const d of selected) {
      const values = mode === 'cumulative' ? cumulative(d.daily) : d.daily;
      values.forEach((v, i) => (chart[i][String(d.year)] = v));
    }

    const rows = selected.map((d) => {
      const prev = ds.years.includes(d.year - 1) ? detailOf(d.year - 1) : null;
      const cutDay = d.partialDay;
      const net = d.summary.net;
      const prevNet = prev ? (cutDay ? netThroughDay(prev, cutDay) : prev.summary.net) : null;
      return {
        d,
        vsPrev: prevNet ? delta(net, prevNet) : null,
        throughDay: partialDay ? netThroughDay(d, partialDay) : null,
      };
    });

    return { selected, chart, rows, partialDay };
  }, [ds, month, years, mode]);

  const monthName = MONTH_NAMES[month - 1];

  return (
    <div className="flex flex-col gap-5">
      <div className="card px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <CalendarDays size={13} className="text-brand-text-muted" />
        <FilterSelect
          label="Mes"
          value={String(month)}
          options={MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m[0].toUpperCase() + m.slice(1) }))}
          onChange={(v) => setMonth(Number(v))}
        />
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-text-muted">Años</span>
          <div className="flex flex-wrap gap-1.5">
            {ds.years.map((y) => {
              const on = years.includes(y);
              return (
                <button
                  key={y}
                  onClick={() => toggleYear(y)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                    on
                      ? 'border-brand-navy bg-white text-brand-navy'
                      : 'border-brand-border bg-brand-bg text-brand-text-muted hover:border-brand-blue'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ background: on ? colorOf(y) : '#D5DCE6' }} />
                  {y}
                </button>
              );
            })}
          </div>
        </div>
        <div className="ml-auto flex rounded-lg border border-brand-border overflow-hidden text-[11px] font-semibold">
          {(
            [
              ['cumulative', 'Acumulado'],
              ['daily', 'Diario'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setMode(value)}
              className={`px-3 py-1.5 transition-colors ${
                mode === value ? 'bg-brand-navy text-white' : 'bg-brand-bg text-brand-text-secondary hover:text-brand-navy'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view.selected.length === 0 ? (
        <div className="card p-10 text-center text-[12px] text-brand-text-muted">Elige al menos un año</div>
      ) : (
        <>
          <div className="card p-4">
            <h2 className="section-title">
              {mode === 'cumulative' ? 'Venta acumulada' : 'Venta diaria'} · {monthName}
            </h2>
            <DailyCompareChart
              data={view.chart}
              monthLabel={monthName}
              series={view.selected.map((d) => ({
                key: String(d.year),
                color: colorOf(d.year),
                emphasis: d.year === view.selected[0].year,
              }))}
            />
            {view.partialDay && (
              <p className="text-[10px] text-brand-text-muted mt-2">
                {monthName[0].toUpperCase() + monthName.slice(1)} {lastYear} va hasta el día {view.partialDay}
              </p>
            )}
          </div>

          <div className="card p-4">
            <h2 className="section-title">Resumen de {monthName} por año</h2>
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-brand-border text-brand-text-secondary">
                  <th className="text-left font-semibold py-1.5">Año</th>
                  <th className="text-right font-semibold py-1.5">Venta del mes</th>
                  <th className="text-right font-semibold py-1.5" title="Contra el mismo mes del año anterior">
                    vs año anterior
                  </th>
                  {view.partialDay && (
                    <th className="text-right font-semibold py-1.5">Al día {view.partialDay}</th>
                  )}
                  <th className="text-right font-semibold py-1.5">Facturas</th>
                  <th className="text-right font-semibold py-1.5">Ticket prom.</th>
                  <th className="text-right font-semibold py-1.5">Unidades</th>
                  <th className="text-right font-semibold py-1.5">Días con venta</th>
                  <th className="text-right font-semibold py-1.5">Mejor día</th>
                </tr>
              </thead>
              <tbody>
                {view.rows.map(({ d, vsPrev, throughDay }, i) => (
                  <tr key={d.year} className={i % 2 ? 'bg-brand-bg/40' : 'bg-white'}>
                    <td className="py-1.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-brand-navy">
                        <span className="w-2 h-2 rounded-full" style={{ background: colorOf(d.year) }} />
                        {d.year}
                      </span>
                      {d.partialDay && <span className="ml-1.5 text-[9px] text-brand-text-muted">en curso</span>}
                    </td>
                    <td className="py-1.5 text-right font-semibold tabular-nums whitespace-nowrap">
                      {fmtCOP(d.summary.net)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      <Delta value={vsPrev} />
                    </td>
                    {view.partialDay && (
                      <td className="py-1.5 text-right tabular-nums whitespace-nowrap">
                        {throughDay != null ? fmtCOP(throughDay) : '—'}
                      </td>
                    )}
                    <td className="py-1.5 text-right tabular-nums">{fmtInt(d.summary.invoices)}</td>
                    <td className="py-1.5 text-right tabular-nums whitespace-nowrap">
                      {d.summary.invoices ? fmtCOP(d.summary.avgTicket) : '—'}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{fmtInt(d.summary.units)}</td>
                    <td className="py-1.5 text-right tabular-nums">{d.activeDays}</td>
                    <td className="py-1.5 text-right tabular-nums whitespace-nowrap">
                      {d.best ? (
                        <>
                          {fmtCOP(d.best.net)}
                          <span className="text-brand-text-muted"> · día {d.best.day}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[10px] text-brand-text-muted mt-3">
              {view.partialDay
                ? `En el mes en curso, "vs año anterior" compara contra los mismos ${view.partialDay} días.`
                : 'vs año anterior: contra el mismo mes del año previo.'}{' '}
              Aplican los filtros de vendedor, categoría, canal, prefijo y cliente.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
