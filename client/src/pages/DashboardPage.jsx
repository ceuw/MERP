import { useEffect, useState } from 'react';
import { Package, ShoppingCart, TrendingUp, AlertTriangle, IndianRupee, Receipt } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/client.js';
import { formatINRPaise } from '../utils/money.js';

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
  const [inventory, setInventory] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/products/summary')
      .then((res) => {
        if (active) setInventory(res.data.summary);
      })
      .catch(() => {
        // keep dashboard usable even if summary fails
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { icon: IndianRupee, label: 'Total Sales', value: '₹0', note: 'All time', tone: 'accent' },
    { icon: ShoppingCart, label: 'Orders', value: '0', note: 'Total orders' },
    { icon: Package, label: 'Products', value: inventory ? String(inventory.totalProducts) : '—', note: 'Active items' },
    { icon: AlertTriangle, label: 'Low Stock', value: inventory ? String(inventory.lowStockCount) : '—', note: 'Needs attention', tone: 'warn' },
    { icon: Receipt, label: 'Expenses', value: '₹0', note: 'Operating expenses' },
    { icon: TrendingUp, label: 'Stock Value', value: inventory ? formatINRPaise(inventory.inventoryValuePaise) : '—', note: 'Inventory at cost' },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="A quick look at how Dial-Up Clothes is doing."
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">Recent orders</h2>
              <p className="text-sm text-[var(--muted)]">Latest sales activity</p>
            </div>
          </div>
          <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa]">
            No orders yet. Sales will show up here.
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">Recent purchases</h2>
              <p className="text-sm text-[var(--muted)]">Latest inventory buys</p>
            </div>
          </div>
          <div className="py-8 text-center text-sm text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa]">
            No purchases yet. Supplier purchases will show up here.
          </div>
        </div>
      </div>

      <div className="card p-5 mt-4">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text)]">Sales overview</h2>
          <p className="text-sm text-[var(--muted)]">Revenue over time (chart will populate with real data)</p>
        </div>
        <div className="h-56 flex items-center justify-center border border-dashed border-[var(--border)] rounded-xl bg-[#fcfcfa] text-sm text-[var(--muted)]">
          Sales chart coming soon.
        </div>
      </div>
    </div>
  );
}
