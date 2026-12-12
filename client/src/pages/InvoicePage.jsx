import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '../api/client.js';
import { useBusiness } from '../context/BusinessContext.jsx';
import { formatINRPaise } from '../utils/money.js';
import { formatDate } from '../utils/date.js';

function moneyRs(paise) {
  const n = Number(paise || 0) / 100;
  return `Rs. ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function safe(v, fallback = '-') {
  const s = String(v ?? '').trim();
  return s || fallback;
}

function buildInvoicePdf(order, settings) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 42;
  const R = W - M;
  const ink = [28, 28, 28];
  const muted = [112, 112, 108];
  const line = [228, 228, 223];
  const accent = [201, 122, 74]; // warm terracotta
  const paper = [252, 252, 250];

  const business = safe(settings.businessName, 'Dial-Up Closet');
  const location = safe(settings.location, '');
  const customerName = safe(order.customerName || order.customer?.name, 'Walk-in customer');
  const customerPhone = safe(order.customerPhone || order.customer?.phone, '');
  const customerAddress = safe(order.customerAddress || order.customer?.address, '');

  // subtle page tone
  doc.setFillColor(...paper);
  doc.rect(0, 0, W, H, 'F');
  // top accent
  doc.setFillColor(...accent);
  doc.rect(M, 34, 28, 2, 'F');

  // Brand / invoice heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...ink);
  doc.text(business, M, 62);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  if (location && location !== '-') doc.text(location, M, 78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text('INVOICE', R, 50, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...ink);
  doc.text(safe(order.orderNumber), R, 68, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text(`Issued ${formatDate(order.orderDate)}`, R, 84, { align: 'right' });

  // divider
  let y = 102;
  doc.setDrawColor(...line);
  doc.line(M, y, R, y);

  // Info grid
  y += 24;
  const col1 = M;
  const col2 = M + 185;
  const col3 = M + 355;
  const section = (title, x, yy) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(title.toUpperCase(), x, yy);
  };
  const lineText = (text, x, yy, opts = {}) => {
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(opts.size || 9.5);
    doc.setTextColor(...(opts.color || ink));
    const lines = doc.splitTextToSize(String(text || ''), opts.maxW || 160);
    doc.text(lines, x, yy);
    return lines.length;
  };

  section('Billed to', col1, y);
  section('Order details', col2, y);
  section('Payment', col3, y);
  y += 16;
  lineText(customerName, col1, y, { bold: true, maxW: 165 });
  lineText(safe(order.channel), col2, y, { maxW: 150 });
  lineText(safe(order.paymentStatus), col3, y, { maxW: 140, bold: true });

  y += 15;
  if (customerPhone && customerPhone !== '-') lineText(customerPhone, col1, y, { color: [70, 70, 68], maxW: 165 });
  lineText(`Order status: ${safe(order.status)}`, col2, y, { color: [70, 70, 68], maxW: 150 });
  lineText(`Method: ${safe(order.paymentMethod)}`, col3, y, { color: [70, 70, 68], maxW: 140 });

  if (customerAddress && customerAddress !== '-') {
    y += 15;
    const addrLines = doc.splitTextToSize(customerAddress, 165);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(85, 85, 82);
    doc.text(addrLines, col1, y);
    y += (addrLines.length - 1) * 12;
  }

  y += 24;
  doc.setDrawColor(...line);
  doc.line(M, y, R, y);

  // Items table
  const body = (order.items || []).map((item) => {
    const name = safe(item.productName || item.name, 'Item');
    const sku = item.sku ? `\n${item.sku}` : '';
    return [
      name + sku,
      String(item.quantity || 0),
      moneyRs(item.unitPricePaise ?? item.sellingPricePaise ?? 0),
      moneyRs(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0))),
    ];
  });

  autoTable(doc, {
    startY: y + 14,
    margin: { left: M, right: M },
    head: [['Item', 'Qty', 'Unit price', 'Amount']],
    body: body.length ? body : [['No items', '', '', '']],
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      textColor: [45, 45, 43],
      cellPadding: { top: 10, right: 6, bottom: 10, left: 6 },
      lineColor: [235, 235, 231],
      lineWidth: { bottom: 0.5 },
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [248, 247, 244],
      textColor: [100, 100, 96],
      fontStyle: 'bold',
      fontSize: 7.8,
      cellPadding: { top: 9, right: 6, bottom: 9, left: 6 },
      lineWidth: { bottom: 0.7 },
      lineColor: [216, 216, 211],
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 42, halign: 'right' },
      2: { cellWidth: 95, halign: 'right' },
      3: { cellWidth: 95, halign: 'right', textColor: [28, 28, 28], fontStyle: 'normal' },
    },
    didParseCell: (data) => {
      // make SKU line muted (jsPDF-autotable doesn't support rich text; keep simple)
      if (data.section === 'body' && data.column.index === 0) {
        data.cell.styles.fontSize = 9.5;
      }
    },
  });

  // Totals
  let ty = (doc.lastAutoTable?.finalY || y + 40) + 22;
  if (ty > H - 170) { doc.addPage(); ty = 50; }
  const totalsX = R - 210;
  const valuesX = R;
  const totalRows = [
    ['Subtotal', moneyRs(order.subtotalPaise || 0), false],
    ['Discount', `- ${moneyRs(order.discountPaise || 0)}`, false],
    ['Shipping', moneyRs(order.shippingPaise || 0), false],
    ['Total', moneyRs(order.totalPaise || 0), true],
    ['Amount paid', moneyRs(order.amountPaidPaise || 0), false],
    ['Balance due', moneyRs(order.dueAmountPaise || 0), false],
  ];

  totalRows.forEach(([labelText, valueText, isTotal]) => {
    if (isTotal) {
      doc.setDrawColor(...line);
      doc.line(totalsX, ty - 10, valuesX, ty - 10);
      doc.setDrawColor(...accent);
      doc.line(totalsX, ty + 8, valuesX, ty + 8);
    }
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 11 : 9.2);
    doc.setTextColor(...(isTotal ? ink : muted));
    doc.text(labelText, totalsX, ty);
    doc.setTextColor(...ink);
    doc.text(valueText, valuesX, ty, { align: 'right' });
    ty += isTotal ? 24 : 16;
  });

  // Notes
  if (order.notes) {
    let ny = ty + 10;
    if (ny > H - 110) { doc.addPage(); ny = 50; }
    doc.setDrawColor(...line);
    doc.line(M, ny, R, ny);
    ny += 18;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(...muted);
    doc.text('NOTES', M, ny);
    ny += 14;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.2); doc.setTextColor(75, 75, 72);
    const noteLines = doc.splitTextToSize(String(order.notes), R - M);
    doc.text(noteLines, M, ny);
  }

  // Footer
  const footerY = H - 34;
  doc.setDrawColor(...line);
  doc.line(M, footerY - 12, R, footerY - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(135, 135, 130);
  doc.text(`${business}`, M, footerY);
  doc.text('Thank you for your business.', R, footerY, { align: 'right' });

  // page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Page ${i} of ${pageCount}`, W / 2, H - 18, { align: 'center' });
  }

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
  const due = Number(order.dueAmountPaise || 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}><ArrowLeft size={18} /><span>Back</span></button>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="btn btn-secondary flex-1 sm:flex-none" onClick={() => window.print()}><Printer size={18} /><span>Print</span></button>
          <button className="btn btn-primary flex-1 sm:flex-none" onClick={downloadPdf}><Download size={18} /><span>Download PDF</span></button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto bg-[#fcfcfa] text-[#1c1c1c] border border-[#e7e7e2] rounded-[20px] shadow-sm print:shadow-none print:border-0 print:rounded-none overflow-hidden" id="invoice">
        <div className="h-[3px] bg-[#c97a4a]" />
        <div className="p-6 sm:p-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-8 pb-7 border-b border-[#e4e4df]">
            <div className="max-w-sm">
              <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#8a8a85]">{settings.businessName}</p>
              <h1 className="mt-4 text-[30px] sm:text-[38px] leading-none font-semibold tracking-[-0.02em] text-[#1c1c1c]">Invoice</h1>
              {settings.location && <p className="mt-4 text-sm leading-6 text-[#6f6f6a]">{settings.location}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-medium text-[#1c1c1c]">{order.orderNumber}</p>
              <p className="mt-2 text-sm text-[#6f6f6a]">Issued {formatDate(order.orderDate)}</p>
              <div className="mt-4 flex sm:justify-end gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-full bg-[#f2efeb] text-[#7a5a45] text-[11px] font-medium">{order.paymentStatus}</span>
                <span className="px-2.5 py-1 rounded-full bg-[#f3f3f1] text-[#5f5f5b] text-[11px] font-medium">{order.status}</span>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-7 py-7 border-b border-[#e4e4df]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8a85]">Billed to</p>
              <p className="mt-3 text-[15px] font-medium text-[#1c1c1c]">{customerName}</p>
              {customerPhone && <p className="mt-1.5 text-sm text-[#666661]">{customerPhone}</p>}
              {customerAddress && <p className="mt-1.5 text-sm text-[#666661] whitespace-pre-line leading-6">{customerAddress}</p>}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8a85]">Order</p>
              <div className="mt-3 space-y-1.5 text-sm">
                <p className="text-[#6f6f6a]">Channel <span className="text-[#1c1c1c] ml-1">{order.channel || '-'}</span></p>
                <p className="text-[#6f6f6a]">Order no. <span className="text-[#1c1c1c] ml-1">{order.orderNumber || '-'}</span></p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8a85]">Payment</p>
              <div className="mt-3 space-y-1.5 text-sm">
                <p className="text-[#6f6f6a]">Method <span className="text-[#1c1c1c] ml-1">{order.paymentMethod || '-'}</span></p>
                <p className="text-[#6f6f6a]">Balance due <span className={`ml-1 font-medium ${due > 0 ? 'text-[#a85d3a]' : 'text-[#1c1c1c]'}`}>{formatINRPaise(due)}</span></p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="py-7">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-[#d8d8d3]">
                    <th className="py-3 pr-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7f7f7a]">Item</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7f7f7a]">Qty</th>
                    <th className="py-3 px-3 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7f7f7a]">Unit price</th>
                    <th className="py-3 pl-3 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7f7f7a]">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((item, idx) => (
                    <tr key={idx} className="border-b border-[#ebebE7] align-top">
                      <td className="py-4 pr-4">
                        <p className="font-medium text-[#1f1f1d]">{item.productName || item.name}</p>
                        {item.sku && <p className="mt-1 text-xs tracking-[0.02em] text-[#8a8a85]">{item.sku}</p>}
                      </td>
                      <td className="py-4 px-3 text-right text-[#555551] tabular-nums">{item.quantity}</td>
                      <td className="py-4 px-3 text-right text-[#555551] tabular-nums">{formatINRPaise(item.unitPricePaise ?? item.sellingPricePaise ?? 0)}</td>
                      <td className="py-4 pl-3 text-right font-medium text-[#1c1c1c] tabular-nums">{formatINRPaise(item.lineTotalPaise ?? ((item.quantity || 0) * (item.unitPricePaise ?? 0)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full sm:w-[320px]">
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Subtotal</span><span className="text-[#333330] tabular-nums">{formatINRPaise(order.subtotalPaise || 0)}</span></div>
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Discount</span><span className="text-[#333330] tabular-nums">- {formatINRPaise(order.discountPaise || 0)}</span></div>
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Shipping</span><span className="text-[#333330] tabular-nums">{formatINRPaise(order.shippingPaise || 0)}</span></div>
              </div>
              <div className="mt-4 pt-4 border-t border-[#d8d8d3] flex justify-between gap-6 items-baseline">
                <span className="text-sm font-semibold text-[#1c1c1c]">Total</span>
                <span className="text-xl font-semibold tracking-tight text-[#1c1c1c] tabular-nums">{formatINRPaise(order.totalPaise || 0)}</span>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Amount paid</span><span className="text-[#333330] tabular-nums">{formatINRPaise(order.amountPaidPaise || 0)}</span></div>
                <div className="flex justify-between gap-6"><span className="text-[#6f6f6a]">Balance due</span><span className={`font-medium tabular-nums ${due > 0 ? 'text-[#a85d3a]' : 'text-[#1c1c1c]'}`}>{formatINRPaise(order.dueAmountPaise || 0)}</span></div>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="mt-8 pt-6 border-t border-[#e4e4df]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8a85]">Notes</p>
              <p className="mt-3 text-sm text-[#5f5f5a] whitespace-pre-line leading-6 max-w-2xl">{order.notes}</p>
            </div>
          )}

          <div className="mt-10 pt-5 border-t border-[#e4e4df] flex flex-col sm:flex-row gap-2 sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#1c1c1c]">{settings.businessName}</p>
              {settings.location && <p className="mt-1 text-xs text-[#8a8a85]">{settings.location}</p>}
            </div>
            <p className="text-xs text-[#8a8a85]">Thank you for your business.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
