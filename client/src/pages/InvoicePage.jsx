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
  const due = Number(order.dueAmountPaise || 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={18} /><span>Back</span></button>
        <button className="btn btn-primary" onClick={() => window.print()}><Printer size={18} /><span>Print / Save PDF</span></button>
      </div>

      <div className="max-w-[860px] mx-auto bg-[#fcfcfa] text-[#1e1e1c] border border-[#e6e6e1] rounded-2xl shadow-sm print:shadow-none print:border-0 print:rounded-none overflow-hidden" id="invoice">
        <div className="h-1 bg-[#c97a4a]" />
        <div className="p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-8 pb-8 border-b border-[#e3e3de]">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.26em] uppercase text-[#8b8b86]">{settings.businessName}</p>
              <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#1c1c1a]">Invoice</h1>
              <p className="mt-4 text-sm text-[#6e6e69] max-w-sm leading-6">
                {settings.location || 'Thank you for your order.'}
              </p>
            </div>
            <div className="sm:text-right sm:min-w-[220px]">
              <div className="inline-block sm:block">
                <p className="text-xs uppercase tracking-[0.14em] text-[#8b8b86]">Invoice number</p>
                <p className="mt-1 text-base font-semibold text-[#1c1c1a]">{order.orderNumber}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#8b8b86]">Issued</p>
                  <p className="mt-1 text-sm text-[#3f3f3c]">{formatDate(order.orderDate)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#8b8b86]">Payment status</p>
                  <p className="mt-1 text-sm text-[#3f3f3c]">{order.paymentStatus || '-'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 py-8 border-b border-[#e3e3de]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8b8b86]">Billed to</p>
              <p className="mt-3 text-[15px] font-medium text-[#1c1c1a]">{customerName}</p>
              {customerPhone && <p className="mt-1.5 text-sm text-[#666662]">{customerPhone}</p>}
              {customerAddress && <p className="mt-2 text-sm text-[#666662] whitespace-pre-line leading-6">{customerAddress}</p>}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8b8b86]">Order details</p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4 sm:block"><dt className="text-[#7a7a75]">Channel</dt><dd className="text-[#2f2f2d] sm:mt-0.5">{order.channel || '-'}</dd></div>
                <div className="flex justify-between gap-4 sm:block"><dt className="text-[#7a7a75]">Order status</dt><dd className="text-[#2f2f2d] sm:mt-0.5">{order.status || '-'}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8b8b86]">Payment</p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4 sm:block"><dt className="text-[#7a7a75]">Method</dt><dd className="text-[#2f2f2d] sm:mt-0.5">{order.paymentMethod || '-'}</dd></div>
                <div className="flex justify-between gap-4 sm:block"><dt className="text-[#7a7a75]">Balance due</dt><dd className={`sm:mt-0.5 font-medium ${due > 0 ? 'text-[#b86a3c]' : 'text-[#2f2f2d]'}`}>{formatINRPaise(due)}</dd></div>
              </dl>
            </div>
          </div>

          <div className="py-8">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-b border-[#d9d9d4]">
                    <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7f7f7a]">Description</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7f7f7a]">Qty</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7f7f7a]">Unit price</th>
                    <th className="py-3 pl-3 text-right text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7f7f7a]">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((item, idx) => (
                    <tr key={idx} className="border-b border-[#e8e8e4] align-top">
                      <td className="py-4 pr-4">
                        <p className="text-[15px] font-medium text-[#1f1f1d]">{item.productName || item.name}</p>
                        {item.sku && <p className="mt-1 text-xs tracking-[0.03em] text-[#8b8b86] uppercase">{item.sku}</p>}
                      </td>
                      <td className="py-4 px-3 text-right text-sm text-[#555551] tabular-nums">{item.quantity}</td>
                      <td className="py-4 px-3 text-right text-sm text-[#555551] tabular-nums">{formatINRPaise(item.unitPricePaise ?? item.sellingPricePaise ?? 0)}</td>
                      <td className="py-4 pl-3 text-right text-sm font-medium text-[#1f1f1d] tabular-nums">{formatINRPaise(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-8 sm:items-start sm:justify-between">
            <div className="max-w-sm">
              {order.notes ? (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8b8b86]">Notes</p>
                  <p className="mt-3 text-sm leading-6 text-[#666662] whitespace-pre-line">{order.notes}</p>
                </>
              ) : (
                <p className="text-sm leading-6 text-[#7a7a75]">Thank you for shopping with {settings.businessName}.</p>
              )}
            </div>

            <div className="w-full sm:w-[320px]">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Subtotal</span><span className="text-[#2f2f2d] tabular-nums">{formatINRPaise(order.subtotalPaise || 0)}</span></div>
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Discount</span><span className="text-[#2f2f2d] tabular-nums">- {formatINRPaise(order.discountPaise || 0)}</span></div>
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Shipping</span><span className="text-[#2f2f2d] tabular-nums">{formatINRPaise(order.shippingPaise || 0)}</span></div>
              </div>
              <div className="mt-4 pt-4 border-t border-[#d9d9d4]">
                <div className="flex justify-between gap-6 items-baseline">
                  <span className="text-[15px] font-semibold text-[#1c1c1a]">Total</span>
                  <span className="text-2xl font-semibold tracking-[-0.02em] text-[#1c1c1a] tabular-nums">{formatINRPaise(order.totalPaise || 0)}</span>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Amount paid</span><span className="text-[#2f2f2d] tabular-nums">{formatINRPaise(order.amountPaidPaise || 0)}</span></div>
                  <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Balance due</span><span className={`font-medium tabular-nums ${due > 0 ? 'text-[#b86a3c]' : 'text-[#2f2f2d]'}`}>{formatINRPaise(order.dueAmountPaise || 0)}</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-[#e3e3de] flex flex-col sm:flex-row gap-3 sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#1c1c1a]">{settings.businessName}</p>
              <p className="mt-1 text-xs text-[#8b8b86]">{settings.location || ''}</p>
            </div>
            <p className="text-xs tracking-[0.02em] text-[#8b8b86]">This is a computer-generated invoice.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
