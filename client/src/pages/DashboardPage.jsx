import { useEffect, useState } from 'react';
import { Package, ShoppingCart, TrendingUp, AlertTriangle, IndianRupee, Receipt } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/client.js';
import { formatINRPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';
import { useBusiness } from '../context/BusinessContext.jsx';

function StatCard({ icon: Icon, label, value, note, tone = 'default' }) {
  const toneStyles = { default: 'bg-[var(--surface-muted)] text-[var(--text)]', accent: 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)]', warn: 'bg-[#fff8e8] text-[#a06a12]' };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">{label}</p>
          <p className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] break-words">{value}</p>
          {note && <p className="mt-1 text-xs text-[var(--muted)]">{note}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${toneStyles[tone] || toneStyles.default}`}>
          <Icon size={20} strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { settings } = useBusiness();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = async (range = {}) => {
    setLoading(true);
    try {
      const params = {};
      if (range.from) params.from = range.from;
      if (range.to) params.to = range.to;
      const res = await api.get('/dashboard/summary', { params });
      setData(res.data);
    } catch {
      // keep UI usable
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load({}); }, []);

  const s = data?.summary;
  const recentOrders = data?.recentOrders || [];
  const recentPurchases = data?.recentPurchases || [];
  const chartData = (data?.salesByDate || []).map((d) => ({ date: d.date.slice(5), sales: (d.salesPaise || 0) / 100 }));

  const stats = [
    { icon: IndianRupee, label: 'Total Sales', value: s ? formatINRPaise(s.totalSalesPaise) : '—', note: 'Excl. cancelled/returns', tone: 'accent' },
    { icon: ShoppingCart, label: 'Orders', value: s ? String(s.totalOrders) : '—', note: 'Sales orders' },
    { icon: TrendingUp, label: 'Net Profit', value: s ? formatINRPaise(s.netProfitPaise || 0) : '—', note: 'Gross profit minus expenses' },
    { icon: IndianRupee, label: 'Net Cash Flow', value: s ? formatINRPaise(s.netCashFlowPaise || 0) : '—', note: 'Money in minus money out' },
    { icon: Receipt, label: 'Expenses', value: s ? formatINRPaise(s.totalExpensesPaise || 0) : '—', note: 'Operating expenses' },
    { icon: Package, label: 'Products', value: s ? String(s.totalProducts) : '—', note: 'Active items' },
    { icon: AlertTriangle, label: 'Low Stock', value: s ? String(s.lowStockCount) : '—', note: 'Needs attention', tone: 'warn' },
    { icon: IndianRupee, label: 'Receivables', value: s ? formatINRPaise(s.outstandingReceivablesPaise || 0) : '—', note: 'Customers owe you' },
    { icon: IndianRupee, label: 'Payables', value: s ? formatINRPaise(s.outstandingPayablesPaise || 0) : '—', note: 'You owe suppliers' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`A quick look at how ${settings.businessName} is doing.`} />

      <div className="card p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <div className="flex gap-2 sm:justify-end">
            <button className="btn btn-primary flex-1 sm:flex-none" onClick={() => load({ from, to })} disabled={loading}>{loading ? 'Loading...' : 'Apply'}</button>
            {(from || to) && <button className="btn btn-secondary flex-1 sm:flex-none" onClick={() => { setFrom(''); setTo(''); load({}); }}>Clear</button>}
          </div>
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">{from || to ? `Showing ${from || '...'} to ${to || '...'}` : 'Showing all-time data.'}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {stats.map((item) => <StatCard key={item.label} {...item} />)}
      </div>

      <div className="card p-5 mt-4">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text)]">Sales overview</h2>
          <p className="text-sm text-[var(--muted)]">Revenue by day for the selected period.</p>
        </div>
        {chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-muted)] text-sm text-[var(--muted)]">
            No sales data for this period.
          </div>
        ) : (
          <div className="h-56 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c97a4a" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#c97a4a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} tickLine={false} axisLine={false} width={50} />
                <Tooltip
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Sales']}
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', color: 'var(--text)' }}
                  labelStyle={{ color: 'var(--muted)' }}
                />
                <Area type="monotone" dataKey="sales" stroke="#c97a4a" strokeWidth={2} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <div className="card p-5">
          <div className="mb-4"><h2 className="text-base font-semibold text-[var(--text)]">Recent orders</h2><p className="text-sm text-[var(--muted)]">Latest sales activity</p></div>
          {recentOrders.length === 0 ? <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-muted)]">No orders yet. Sales will show up here.</div> : (
            <div className="space-y-3">{recentOrders.map((o) => (<div key={o._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0"><div className="min-w-0"><p className="text-sm font-medium text-[var(--text)] truncate">{o.customerName || 'Guest'}</p><p className="text-xs text-[var(--muted)]">{o.orderNumber} · {formatDate(o.orderDate)}</p></div><p className="text-sm font-medium text-[var(--text)] flex-shrink-0">{formatINRPaise(o.totalPaise)}</p></div>))}</div>
          )}
        </div>
        <div className="card p-5">
          <div className="mb-4"><h2 className="text-base font-semibold text-[var(--text)]">Recent purchases</h2><p className="text-sm text-[var(--muted)]">Latest inventory buys</p></div>
          {recentPurchases.length === 0 ? <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-muted)]">No purchases yet. Supplier purchases will show up here.</div> : (
            <div className="space-y-3">{recentPurchases.map((p) => (<div key={p._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0"><div className="min-w-0"><p className="text-sm font-medium text-[var(--text)] truncate">{p.supplierName}</p><p className="text-xs text-[var(--muted)]">{p.purchaseNumber} · {formatDate(p.purchaseDate)}</p></div><p className="text-sm font-medium text-[var(--text)] flex-shrink-0">{formatINRPaise(p.totalAmountPaise)}</p></div>))}</div>
          )}
        </div>
      </div>
    </div>
  );
}
