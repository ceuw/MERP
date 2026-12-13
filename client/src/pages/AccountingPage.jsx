import { useEffect, useState } from 'react';
import { Download, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/client.js';
import { formatINRPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';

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

function Stat({ label, value, tone = 'default' }) {
  const toneClass = tone === 'good' ? 'text-[var(--success)]' : tone === 'bad' ? 'text-[var(--danger)]' : 'text-[var(--text)]';
  return (
    <div className="bg-[var(--surface-muted)] rounded-xl p-3">
      <p className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function Amount({ paise, kind }) {
  const isIn = kind === 'in';
  return (
    <span className={`font-semibold ${isIn ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
      {isIn ? '+' : '-'}{toRupee(paise)}
    </span>
  );
}

export default function AccountingPage() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [from, setFrom] = useState(toDateInputValue(monthStart));
  const [to, setTo] = useState(toDateInputValue(now));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [receivables, setReceivables] = useState({ totals: null, items: [] });
  const [payables, setPayables] = useState({ totals: null, items: [] });
  const [ledger, setLedger] = useState({ totals: null, items: [] });

  const load = async () => {
    setLoading(true);
    setError('');
    const params = { from, to };
    try {
      const [s, rcv, py, lg] = await Promise.all([
        api.get('/reports/accounting-summary', { params }),
        api.get('/reports/receivables'),
        api.get('/reports/payables'),
        api.get('/reports/ledger', { params }),
      ]);
      setSummary(s.data.report);
      setReceivables({ totals: rcv.data.totals, items: rcv.data.items || [] });
      setPayables({ totals: py.data.totals, items: py.data.items || [] });
      setLedger({ totals: lg.data.totals, items: lg.data.items || [] });
    } catch (err) {
      setError(err.message || 'Could not load accounting data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const range = { from, to };
  const pl = summary?.profitAndLoss;
  const cf = summary?.cashFlow;
  const bal = summary?.balances;

  return (
    <div className="space-y-4">
      <PageHeader title="Accounting" subtitle="Books overview: profit, cash, dues, and ledger." />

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

      <Section title="Profit & loss" subtitle="Period performance (accrual-style based on orders/expenses)." onDownload={() => downloadCsv('/reports/accounting-summary', range, 'accounting-summary.csv')}>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Stat label="Revenue" value={toRupee(pl?.revenuePaise)} />
          <Stat label="COGS" value={toRupee(pl?.cogsPaise)} />
          <Stat label="Gross profit" value={toRupee(pl?.grossProfitPaise)} tone={(pl?.grossProfitPaise || 0) >= 0 ? 'good' : 'bad'} />
          <Stat label="Operating expenses" value={toRupee(pl?.expensesPaise)} />
          <Stat label="Net profit" value={toRupee(pl?.netProfitPaise)} tone={(pl?.netProfitPaise || 0) >= 0 ? 'good' : 'bad'} />
          <Stat label="Orders" value={String(pl?.orders || 0)} />
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">Revenue excludes cancelled orders; returned orders are subtracted. COGS uses product cost snapshot at sale time.</p>
      </Section>

      <Section title="Cash flow" subtitle="Actual money movement in the selected period." onDownload={() => downloadCsv('/reports/cash-flow', range, 'cash-flow.csv')}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Order payments in" value={toRupee(cf?.orderPaymentsPaise)} />
          <Stat label="Capital in" value={toRupee(cf?.capitalInPaise)} />
          <Stat label="Purchase payments out" value={toRupee(cf?.purchasePaymentsPaise)} />
          <Stat label="Expense payments out" value={toRupee(cf?.expensePaymentsPaise)} />
          <Stat label="Capital out" value={toRupee(cf?.capitalOutPaise)} />
          <Stat label="Net cash flow" value={toRupee(cf?.netCashFlowPaise)} tone={(cf?.netCashFlowPaise || 0) >= 0 ? 'good' : 'bad'} />
        </div>
      </Section>

      <Section title="Balance snapshot" subtitle="Current business position (all-time balances).">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Receivables (due)" value={toRupee(bal?.receivablesPaise)} tone={(bal?.receivablesPaise || 0) > 0 ? 'bad' : 'default'} />
          <Stat label="Payables (due)" value={toRupee(bal?.payablesPaise)} tone={(bal?.payablesPaise || 0) > 0 ? 'bad' : 'default'} />
          <Stat label="Inventory (cost)" value={toRupee(bal?.inventoryCostValuePaise)} />
          <Stat label="Owner capital (net)" value={toRupee(bal?.ownerCapitalNetPaise)} tone={(bal?.ownerCapitalNetPaise || 0) >= 0 ? 'good' : 'bad'} />
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">Receivables/payables are outstanding amounts on active orders/purchases. Inventory and capital are current totals.</p>
      </Section>

      <Section title="Outstanding receivables" subtitle={`Customers who still owe you (${receivables.totals?.count || 0}).`} onDownload={() => downloadCsv('/reports/receivables', {}, 'receivables.csv')}>
        <div className="mb-3 text-sm text-[var(--muted)]">Total due: <span className="font-semibold text-[var(--text)]">{toRupee(receivables.totals?.totalDuePaise)}</span></div>
        {receivables.items.length === 0 ? <p className="text-sm text-[var(--muted)]">No outstanding receivables.</p> : (
          <div className="space-y-2">
            {receivables.items.slice(0, 8).map((o) => (
              <div key={o._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div className="min-w-0">
                  <p className="font-medium truncate">{o.customerName || 'Guest'} <span className="text-[var(--muted)] font-normal">· {o.orderNumber}</span></p>
                  <p className="text-xs text-[var(--muted)]">{formatDate(o.orderDate)} · {o.paymentStatus}</p>
                </div>
                <span className="font-semibold text-[var(--danger)] flex-shrink-0">{toRupee(o.dueAmountPaise)}</span>
              </div>
            ))}
            {receivables.items.length > 8 && <p className="text-xs text-[var(--muted)] pt-1">Showing 8 of {receivables.items.length}. Download CSV for full list.</p>}
          </div>
        )}
      </Section>

      <Section title="Outstanding payables" subtitle={`Suppliers you still owe (${payables.totals?.count || 0}).`} onDownload={() => downloadCsv('/reports/payables', {}, 'payables.csv')}>
        <div className="mb-3 text-sm text-[var(--muted)]">Total due: <span className="font-semibold text-[var(--text)]">{toRupee(payables.totals?.totalDuePaise)}</span></div>
        {payables.items.length === 0 ? <p className="text-sm text-[var(--muted)]">No outstanding payables.</p> : (
          <div className="space-y-2">
            {payables.items.slice(0, 8).map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div className="min-w-0">
                  <p className="font-medium truncate">{p.supplierName || 'Supplier'} <span className="text-[var(--muted)] font-normal">· {p.purchaseNumber}</span></p>
                  <p className="text-xs text-[var(--muted)]">{formatDate(p.purchaseDate)} · {p.paymentStatus}</p>
                </div>
                <span className="font-semibold text-[var(--danger)] flex-shrink-0">{toRupee(p.dueAmountPaise)}</span>
              </div>
            ))}
            {payables.items.length > 8 && <p className="text-xs text-[var(--muted)] pt-1">Showing 8 of {payables.items.length}. Download CSV for full list.</p>}
          </div>
        )}
      </Section>

      <Section title="Ledger" subtitle="Recent money in/out entries for the selected period." onDownload={() => downloadCsv('/reports/ledger', range, 'ledger.csv')}>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Stat label="Cash in" value={toRupee(ledger.totals?.cashInPaise)} tone="good" />
          <Stat label="Cash out" value={toRupee(ledger.totals?.cashOutPaise)} tone="bad" />
          <Stat label="Net" value={toRupee(ledger.totals?.netPaise)} tone={(ledger.totals?.netPaise || 0) >= 0 ? 'good' : 'bad'} />
        </div>
        {ledger.items.length === 0 ? <p className="text-sm text-[var(--muted)]">No transactions in this period.</p> : (
          <div className="space-y-2">
            {ledger.items.slice(0, 12).map((e, idx) => (
              <div key={`${e.reference}-${e.date}-${idx}`} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 text-sm">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${e.kind === 'in' ? 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]' : 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]'}`}>
                    {e.kind === 'in' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{e.reference || e.category}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{formatDate(e.date)} · {e.category}{e.party ? ` · ${e.party}` : ''}</p>
                  </div>
                </div>
                <Amount paise={e.amountPaise} kind={e.kind} />
              </div>
            ))}
            {ledger.items.length > 12 && <p className="text-xs text-[var(--muted)] pt-1">Showing 12 of {ledger.items.length}. Download CSV for full ledger.</p>}
          </div>
        )}
      </Section>
    </div>
  );
}
