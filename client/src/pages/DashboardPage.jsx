import { useEffect, useState } from 'react';
import { Package, ShoppingCart, TrendingUp, AlertTriangle, IndianRupee, Receipt } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/client.js';
import { formatINRPaise } from '../utils/money.js';
import { formatDate } from '../utils/date.js';

function StatCard({ icon: Icon, label, value, note, tone = 'default' }) {
  const toneStyles = {
    default: 'bg-[#f7f7f5] text-[#3f3f3f]',
    accent: 'bg-[#fbf1eb] text-[#b86a3c]',
    warn: 'bg-[#fff8e8] text-[#a06a12]',
  };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text)]">{value}</p>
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
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    api.get('/dashboard/summary')
      .then((res) => { if (active) setData(res.data); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const s = data?.summary;
  const recentOrders = data?.recentOrders || [];
  const recentPurchases = data?.recentPurchases || [];

  const stats = [
    { icon: IndianRupee, label: 'Total Sales', value: s ? formatINRPaise(s.totalSalesPaise) : '—', note: 'Excl. cancelled/returns', tone: 'accent' },
    { icon: ShoppingCart, label: 'Orders', value: s ? String(s.totalOrders) : '—', note: 'Sales orders' },
    { icon: Package, label: 'Products', value: s ? String(s.totalProducts) : '—', note: 'Active items' },
    { icon: AlertTriangle, label: 'Low Stock', value: s ? String(s.lowStockCount) : '—', note: 'Needs attention', tone: 'warn' },
    { icon: Receipt, label: 'Expenses', value: s ? formatINRPaise(s.totalExpensesPaise || 0) : '—', note: 'Operating expenses' },
    { icon: TrendingUp, label: 'Net Profit', value: s ? formatINRPaise(s.netProfitPaise || 0) : '—', note: 'Gross profit minus expenses' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="A quick look at how Dial-Up Clothes is doing." />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {stats.map((item) => <StatCard key={item.label} {...item} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[var(--text)]">Recent orders</h2>
            <p className="text-sm text-[var(--muted)]">Latest sales activity</p>
          </div>
          {recentOrders.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa]">
              No orders yet. Sales will show up here.
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div key={o._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text)] truncate">{o.customerName || 'Guest'}</p>
                    <p className="text-xs text-[var(--muted)]">{o.orderNumber} · {formatDate(o.orderDate)}</p>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] flex-shrink-0">{formatINRPaise(o.totalPaise)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[var(--text)]">Recent purchases</h2>
            <p className="text-sm text-[var(--muted)]">Latest inventory buys</p>
          </div>
          {recentPurchases.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa]">
              No purchases yet. Supplier purchases will show up here.
            </div>
          ) : (
            <div className="space-y-3">
              {recentPurchases.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text)] truncate">{p.supplierName}</p>
                    <p className="text-xs text-[var(--muted)]">{p.purchaseNumber} · {formatDate(p.purchaseDate)}</p>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] flex-shrink-0">{formatINRPaise(p.totalAmountPaise)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5 mt-4">
        <div className="mb-2">
          <h2 className="text-base font-semibold text-[var(--text)]">Sales overview</h2>
          <p className="text-sm text-[var(--muted)]">Chart will be added when reporting is expanded.</p>
        </div>
        <div className="h-44 flex items-center justify-center border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa] text-sm text-[var(--muted)]">
          Sales chart coming soon.
        </div>
      </div>
    </div>
  );
}
