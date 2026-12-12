import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../api/client.js';
import { useBusiness } from '../context/BusinessContext.jsx';
import { formatINRPaise } from '../utils/money.js';
import { formatDate } from '../utils/date.js';

export default function InvoicePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings } = useBusiness();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true); setError('');
      try {
        const res = await api.get(`/orders/${id}`);
        setOrder(res.data.order || res.data);
      } catch (err) {
        setError(err.message || 'Could not load invoice');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div className="card p-6 text-sm text-[var(--muted)]">Loading invoice...</div>;
  if (error) return <div className="card p-6 text-sm text-[var(--danger)]">{error}</div>;
  if (!order) return <div className="card p-6 text-sm text-[var(--muted)]">Order not found.</div>;

  const customerName = order.customerName || order.customer?.name || 'Walk-in customer';
  const customerPhone = order.customerPhone || order.customer?.phone || '';
  const customerAddress = order.customerAddress || order.customer?.address || '';

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4 print:hidden">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={18} /><span>Back</span></button>
        <button className="btn btn-primary" onClick={() => window.print()}><Printer size={18} /><span>Print / Save PDF</span></button>
      </div>

      <div className="card p-5 sm:p-8 max-w-3xl mx-auto bg-white text-[#1a1a1a] print:shadow-none print:border-0 print:p-0" id="invoice">
        <div className="flex items-start justify-between gap-4 border-b border-[#e6e6e2] pb-5">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6b6b6b]">Invoice</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">{settings.businessName}</h1>
            <p className="mt-1 text-sm text-[#6b6b6b]">{settings.location || ''}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold">{order.orderNumber}</p>
            <p className="text-sm text-[#6b6b6b] mt-1">{formatDate(order.orderDate)}</p>
            <p className="text-xs mt-2 inline-flex px-2 py-1 rounded-md bg-[#f3f3f1] text-[#444]">{order.paymentStatus}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-[#e6e6e2]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b6b6b]">Bill to</p>
            <p className="mt-2 text-sm font-medium">{customerName}</p>
            {customerPhone && <p className="text-sm text-[#555] mt-1">{customerPhone}</p>}
            {customerAddress && <p className="text-sm text-[#555] mt-1 whitespace-pre-line">{customerAddress}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b6b6b]">Details</p>
            <p className="mt-2 text-sm text-[#555]">Channel: <span className="text-[#1a1a1a]">{order.channel || '-'}</span></p>
            <p className="text-sm text-[#555] mt-1">Payment: <span className="text-[#1a1a1a]">{order.paymentMethod || '-'}</span></p>
            <p className="text-sm text-[#555] mt-1">Order status: <span className="text-[#1a1a1a]">{order.status || '-'}</span></p>
          </div>
        </div>

        <div className="py-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e6e6e2] text-left text-[#6b6b6b]">
                  <th className="py-2 pr-3 font-medium">Item</th>
                  <th className="py-2 pr-3 font-medium text-right">Qty</th>
                  <th className="py-2 pr-3 font-medium text-right">Price</th>
                  <th className="py-2 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-[#f0f0ee]">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#1a1a1a]">{item.productName || item.name}</p>
                      {item.sku && <p className="text-xs text-[#777] mt-0.5">{item.sku}</p>}
                    </td>
                    <td className="py-3 pr-3 text-right">{item.quantity}</td>
                    <td className="py-3 pr-3 text-right">{formatINRPaise(item.unitPricePaise ?? item.sellingPricePaise ?? 0)}</td>
                    <td className="py-3 text-right font-medium">{formatINRPaise(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0)))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between gap-4"><span className="text-[#6b6b6b]">Subtotal</span><span>{formatINRPaise(order.subtotalPaise || 0)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-[#6b6b6b]">Discount</span><span>-{formatINRPaise(order.discountPaise || 0)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-[#6b6b6b]">Shipping</span><span>{formatINRPaise(order.shippingPaise || 0)}</span></div>
          <div className="flex justify-between gap-4 border-t border-[#e6e6e2] pt-2 text-base font-semibold"><span>Total</span><span>{formatINRPaise(order.totalPaise || 0)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-[#6b6b6b]">Paid</span><span>{formatINRPaise(order.amountPaidPaise || 0)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-[#6b6b6b]">Due</span><span>{formatINRPaise(order.dueAmountPaise || 0)}</span></div>
        </div>

        {order.notes && (
          <div className="mt-6 pt-4 border-t border-[#e6e6e2]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b6b6b]">Notes</p>
            <p className="mt-2 text-sm text-[#555] whitespace-pre-line">{order.notes}</p>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-[#e6e6e2] text-center text-xs text-[#777]">
          Thank you for shopping with {settings.businessName}.
        </div>
      </div>
    </div>
  );
}
