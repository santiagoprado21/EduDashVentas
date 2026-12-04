import { useMemo } from 'react';
import type { Sale } from '../lib/sales';
import { fmtCOP, fmtInt } from '../lib/format';

interface InvoiceRow {
  key: string;
  date: Date;
  label: string;
  client: string;
  genericClient: boolean;
  vendor: string;
  channel: string;
  items: { name: string; qty: number }[];
  units: number;
  net: number;
}

const MAX_ITEMS = 3;

function groupByInvoice(sales: Sale[]): InvoiceRow[] {
  const groups = new Map<string, InvoiceRow>();
  for (const s of sales) {
    let g = groups.get(s.invoice);
    if (!g) {
      g = {
        key: s.invoice,
        date: s.date,
        label: s.invoice.includes('|') ? '—' : s.invoice.replace('-', ''),
        client: s.client,
        genericClient: s.genericClient,
        vendor: s.vendor,
        channel: s.channel,
        items: [],
        units: 0,
        net: 0,
      };
      groups.set(s.invoice, g);
    }
    const item = g.items.find((i) => i.name === s.item);
    if (item) item.qty += s.qty;
    else g.items.push({ name: s.item, qty: s.qty });
    g.units += s.qty;
    g.net += s.net;
  }
  for (const g of groups.values()) g.items.sort((a, b) => b.qty - a.qty);
  return [...groups.values()].sort((a, b) => b.net - a.net);
}

const shortDate = (d: Date) => d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });

export default function SalesDetailTable({ sales, showChannel }: { sales: Sale[]; showChannel: boolean }) {
  const rows = useMemo(() => groupByInvoice(sales), [sales]);
  const total = rows.reduce((s, r) => s + r.net, 0);

  if (!rows.length) {
    return <div className="py-8 text-center text-[11px] text-brand-text-muted">No hubo ventas</div>;
  }

  return (
    <div className="overflow-auto max-h-[480px]">
      <table className="w-full text-[11px]">
        <thead className="sticky top-0 bg-white z-10">
          <tr className="border-b border-brand-border text-brand-text-secondary">
            <th className="text-left font-semibold py-2 pr-3">Fecha</th>
            <th className="text-left font-semibold py-2 pr-3">Factura</th>
            <th className="text-left font-semibold py-2 pr-3">Cliente</th>
            {showChannel && <th className="text-left font-semibold py-2 pr-3">Canal</th>}
            <th className="text-left font-semibold py-2 pr-3">Productos</th>
            <th className="text-right font-semibold py-2 pr-3">Unid.</th>
            <th className="text-right font-semibold py-2">Total</th>
            <th className="text-right font-semibold py-2 pl-3 w-12">%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const extra = r.items.length - MAX_ITEMS;
            return (
              <tr key={r.key} className={`align-top ${i % 2 ? 'bg-brand-bg/40' : 'bg-white'}`}>
                <td className="py-1.5 pr-3 whitespace-nowrap text-brand-text-secondary">{shortDate(r.date)}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap tabular-nums">{r.label}</td>
                <td className="py-1.5 pr-3">
                  <div className={r.genericClient ? 'text-brand-text-muted' : 'text-brand-navy font-medium'}>
                    {r.client}
                  </div>
                  <div className="text-[9px] text-brand-text-muted">{r.vendor}</div>
                </td>
                {showChannel && <td className="py-1.5 pr-3 whitespace-nowrap">{r.channel}</td>}
                <td
                  className="py-1.5 pr-3 text-brand-text-secondary"
                  title={r.items.map((it) => `${it.name} × ${fmtInt(it.qty)}`).join('\n')}
                >
                  {r.items.slice(0, MAX_ITEMS).map((it) => (
                    <div key={it.name}>
                      {it.name} <span className="text-brand-text-muted">× {fmtInt(it.qty)}</span>
                    </div>
                  ))}
                  {extra > 0 && <div className="text-[9px] text-brand-text-muted">y {extra} producto{extra > 1 ? 's' : ''} más</div>}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{fmtInt(r.units)}</td>
                <td className="py-1.5 text-right font-semibold tabular-nums whitespace-nowrap">{fmtCOP(r.net)}</td>
                <td className="py-1.5 pl-3 text-right tabular-nums text-brand-text-muted">
                  {total ? Math.round((r.net / total) * 100) : 0}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
