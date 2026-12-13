import { useEffect, useState } from 'react';
import { Download, BarChart3 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/client.js';
import { formatINRPaise } from '../utils/money.js';
import { toDateInputValue } from '../utils/date.js';

function toRupee(paise) { return formatINRPaise(paise || 0); }

async function downloadCsv(path, params, filename) {
  const res = await api.get(path, { params: { ...params, format: 'csv' }, responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function Section({ title, subtitle, onDownload, children }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>
          {subtitle && <p className="text-sm text-[var(--muted)]">{subtitle}</p>}
        </div>
        {onDownload && (
          <button className="btn btn-secondary min-h-[40px] px-3 py-2" onClick={onDownload}>
            <Download size={16} /><span className="hidden sm:inline">CSV</span>
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-[var(--surface-muted)] rounded-xl p-3">
      <p className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">{label}</p>
      <p className="mt-1 text-lg font-semibold text-[var(--text)]">{value}</p>
    </div>
  );
}

export default function ReportsPage() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [from, setFrom] = useState(toDateInputValue(monthStart));
  const [to, setTo] = useState(toDateInputValue(now));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profit, setProfit] = useState(null);
  const [channels, setChannels] = useState([]);
  const [best, setBest] = useState([]);
  const [expenseCats, setExpenseCats] = useState([]);
  const [valuation, setValuation] = useState(null);
  const [cashFlow, setCashFlow] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    const params = { from, to };
    try {
      const [p, c, b, e, v, cf] = await Promise.all([
        api.get('/reports/profit-overview', { params }),
        api.get('/reports/sales-by-channel', { params }),
        api.get('/reports/best-sellers', { params }),
        api.get('/reports/expenses-by-category', { params }),
        api.get('/reports/inventory-valuation'),
        api.get('/reports/cash-flow', { params }),
      ]);
      setProfit(p.data.report);
      setChannels(c.data.items || []);
      setBest(b.data.items || []);
      setExpenseCats(e.data.items || []);
      setValuation(v.data);
      setCashFlow(cf.data.report);
    } catch (err) {
      setError(err.message || 'Could not load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const range = { from, to };

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" subtitle="Sales, profit, inventory, and expense insights." />

      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <div>
            <label className="label">From</label>
            <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">To</label>
            <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <button className="btn btn-primary w-full sm:w-auto" onClick={load} disabled={loading}>{loading ? 'Loading...' : 'Apply'}</button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      <Section title="Profit overview" subtitle="Revenue, COGS, expenses, and net profit for the selected period." onDownload={() => downloadCsv('/reports/profit-overview', range, 'profit-overview.csv')}>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Stat label="Revenue" value={toRupee(profit?.revenuePaise)} />
          <Stat label="COGS" value={toRupee(profit?.cogsPaise)} />
          <Stat label="Gross profit" value={toRupee(profit?.grossProfitPaise)} />
          <Stat label="Expenses" value={toRupee(profit?.expensesPaise)} />
          <Stat label="Net profit" value={toRupee(profit?.netProfitPaise)} />
          <Stat label="Orders" value={String(profit?.orders || 0)} />
        </div>
      </Section>

      <Section title="Cash flow" subtitle="Actual money in/out for the selected period (order payments, capital, purchases, expenses)." onDownload={() => downloadCsv('/reports/cash-flow', range, 'cash-flow.csv')}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Order payments in" value={toRupee(cashFlow?.orderPaymentsPaise ?? cashFlow?.cashInPaise)} />
          <Stat label="Capital in" value={toRupee(cashFlow?.capitalInPaise)} />
          <Stat label="Purchase payments" value={toRupee(cashFlow?.purchasePaymentsPaise)} />
          <Stat label="Expense payments" value={toRupee(cashFlow?.expensePaymentsPaise)} />
          <Stat label="Capital out" value={toRupee(cashFlow?.capitalOutPaise)} />
          <Stat label="Net cash flow" value={toRupee(cashFlow?.netCashFlowPaise)} />
        </div>
        <div className="mt-4 text-xs text-[var(--muted)]">
          Based on recorded payments/entries. Net = (order payments + capital in) - (purchase payments + expenses + capital out).
        </div>
      </Section>

      <Section title="Sales by channel" subtitle="Where your orders are coming from." onDownload={() => downloadCsv('/reports/sales-by-channel', range, 'sales-by-channel.csv')}>
        {channels.length === 0 ? <p className="text-sm text-[var(--muted)]">No sales in this period.</p> : (
          <div className="space-y-2">
            {channels.map((r) => (
              <div key={r.channel} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div><p className="font-medium">{r.channel}</p><p className="text-xs text-[var(--muted)]">{r.orders} order(s)</p></div>
                <span className="font-medium">{toRupee(r.salesPaise)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Best sellers" subtitle="Top products by quantity sold." onDownload={() => downloadCsv('/reports/best-sellers', range, 'best-sellers.csv')}>
        {best.length === 0 ? <p className="text-sm text-[var(--muted)]">No sales in this period.</p> : (
          <div className="space-y-2">
            {best.map((r, i) => (
              <div key={`${r.sku}-${i}`} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div className="min-w-0"><p className="font-medium truncate">{r.name}</p><p className="text-xs text-[var(--muted)]">{r.sku} · Qty {r.quantitySold}</p></div>
                <span className="font-medium flex-shrink-0">{toRupee(r.revenuePaise)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Expenses by category" subtitle="Operating expense breakdown." onDownload={() => downloadCsv('/reports/expenses-by-category', range, 'expenses-by-category.csv')}>
        {expenseCats.length === 0 ? <p className="text-sm text-[var(--muted)]">No expenses in this period.</p> : (
          <div className="space-y-2">
            {expenseCats.map((r) => (
              <div key={r.category} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div><p className="font-medium">{r.category}</p><p className="text-xs text-[var(--muted)]">{r.count} entry(ies)</p></div>
                <span className="font-medium">{toRupee(r.totalPaise)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Inventory valuation" subtitle="Current active stock value (all time)." onDownload={() => downloadCsv('/reports/inventory-valuation', {}, 'inventory-valuation.csv')}>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Stat label="Cost value" value={toRupee(valuation?.totals?.costValuePaise)} />
          <Stat label="Retail value" value={toRupee(valuation?.totals?.retailValuePaise)} />
        </div>
        <p className="text-sm text-[var(--muted)]">{valuation?.totals?.units || 0} unit(s) across {valuation?.items?.length || 0} active product(s).</p>
      </Section>
    </div>
  );
}
