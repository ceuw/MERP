import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, X, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { formatINRPaise, paiseToRupeeString, rupeesToPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
];

function paymentLabel(status) { return ({ unpaid: 'Unpaid', partial: 'Partial', paid: 'Paid' }[status] || status); }
function StatusBadge({ status }) {
  const styles = { paid: 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]', partial: 'bg-[color-mix(in_srgb,#d89b2b_14%,transparent)] text-[#d89b5a]', unpaid: 'bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]' };
  return <span className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium ${styles[status] || 'bg-[var(--surface-muted)] text-[var(--muted)]'}`}>{paymentLabel(status)}</span>;
}
function PurchaseStateBadge({ status }) {
  if (status === 'Cancelled') return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]">Cancelled</span>;
  return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[#eef5ff] text-[#3f6fb0]">Recorded</span>;
}
function Field({ label, children, hint }) { return <div><label className="label">{label}</label>{children}{hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}</div>; }

function PurchaseModal({ open, onClose, onSaved }) {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [supplier, setSupplier] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(toDateInputValue(new Date()));
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaidRupees, setAmountPaidRupees] = useState('0.00');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [draftProduct, setDraftProduct] = useState('');
  const [draftQty, setDraftQty] = useState('1');
  const [draftCost, setDraftCost] = useState('');

  useEffect(() => {
    if (!open) return;
    setError(''); setSupplier(''); setPurchaseDate(toDateInputValue(new Date())); setPaymentMethod('cash'); setAmountPaidRupees('0.00'); setNotes(''); setItems([]); setDraftProduct(''); setDraftQty('1'); setDraftCost(''); setLoadingData(true);
    Promise.all([api.get('/suppliers'), api.get('/products', { params: { status: 'active', limit: 100 } })])
      .then(([sRes, pRes]) => { setSuppliers(sRes.data.items || []); setProducts(pRes.data.items || []); })
      .catch((err) => setError(err.message || 'Could not load form data')).finally(() => setLoadingData(false));
  }, [open]);

  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);
  const totalPaise = useMemo(() => items.reduce((sum, i) => sum + i.quantity * i.unitCostPaise, 0), [items]);
  const onDraftProductChange = (id) => { setDraftProduct(id); const p = productMap.get(id); if (p) setDraftCost(paiseToRupeeString(p.purchaseCostPaise)); };
  const addItem = () => {
    setError('');
    if (!draftProduct) return setError('Select a product to add.');
    const qty = Number.parseInt(draftQty, 10); const unitCostPaise = rupeesToPaise(draftCost);
    if (!Number.isInteger(qty) || qty < 1) return setError('Quantity must be at least 1.');
    if (unitCostPaise === null) return setError('Enter a valid unit cost.');
    const p = productMap.get(draftProduct); if (!p) return setError('Selected product not found.');
    setItems((prev) => { const idx = prev.findIndex((x) => x.product === draftProduct && x.unitCostPaise === unitCostPaise); if (idx >= 0) { const next = [...prev]; next[idx] = { ...next[idx], quantity: next[idx].quantity + qty }; return next; } return [...prev, { product: p._id, name: p.name, sku: p.sku, quantity: qty, unitCostPaise }]; });
    setDraftProduct(''); setDraftQty('1'); setDraftCost('');
  };
  const removeItem = (index) => setItems((prev) => prev.filter((_, i) => i !== index));
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!supplier) return setError('Select a supplier.');
    if (items.length === 0) return setError('Add at least one product.');
    const amountPaidPaise = rupeesToPaise(amountPaidRupees);
    if (amountPaidPaise === null) return setError('Enter a valid amount paid.');
    if (amountPaidPaise > totalPaise) return setError('Amount paid cannot exceed total.');
    setSaving(true);
    try {
      await api.post('/purchases', { supplier, purchaseDate, paymentMethod, amountPaidPaise, notes: notes.trim(), items: items.map((i) => ({ product: i.product, quantity: i.quantity, unitCostPaise: i.unitCostPaise })) });
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not save purchase'); } finally { setSaving(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-3xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[94dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="sticky top-0 bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">Record purchase</h2><p className="text-sm text-[var(--muted)]">Add incoming stock from a supplier.</p></div>
            <button onClick={onClose} className="w-10 h-10 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--muted)]" aria-label="Close"><X size={20} /></button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            {loadingData ? <p className="text-sm text-[var(--muted)]">Loading...</p> : (<>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Supplier *"><select className="input" value={supplier} onChange={(e) => setSupplier(e.target.value)} required><option value="">Select supplier</option>{suppliers.filter(s => !s.isArchived).map((s) => (<option key={s._id} value={s._id}>{s.name}</option>))}</select></Field>
                <Field label="Purchase date *"><input type="date" className="input" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required /></Field>
              </div>
              <div className="border border-[var(--border)] rounded-xl p-3 sm:p-4 bg-[var(--surface-muted)]">
                <p className="text-sm font-medium text-[var(--text)] mb-3">Items</p>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_90px_120px_auto] gap-2 items-end">
                  <div>
                    <label className="label">Product</label>
                    <select className="input" value={draftProduct} onChange={(e) => onDraftProductChange(e.target.value)}>
                      <option value="">{products.length ? 'Select product' : 'No active products found'}</option>
                      {products.map((p) => (<option key={p._id} value={p._id}>{p.name} ({p.sku})</option>))}
                    </select>
                    {!loadingData && products.length === 0 && <p className="mt-1 text-xs text-[var(--danger)]">Add products in Inventory first.</p>}
                  </div>
                  <div><label className="label">Qty</label><input className="input" inputMode="numeric" value={draftQty} onChange={(e) => setDraftQty(e.target.value)} /></div>
                  <div><label className="label">Unit cost (₹)</label><input className="input" inputMode="decimal" value={draftCost} onChange={(e) => setDraftCost(e.target.value)} placeholder="0.00" /></div>
                  <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={addItem}>Add</button>
                </div>
                {items.length > 0 && <div className="mt-4 space-y-2">{items.map((item, idx) => (<div key={`${item.product}-${idx}`} className="flex items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2"><div className="min-w-0"><p className="text-sm font-medium truncate">{item.name}</p><p className="text-xs text-[var(--muted)]">{item.quantity} × {formatINRPaise(item.unitCostPaise)}</p></div><div className="flex items-center gap-3"><span className="text-sm font-medium">{formatINRPaise(item.quantity * item.unitCostPaise)}</span><button type="button" className="w-9 h-9 rounded-lg hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)] flex items-center justify-center" onClick={() => removeItem(idx)} aria-label="Remove item"><Trash2 size={16} /></button></div></div>))}</div>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Payment method"><select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></Field>
                <Field label="Amount paid (₹)" hint={`Total: ${formatINRPaise(totalPaise)}`}><input className="input" inputMode="decimal" value={amountPaidRupees} onChange={(e) => setAmountPaidRupees(e.target.value)} /></Field>
              </div>
              <Field label="Notes"><textarea className="input min-h-[84px] py-3" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" /></Field>
              <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] px-4 py-3 flex items-center justify-between"><span className="text-sm text-[var(--muted)]">Total</span><span className="text-lg font-semibold">{formatINRPaise(totalPaise)}</span></div>
              {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2"><button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving || loadingData}>{saving ? 'Saving...' : 'Save purchase'}</button></div>
            </>)}
          </form>
        </div>
      </div>
    </div>
  );
}

function PurchaseDetailModal({ purchase, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!purchase) return null;
  const cancel = async () => {
    if (!window.confirm('Cancel this purchase and reverse its stock? This cannot be undone.')) return;
    setSaving(true); setError('');
    try { await api.post(`/purchases/${purchase._id}/cancel`); onSaved(); onClose(); }
    catch (err) { setError(err.message || 'Could not cancel purchase'); }
    finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">{purchase.purchaseNumber}</h2><p className="text-sm text-[var(--muted)]">{formatDate(purchase.purchaseDate)} · {purchase.supplierName}</p></div>
            <button onClick={onClose} className="btn btn-ghost px-3">Close</button>
          </div>
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap gap-2"><PurchaseStateBadge status={purchase.status} /><StatusBadge status={purchase.paymentStatus} /></div>
            <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
              {(purchase.items || []).map((item, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0"><p className="font-medium truncate">{item.productName}</p><p className="text-xs text-[var(--muted)]">{item.quantity} × {formatINRPaise(item.unitCostPaise)}</p></div>
                  <span className="font-medium">{formatINRPaise(item.lineTotalPaise)}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] px-4 py-3 space-y-1 text-sm">
              <div className="flex justify-between font-semibold"><span>Total</span><span>{formatINRPaise(purchase.totalAmountPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Paid</span><span>{formatINRPaise(purchase.amountPaidPaise)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--muted)]">Due</span><span>{formatINRPaise(purchase.dueAmountPaise)}</span></div>
            </div>
            {purchase.notes && <p className="text-sm text-[var(--muted)]">{purchase.notes}</p>}
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Close</button>
              {purchase.status !== 'Cancelled' && <button type="button" className="btn btn-danger w-full sm:w-auto" onClick={cancel} disabled={saving}>{saving ? 'Cancelling...' : 'Cancel purchase'}</button>}
            </div>
            {purchase.status !== 'Cancelled' && <p className="text-xs text-[var(--muted)]">Cancelling reverses the stock added by this purchase. It will fail if stock has already been sold.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PurchasesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try { const res = await api.get('/purchases', { params: { limit: 50 } }); setItems(res.data.items || []); }
    catch (err) { setError(err.message || 'Could not load purchases'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => { const q = search.trim().toLowerCase(); if (!q) return items; return items.filter((p) => [p.purchaseNumber, p.supplierName, p.paymentStatus, p.status].some((v) => String(v || '').toLowerCase().includes(q))); }, [items, search]);

  return (
    <div>
      <PageHeader title="Purchases" subtitle="Record supplier purchases and incoming stock." action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => setModalOpen(true)}><Plus size={18} /><span>Record purchase</span></button>} />
      <div className="card p-3 sm:p-4 mb-4"><div className="relative"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" /><input className="input pl-10" placeholder="Search purchases..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
      {loading ? <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-28" />)}</div> : filtered.length === 0 ? (
        <EmptyState title={search ? 'No purchases found' : 'No purchases yet'} description={search ? 'Try a different search.' : 'Record your first supplier purchase to update stock.'} action={!search ? <button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={18} /><span>Record purchase</span></button> : null} />
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <button key={p._id} className="card p-4 w-full text-left" onClick={() => setSelected(p)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-medium text-[var(--text)]">{p.purchaseNumber}</p><PurchaseStateBadge status={p.status} /><StatusBadge status={p.paymentStatus} /></div>
                  <p className="text-sm text-[var(--muted)] mt-1 truncate">{p.supplierName}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{formatDate(p.purchaseDate)} · {p.items?.length || 0} item(s)</p>
                </div>
                <div className="text-right flex-shrink-0"><p className="font-semibold text-[var(--text)]">{formatINRPaise(p.totalAmountPaise)}</p><p className="text-xs text-[var(--muted)] mt-1">Due {formatINRPaise(p.dueAmountPaise)}</p></div>
              </div>
            </button>
          ))}
        </div>
      )}
      <PurchaseModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} />
      <PurchaseDetailModal purchase={selected} onClose={() => setSelected(null)} onSaved={load} />
    </div>
  );
}
