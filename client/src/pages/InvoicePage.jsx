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
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 48;

  const customerName = order.customerName || order.customer?.name || 'Walk-in customer';
  const customerPhone = order.customerPhone || order.customer?.phone || '';
  const customerAddress = order.customerAddress || order.customer?.address || '';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(settings.businessName || 'Business', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  if (settings.location) { y += 16; doc.text(String(settings.location), margin, y); }

  doc.setTextColor(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('INVOICE', pageW - margin, 48, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(String(order.orderNumber || ''), pageW - margin, 66, { align: 'right' });
  doc.text(formatDate(order.orderDate), pageW - margin, 80, { align: 'right' });
  doc.text(`Payment: ${order.paymentStatus || '-'}`, pageW - margin, 94, { align: 'right' });

  y = Math.max(y, 94) + 20;
  doc.setDrawColor(220);
  doc.line(margin, y, pageW - margin, y);
  y += 22;

  doc.setTextColor(90); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
  doc.text('BILL TO', margin, y);
  doc.text('DETAILS', pageW / 2 + 10, y);
  doc.setFont('helvetica', 'normal'); doc.setTextColor(40); doc.setFontSize(10);
  y += 16;
  doc.text(customerName, margin, y);
  doc.text(`Channel: ${order.channel || '-'}`, pageW / 2 + 10, y);
  y += 14;
  if (customerPhone) { doc.text(customerPhone, margin, y); }
  doc.text(`Method: ${order.paymentMethod || '-'}`, pageW / 2 + 10, y);
  y += 14;
  if (customerAddress) {
    const addrLines = doc.splitTextToSize(customerAddress, pageW / 2 - margin - 10);
    doc.text(addrLines, margin, y);
    y += (addrLines.length - 1) * 14;
  }
  doc.text(`Status: ${order.status || '-'}`, pageW / 2 + 10, y);
  y += 20;

  doc.setDrawColor(220);
  doc.line(margin, y, pageW - margin, y);
  y += 18;

  // Table header
  const cols = { item: margin, qty: pageW - margin - 220, price: pageW - margin - 140, total: pageW - margin };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(90);
  doc.text('ITEM', cols.item, y);
  doc.text('QTY', cols.qty, y, { align: 'right' });
  doc.text('PRICE', cols.price, y, { align: 'right' });
  doc.text('TOTAL', cols.total, y, { align: 'right' });
  y += 8;
  doc.line(margin, y, pageW - margin, y);
  y += 16;

  doc.setFont('helvetica', 'normal'); doc.setTextColor(35); doc.setFontSize(10);
  for (const item of (order.items || [])) {
    if (y > 720) { doc.addPage(); y = 48; }
    const name = String(item.productName || item.name || 'Item');
    const nameLines = doc.splitTextToSize(name, cols.qty - cols.item - 20);
    doc.text(nameLines, cols.item, y);
    doc.text(String(item.quantity || 0), cols.qty, y, { align: 'right' });
    doc.text(moneyRs(item.unitPricePaise ?? item.sellingPricePaise ?? 0), cols.price, y, { align: 'right' });
    doc.text(moneyRs(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0))), cols.total, y, { align: 'right' });
    const rowH = Math.max(16, nameLines.length * 14);
    if (item.sku) {
      doc.setFontSize(8); doc.setTextColor(110);
      doc.text(String(item.sku), cols.item, y + 12);
      doc.setFontSize(10); doc.setTextColor(35);
    }
    y += rowH + (item.sku ? 6 : 0);
    doc.setDrawColor(240);
    doc.line(margin, y - 6, pageW - margin, y - 6);
  }

  y += 10;
  const totalsX = pageW - margin - 180;
  const valX = pageW - margin;
  const rows = [
    ['Subtotal', moneyRs(order.subtotalPaise || 0)],
    ['Discount', `- ${moneyRs(order.discountPaise || 0)}`],
    ['Shipping', moneyRs(order.shippingPaise || 0)],
    ['Total', moneyRs(order.totalPaise || 0)],
    ['Paid', moneyRs(order.amountPaidPaise || 0)],
    ['Due', moneyRs(order.dueAmountPaise || 0)],
  ];
  rows.forEach(([label, value], i) => {
    const bold = label === 'Total';
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 10);
    doc.setTextColor(bold ? 20 : 80);
    if (bold) { doc.setDrawColor(220); doc.line(totalsX, y - 10, valX, y - 10); }
    doc.text(label, totalsX, y);
    doc.setTextColor(30);
    doc.text(value, valX, y, { align: 'right' });
    y += 18;
  });

  if (order.notes) {
    y += 8;
    if (y > 740) { doc.addPage(); y = 48; }
    doc.setDrawColor(220); doc.line(margin, y, pageW - margin, y); y += 16;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(90);
    doc.text('NOTES', margin, y); y += 14;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(60);
    const noteLines = doc.splitTextToSize(String(order.notes), pageW - margin * 2);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 14;
  }

  y = Math.max(y + 20, 760);
  if (y > 800) { doc.addPage(); y = 780; }
  doc.setDrawColor(220); doc.line(margin, 790, pageW - margin, 790);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(120);
  doc.text(`Thank you for shopping with ${settings.businessName || 'us'}.`, pageW / 2, 808, { align: 'center' });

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
