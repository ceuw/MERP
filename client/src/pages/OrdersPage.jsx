import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, X, Trash2, ShoppingCart, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { formatINRPaise, paiseToRupeeString, rupeesToPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';

const CHANNELS = ['Instagram', 'Direct / Word of Mouth', 'Website', 'Physical Store', 'B2B'];
const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'card', label: 'Card' },
  { value: 'cod', label: 'COD' },
  { value: 'other', label: 'Other' },
];

function StatusBadge({ status }) {
  const styles = {
    Pending: 'bg-[var(--surface-muted)] text-[var(--muted)]',
    Confirmed: 'bg-[#eef5ff] text-[#3f6fb0]',
    Processing: 'bg-[color-mix(in_srgb,#d89b2b_14%,transparent)] text-[#d89b5a]',
    Shipped: 'bg-[#f3efff] text-[#6b55b8]',
    Delivered: 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]',
    Cancelled: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]',
    Returned: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]',
  };
  return <span className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium ${styles[status] || 'bg-[var(--surface-muted)] text-[var(--muted)]'}`}>{status}</span>;
}

function PayBadge({ status }) {
  const styles = { Paid: 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]', 'Partially Paid': 'bg-[color-mix(in_srgb,#d89b2b_14%,transparent)] text-[#d89b5a]', Unpaid: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]', Refunded: 'bg-[var(--surface-muted)] text-[var(--muted)]' };
  return <span className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium ${styles[status] || 'bg-[var(--surface-muted)] text-[var(--muted)]'}`}>{status}</span>;
}

function Field({ label, children, hint }) {
  return <div><label className="label">{label}</label>{children}{hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}</div>;
}

function CreateOrderModal({ open, onClose, onSaved }) {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [customer, setCustomer] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [channel, setChannel] = useState('Instagram');
  const [orderDate, setOrderDate] = useState(toDateInputValue(new Date()));
  const [status, setStatus] = useState('Confirmed');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [discountRupees, setDiscountRupees] = useState('0');
  const [shippingRupees, setShippingRupees] = useState('0');
  const [amountPaidRupees, setAmountPaidRupees] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [draftProduct, setDraftProduct] = useState('');
  const [draftQty, setDraftQty] = useState('1');
  const [draftPrice, setDraftPrice] = useState('');

  useEffect(() => {
    if (!open) return;
    setError(''); setCustomer(''); setCustomerName(''); setCustomerPhone(''); setCustomerAddress(''); setChannel('Instagram');
    setOrderDate(toDateInputValue(new Date())); setStatus('Confirmed'); setPaymentMethod('upi');
    setDiscountRupees('0'); setShippingRupees('0'); setAmountPaidRupees(''); setNotes('');
    setItems([]); setDraftProduct(''); setDraftQty('1'); setDraftPrice('');
    setLoadingData(true);
    Promise.all([
      api.get('/products', { params: { status: 'active', limit: 100 } }),
      api.get('/customers'),
    ]).then(([pRes, cRes]) => { setProducts(pRes.data.items || []); setCustomers(cRes.data.items || []); })
      .catch((err) => setError(err.message || 'Could not load form data'))
      .finally(() => setLoadingData(false));
  }, [open]);

  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);
  const subtotalPaise = useMemo(() => items.reduce((s, i) => s + i.quantity * i.unitPricePaise, 0), [items]);
  const discountPaise = rupeesToPaise(discountRupees || '0') ?? 0;
  const shippingPaise = rupeesToPaise(shippingRupees || '0') ?? 0;
  const totalPaise = Math.max(0, subtotalPaise - discountPaise + shippingPaise);

  const onDraftProductChange = (id) => {
    setDraftProduct(id);
    const p = productMap.get(id);
    if (p) setDraftPrice(paiseToRupeeString(p.sellingPricePaise));
  };
  const onCustomerChange = (id) => {
    setCustomer(id);
    if (id === '__online__') {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      return;
    }
    const c = customers.find((x) => x._id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone || '');
      setCustomerAddress(c.address || '');
    } else {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
    }
  };

  const addItem = () => {
    setError('');
    if (!draftProduct) return setError('Select a product.');
    const qty = Number.parseInt(draftQty, 10);
    const unitPricePaise = rupeesToPaise(draftPrice);
    if (!Number.isInteger(qty) || qty < 1) return setError('Quantity must be at least 1.');
    if (unitPricePaise === null) return setError('Enter a valid price.');
    const p = productMap.get(draftProduct);
    if (!p) return setError('Product not found.');
    if (p.stockQuantity < qty) return setError(`Only ${p.stockQuantity} in stock for "${p.name}".`);
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.product === draftProduct);
      if (idx >= 0) {
        const next = [...prev];
        const newQty = next[idx].quantity + qty;
        if (p.stockQuantity < newQty) { setError(`Only ${p.stockQuantity} in stock for "${p.name}".`); return prev; }
        next[idx] = { ...next[idx], quantity: newQty, unitPricePaise };
        return next;
      }
      return [...prev, { product: p._id, name: p.name, sku: p.sku, quantity: qty, unitPricePaise }];
    });
    setDraftProduct(''); setDraftQty('1'); setDraftPrice('');
  };

  const removeItem = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (items.length === 0) return setError('Add at least one product.');
    if (discountPaise > subtotalPaise) return setError('Discount cannot exceed subtotal.');
    const amountPaidPaise = amountPaidRupees === '' ? 0 : rupeesToPaise(amountPaidRupees);
    if (amountPaidPaise === null) return setError('Enter a valid amount paid.');
    if (amountPaidPaise > totalPaise) return setError('Amount paid cannot exceed total.');
    setSaving(true);
    try {
      await api.post('/orders', {
        customer: customer && customer !== '__online__' ? customer : undefined,
        customerName: customerName.trim() || (customer === '__online__' ? 'Online customer' : undefined),
        customerPhone: customerPhone.trim() || undefined,
        customerAddress: customerAddress.trim() || undefined,
        channel, orderDate, status, paymentMethod,
        discountPaise, shippingPaise, amountPaidPaise,
        notes: notes.trim(),
        items: items.map((i) => ({ product: i.product, quantity: i.quantity, unitPricePaise: i.unitPricePaise })),
      });
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not create order'); }
    finally { setSaving(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-3xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[94dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="sticky top-0 bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">New order</h2><p className="text-sm text-[var(--muted)]">Record a sale and deduct stock.</p></div>
            <button onClick={onClose} className="w-10 h-10 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--muted)]" aria-label="Close"><X size={20} /></button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            {loadingData ? <p className="text-sm text-[var(--muted)]">Loading...</p> : (<>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Customer (optional)">
                  <select className="input" value={customer} onChange={(e) => onCustomerChange(e.target.value)}>
                    <option value="">Guest / walk-in</option>
                    <option value="__online__">Online customer</option>
                    {customers.filter(c => !c.isArchived).map((c) => <option key={c._id} value={c._id}>{c.name}{c.phone ? ` (${c.phone})` : ''}</option>)}
                  </select>
                </Field>
                <Field label="Sales channel">
                  <select className="input" value={channel} onChange={(e) => setChannel(e.target.value)}>
                    {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Customer name"><input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={customer === '__online__' ? 'Online customer name' : 'Guest customer name'} /></Field>
                <Field label="Phone"><input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone" /></Field>
              </div>
              {customer === '__online__' && (
                <Field label="Address">
                  <textarea className="input min-h-[80px] py-3" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} placeholder="Delivery address" />
                </Field>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Order date"><input type="date" className="input" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} /></Field>
                <Field label="Order status">
                  <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                    {STATUSES.filter(s => !['Returned'].includes(s)).map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </div>

              <div className="border border-[var(--border)] rounded-xl p-3 sm:p-4 bg-[var(--surface-muted)]">
                <p className="text-sm font-medium text-[var(--text)] mb-3">Items</p>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_90px_120px_auto] gap-2 items-end">
                  <div>
                    <label className="label">Product</label>
                    <select className="input" value={draftProduct} onChange={(e) => onDraftProductChange(e.target.value)}>
                      <option value="">{products.length ? 'Select product' : 'No active products found'}</option>
                      {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.stockQuantity} in stock)</option>)}
                    </select>
                    {!loadingData && products.length === 0 && <p className="mt-1 text-xs text-[var(--danger)]">Add products in Inventory first.</p>}
                  </div>
                  <div><label className="label">Qty</label><input className="input" inputMode="numeric" value={draftQty} onChange={(e) => setDraftQty(e.target.value)} /></div>
                  <div><label className="label">Price (₹)</label><input className="input" inputMode="decimal" value={draftPrice} onChange={(e) => setDraftPrice(e.target.value)} placeholder="0.00" /></div>
                  <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={addItem}>Add</button>
                </div>
                {items.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {items.map((item, idx) => (
                      <div key={`${item.product}-${idx}`} className="flex items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2">
                        <div className="min-w-0"><p className="text-sm font-medium truncate">{item.name}</p><p className="text-xs text-[var(--muted)]">{item.quantity} × {formatINRPaise(item.unitPricePaise)}</p></div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">{formatINRPaise(item.quantity * item.unitPricePaise)}</span>
                          <button type="button" className="w-9 h-9 rounded-lg hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)] flex items-center justify-center" onClick={() => removeItem(idx)} aria-label="Remove"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Discount (₹)"><input className="input" inputMode="decimal" value={discountRupees} onChange={(e) => setDiscountRupees(e.target.value)} /></Field>
                <Field label="Shipping (₹)"><input className="input" inputMode="decimal" value={shippingRupees} onChange={(e) => setShippingRupees(e.target.value)} /></Field>
                <Field label="Payment method">
                  <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </Field>
                <Field label="Amount paid (₹)"><input className="input" inputMode="decimal" value={amountPaidRupees} onChange={(e) => setAmountPaidRupees(e.target.value)} placeholder={paiseToRupeeString(totalPaise)} /></Field>
              </div>

              <Field label="Notes"><textarea className="input min-h-[80px] py-3" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" /></Field>

              <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] px-4 py-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-[var(--muted)]">Subtotal</span><span>{formatINRPaise(subtotalPaise)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--muted)]">Discount</span><span>-{formatINRPaise(discountPaise)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--muted)]">Shipping</span><span>{formatINRPaise(shippingPaise)}</span></div>
                <div className="flex justify-between font-semibold text-base pt-1 border-t border-[var(--border)]"><span>Total</span><span>{formatINRPaise(totalPaise)}</span></div>
              </div>

              {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button>
                <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving || loadingData}>{saving ? 'Saving...' : 'Create order'}</button>
              </div>
            </>)}
          </form>
        </div>
      </div>
    </div>
  );
}

function OrderDetailModal({ order, onClose, onSaved }) {
  const [status, setStatus] = useState(order?.status || 'Pending');
  const [amountPaidRupees, setAmountPaidRupees] = useState(paiseToRupeeString(order?.amountPaidPaise || 0));
  const [notes, setNotes] = useState(order?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (order) {
      setStatus(order.status); setAmountPaidRupees(paiseToRupeeString(order.amountPaidPaise || 0)); setNotes(order.notes || ''); setError('');
    }
  }, [order]);

  if (!order) return null;
  const terminal = ['Cancelled', 'Returned'].includes(order.status);

  const save = async () => {
    setSaving(true); setError('');
    try {
      const amountPaidPaise = rupeesToPaise(amountPaidRupees);
      if (amountPaidPaise === null) { setError('Enter a valid amount paid'); setSaving(false); return; }
      await api.patch(`/orders/${order._id}`, { status, amountPaidPaise, notes });
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not update order'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{order.orderNumber}</h2>
              <p className="text-sm text-[var(--muted)]">{formatDate(order.orderDate)} · {order.channel}</p>
            </div>
            <button onClick={onClose} className="btn btn-ghost px-3">Close</button>
          </div>
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap gap-2"><StatusBadge status={order.status} /><PayBadge status={order.paymentStatus} /></div>
            <div className="text-sm">
              <p className="font-medium">{order.customerName}</p>
              {order.customerPhone && <p className="text-[var(--muted)]">{order.customerPhone}</p>}
            </div>
            <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
              {order.items.map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0"><p className="font-medium truncate">{item.productName}</p><p className="text-xs text-[var(--muted)]">{item.quantity} × {formatINRPaise(item.unitPricePaise)}</p></div>
                  <span className="font-medium">{formatINRPaise(item.lineTotalPaise)}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] px-4 py-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-[var(--muted)]">Subtotal</span><span>{formatINRPaise(order.subtotalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Discount</span><span>-{formatINRPaise(order.discountPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Shipping</span><span>{formatINRPaise(order.shippingPaise)}</span></div>
              <div className="flex justify-between font-semibold pt-1 border-t border-[var(--border)]"><span>Total</span><span>{formatINRPaise(order.totalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Paid</span><span>{formatINRPaise(order.amountPaidPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Due</span><span>{formatINRPaise(order.dueAmountPaise)}</span></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Order status">
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} disabled={terminal}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {terminal && <p className="mt-1 text-xs text-[var(--muted)]">Cancelled/Returned orders cannot be reopened.</p>}
              </Field>
              <Field label="Amount paid (₹)">
                <input className="input" inputMode="decimal" value={amountPaidRupees} onChange={(e) => setAmountPaidRupees(e.target.value)} />
              </Field>
            </div>
            <Field label="Notes"><textarea className="input min-h-[80px] py-3" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Close</button>
              <Link to={`/orders/${order._id}/invoice`} className="btn btn-secondary w-full sm:w-auto"><FileText size={16} /><span>Invoice</span></Link>
              <button type="button" className="btn btn-primary w-full sm:w-auto" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Update order'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { limit: 50 };
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/orders', { params });
      setItems(res.data.items || []);
    } catch (err) { setError(err.message || 'Could not load orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [statusFilter]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]); // eslint-disable-line

  return (
    <div>
      <PageHeader title="Orders" subtitle="Record sales, track payments, and manage order status." action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => setCreateOpen(true)}><Plus size={18} /><span>New order</span></button>} />

      <div className="card p-3 sm:p-4 mb-4 space-y-3">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input className="input pl-10" placeholder="Search order no. or customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div>
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-28" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState title="No orders yet" description="Create your first order to track sales and stock." action={<button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={18} /><span>New order</span></button>} />
      ) : (
        <div className="space-y-3">
          {items.map((o) => (
            <button key={o._id} className="card p-4 w-full text-left" onClick={() => setSelected(o)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-[var(--text)]">{o.orderNumber}</p>
                    <StatusBadge status={o.status} />
                    <PayBadge status={o.paymentStatus} />
                  </div>
                  <p className="text-sm text-[var(--muted)] mt-1 truncate">{o.customerName}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{formatDate(o.orderDate)} · {o.channel} · {o.items?.length || 0} item(s)</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-semibold text-[var(--text)]">{formatINRPaise(o.totalPaise)}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">Due {formatINRPaise(o.dueAmountPaise)}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <CreateOrderModal open={createOpen} onClose={() => setCreateOpen(false)} onSaved={load} />
      <OrderDetailModal order={selected} onClose={() => setSelected(null)} onSaved={load} />
    </div>
  );
}
