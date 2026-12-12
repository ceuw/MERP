import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { api } from '../api/client.js';
import { useBusiness } from '../context/BusinessContext.jsx';
import { formatINRPaise } from '../utils/money.js';
import { formatDate } from '../utils/date.js';

function moneyRs(paise) {
  const n = Number(paise || 0) / 100;
  return `Rs. ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function buildInvoicePdf(order, settings) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 44;
  const right = W - M;
  let y = 44;

  const business = settings.businessName || 'Business';
  const location = settings.location || '';
  const customerName = order.customerName || order.customer?.name || 'Walk-in customer';
  const customerPhone = order.customerPhone || order.customer?.phone || '';
  const customerAddress = order.customerAddress || order.customer?.address || '';

  // Top accent
  doc.setFillColor(31, 31, 31);
  doc.rect(0, 0, W, 6, 'F');

  // Header
  doc.setTextColor(28, 28, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(business, M, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110);
  if (location) doc.text(location, M, y + 34);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text('INVOICE', right, y + 10, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(28, 28, 28);
  doc.text(String(order.orderNumber || ''), right, y + 28, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`Date: ${formatDate(order.orderDate)}`, right, y + 42, { align: 'right' });

  y += 62;
  doc.setDrawColor(225);
  doc.line(M, y, right, y);
  y += 24;

  // Meta columns
  const col2 = M + 190;
  const col3 = M + 360;
  const label = (txt, x, yy) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(120); doc.text(txt.toUpperCase(), x, yy); };
  const value = (txt, x, yy, maxW = 160) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(40); const lines = doc.splitTextToSize(String(txt || '-'), maxW); doc.text(lines, x, yy); return lines.length; };

  label('Billed to', M, y);
  label('Order details', col2, y);
  label('Payment', col3, y);
  y += 14;
  const l1 = value(customerName, M, y, 170);
  value(order.channel || '-', col2, y, 150);
  value(order.paymentStatus || '-', col3, y, 120);
  y += 14;
  if (customerPhone) value(customerPhone, M, y, 170);
  value(`Order: ${order.status || '-'}`, col2, y, 150);
  value(order.paymentMethod || '-', col3, y, 120);
  y += 14;
  if (customerAddress) {
    const a = doc.splitTextToSize(customerAddress, 170);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90);
    doc.text(a, M, y);
    y += Math.max(0, (a.length - 1) * 12);
  }
  y += Math.max(10, (l1 - 1) * 12);

  doc.setDrawColor(225);
  doc.line(M, y, right, y);
  y += 22;

  // Table
  const cols = { item: M, qty: right - 210, price: right - 120, total: right };
  doc.setFillColor(248, 248, 246);
  doc.rect(M, y - 12, right - M, 22, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(95);
  doc.text('ITEM', cols.item + 6, y + 2);
  doc.text('QTY', cols.qty, y + 2, { align: 'right' });
  doc.text('UNIT PRICE', cols.price, y + 2, { align: 'right' });
  doc.text('AMOUNT', cols.total - 2, y + 2, { align: 'right' });
  y += 24;

  (order.items || []).forEach((item) => {
    if (y > H - 170) { doc.addPage(); y = 50; }
    const name = String(item.productName || item.name || 'Item');
    const nameLines = doc.splitTextToSize(name, cols.qty - cols.item - 36);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(35);
    doc.text(nameLines, cols.item + 6, y);
    if (item.sku) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(130);
      doc.text(String(item.sku), cols.item + 6, y + nameLines.length * 12);
    }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(45);
    doc.text(String(item.quantity || 0), cols.qty, y, { align: 'right' });
    doc.text(moneyRs(item.unitPricePaise ?? item.sellingPricePaise ?? 0), cols.price, y, { align: 'right' });
    doc.setTextColor(30);
    doc.text(moneyRs(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0))), cols.total - 2, y, { align: 'right' });
    y += Math.max(18, nameLines.length * 12) + (item.sku ? 14 : 8);
    doc.setDrawColor(236);
    doc.line(M, y - 4, right, y - 4);
  });

  // Totals
  y += 14;
  const tx = right - 200;
  const vx = right - 2;
  const row = (name, val, opts = {}) => {
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(opts.bold ? 11 : 9.5);
    doc.setTextColor(opts.muted ? 110 : 35);
    doc.text(name, tx, y);
    doc.setTextColor(opts.bold ? 20 : 35);
    doc.text(val, vx, y, { align: 'right' });
    y += opts.bold ? 20 : 16;
  };
  row('Subtotal', moneyRs(order.subtotalPaise || 0), { muted: true });
  row('Discount', `- ${moneyRs(order.discountPaise || 0)}`, { muted: true });
  row('Shipping', moneyRs(order.shippingPaise || 0), { muted: true });
  doc.setDrawColor(210); doc.line(tx, y - 8, vx, y - 8);
  row('Total', moneyRs(order.totalPaise || 0), { bold: true });
  row('Amount paid', moneyRs(order.amountPaidPaise || 0), { muted: true });
  row('Balance due', moneyRs(order.dueAmountPaise || 0), { muted: true });

  // Notes
  if (order.notes) {
    y += 10;
    if (y > H - 100) { doc.addPage(); y = 50; }
    doc.setDrawColor(225); doc.line(M, y, right, y); y += 16;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(120);
    doc.text('NOTES', M, y); y += 13;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(70);
    const lines = doc.splitTextToSize(String(order.notes), right - M);
    doc.text(lines, M, y);
  }

  // Footer
  doc.setDrawColor(230);
  doc.line(M, H - 40, right, H - 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(140);
  doc.text(`${business} • ${order.orderNumber || ''}`, M, H - 26);
  doc.text('Thank you for your business', right, H - 26, { align: 'right' });

  return doc;
}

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

  const downloadPdf = () => {
    if (!order) return;
    const doc = buildInvoicePdf(order, settings);
    doc.save(`${order.orderNumber || 'invoice'}.pdf`);
  };

  if (loading) return <div className="card p-6 text-sm text-[var(--muted)]">Loading invoice...</div>;
  if (error) return <div className="card p-6 text-sm text-[var(--danger)]">{error}</div>;
  if (!order) return <div className="card p-6 text-sm text-[var(--muted)]">Order not found.</div>;

  const customerName = order.customerName || order.customer?.name || 'Walk-in customer';
  const customerPhone = order.customerPhone || order.customer?.phone || '';
  const customerAddress = order.customerAddress || order.customer?.address || '';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={18} /><span>Back</span></button>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="btn btn-secondary flex-1 sm:flex-none" onClick={() => window.print()}><Printer size={18} /><span>Print</span></button>
          <button className="btn btn-primary flex-1 sm:flex-none" onClick={downloadPdf}><Download size={18} /><span>Download PDF</span></button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto bg-white text-[#1c1c1c] border border-[#e7e7e3] rounded-2xl shadow-sm print:shadow-none print:border-0 print:rounded-none overflow-hidden" id="invoice">
        <div className="h-1.5 bg-[#1f1f1f]" />
        <div className="p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 pb-6 border-b border-[#e8e8e4]">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#8a8a86]">Invoice</p>
              <h1 className="mt-3 text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1c1c1c]">{settings.businessName}</h1>
              {settings.location && <p className="mt-2 text-sm text-[#6f6f6b]">{settings.location}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-lg font-semibold text-[#1c1c1c]">{order.orderNumber}</p>
              <p className="mt-1 text-sm text-[#6f6f6b]">{formatDate(order.orderDate)}</p>
              <div className="mt-3 inline-flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#f5f5f2] text-[#4f4f4b] text-xs font-medium">{order.paymentStatus}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-b border-[#e8e8e4]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a8a86]">Billed to</p>
              <p className="mt-2 text-sm font-medium text-[#1c1c1c]">{customerName}</p>
              {customerPhone && <p className="mt-1 text-sm text-[#666]">{customerPhone}</p>}
              {customerAddress && <p className="mt-1 text-sm text-[#666] whitespace-pre-line">{customerAddress}</p>}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a8a86]">Order details</p>
              <p className="mt-2 text-sm text-[#666]"><span className="text-[#8a8a86]">Channel</span> <span className="text-[#1c1c1c] ml-1">{order.channel || '-'}</span></p>
              <p className="mt-1.5 text-sm text-[#666]"><span className="text-[#8a8a86]">Status</span> <span className="text-[#1c1c1c] ml-1">{order.status || '-'}</span></p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a8a86]">Payment</p>
              <p className="mt-2 text-sm text-[#666]"><span className="text-[#8a8a86]">Method</span> <span className="text-[#1c1c1c] ml-1">{order.paymentMethod || '-'}</span></p>
              <p className="mt-1.5 text-sm text-[#666]"><span className="text-[#8a8a86]">Balance due</span> <span className="text-[#1c1c1c] ml-1 font-medium">{formatINRPaise(order.dueAmountPaise || 0)}</span></p>
            </div>
          </div>

          <div className="py-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#dcdcd8]">
                    <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7f7f7b]">Item</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7f7f7b]">Qty</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7f7f7b]">Unit price</th>
                    <th className="py-3 pl-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7f7f7b]">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((item, idx) => (
                    <tr key={idx} className="border-b border-[#ececea] align-top">
                      <td className="py-4 pr-4">
                        <p className="font-medium text-[#1c1c1c]">{item.productName || item.name}</p>
                        {item.sku && <p className="mt-1 text-xs text-[#8a8a86]">{item.sku}</p>}
                      </td>
                      <td className="py-4 px-3 text-right text-[#444] tabular-nums">{item.quantity}</td>
                      <td className="py-4 px-3 text-right text-[#444] tabular-nums">{formatINRPaise(item.unitPricePaise ?? item.sellingPricePaise ?? 0)}</td>
                      <td className="py-4 pl-3 text-right font-medium text-[#1c1c1c] tabular-nums">{formatINRPaise(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <div className="w-full sm:w-[320px] space-y-2.5">
              <div className="flex justify-between gap-6 text-sm"><span className="text-[#6f6f6b]">Subtotal</span><span className="text-[#333] tabular-nums">{formatINRPaise(order.subtotalPaise || 0)}</span></div>
              <div className="flex justify-between gap-6 text-sm"><span className="text-[#6f6f6b]">Discount</span><span className="text-[#333] tabular-nums">- {formatINRPaise(order.discountPaise || 0)}</span></div>
              <div className="flex justify-between gap-6 text-sm"><span className="text-[#6f6f6b]">Shipping</span><span className="text-[#333] tabular-nums">{formatINRPaise(order.shippingPaise || 0)}</span></div>
              <div className="flex justify-between gap-6 border-t border-[#dcdcd8] pt-3 mt-3">
                <span className="text-sm font-semibold text-[#1c1c1c]">Total</span>
                <span className="text-base font-semibold text-[#1c1c1c] tabular-nums">{formatINRPaise(order.totalPaise || 0)}</span>
              </div>
              <div className="flex justify-between gap-6 text-sm"><span className="text-[#6f6f6b]">Amount paid</span><span className="text-[#333] tabular-nums">{formatINRPaise(order.amountPaidPaise || 0)}</span></div>
              <div className="flex justify-between gap-6 text-sm"><span className="text-[#6f6f6b]">Balance due</span><span className="text-[#1c1c1c] font-medium tabular-nums">{formatINRPaise(order.dueAmountPaise || 0)}</span></div>
            </div>
          </div>

          {order.notes && (
            <div className="mt-8 pt-5 border-t border-[#e8e8e4]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a8a86]">Notes</p>
              <p className="mt-2 text-sm text-[#5f5f5b] whitespace-pre-line leading-6">{order.notes}</p>
            </div>
          )}

          <div className="mt-10 pt-5 border-t border-[#e8e8e4] flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-xs text-[#8a8a86]">
            <p>{settings.businessName}</p>
            <p>Thank you for your business.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
