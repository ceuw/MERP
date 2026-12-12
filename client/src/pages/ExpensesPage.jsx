import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Receipt } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { formatINRPaise, paiseToRupeeString, rupeesToPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';

const CATEGORIES = ['Shipping', 'Packaging', 'Marketing', 'Transportation', 'Rent', 'Utilities', 'Miscellaneous'];
const METHODS = [
  { value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'bank_transfer', label: 'Bank transfer' }, { value: 'card', label: 'Card' }, { value: 'other', label: 'Other' },
];

const EMPTY = { title: '', category: '', amountRupees: '', date: toDateInputValue(new Date()), paymentMethod: 'cash', description: '', receiptUrl: '' };

function ExpenseModal({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing ? {
        title: editing.title || '', category: editing.category || '', amountRupees: paiseToRupeeString(editing.amountPaise),
        date: toDateInputValue(editing.date), paymentMethod: editing.paymentMethod || 'cash', description: editing.description || '', receiptUrl: editing.receiptUrl || '',
      } : { ...EMPTY, date: toDateInputValue(new Date()) });
      setError('');
    }
  }, [open, editing]);
  if (!open) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Title is required.');
    if (!form.category) return setError('Category is required.');
    const amountPaise = rupeesToPaise(form.amountRupees);
    if (amountPaise === null) return setError('Enter a valid amount.');
    setSaving(true);
    try {
      const payload = { title: form.title.trim(), category: form.category, amountPaise, date: form.date, paymentMethod: form.paymentMethod, description: form.description.trim(), receiptUrl: form.receiptUrl.trim() };
      if (editing) await api.patch(`/expenses/${editing._id}`, payload);
      else await api.post('/expenses', payload);
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not save expense'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-lg md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">{editing ? 'Edit expense' : 'Add expense'}</h2><p className="text-sm text-[var(--muted)]">Track a business operating expense.</p></div>
            <button onClick={onClose} className="btn btn-ghost px-3">Close</button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            <div><label className="label">Title *</label><input className="input" value={form.title} onChange={set('title')} placeholder="e.g. Packaging tape" required /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">Category *</label><select className="input" value={form.category} onChange={set('category')} required><option value="">Select category</option>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div><label className="label">Amount (₹) *</label><input className="input" inputMode="decimal" value={form.amountRupees} onChange={set('amountRupees')} placeholder="0.00" required /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">Date *</label><input type="date" className="input" value={form.date} onChange={set('date')} required /></div>
              <div><label className="label">Payment method</label><select className="input" value={form.paymentMethod} onChange={set('paymentMethod')}>{METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
            </div>
            <div><label className="label">Description</label><textarea className="input min-h-[84px] py-3" value={form.description} onChange={set('description')} /></div>
            <div><label className="label">Receipt URL (optional)</label><input className="input" value={form.receiptUrl} onChange={set('receiptUrl')} placeholder="https://..." /></div>
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving...' : 'Save expense'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ExpensesPage() {
  const [items, setItems] = useState([]);
  const [totalAmountPaise, setTotalAmountPaise] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { limit: 100 };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      const res = await api.get('/expenses', { params });
      setItems(res.data.items || []);
      setTotalAmountPaise(res.data.totalAmountPaise || 0);
    } catch (err) { setError(err.message || 'Could not load expenses'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [category]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]); // eslint-disable-line

  const onDelete = async (expense) => {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    try { await api.delete(`/expenses/${expense._id}`); await load(); }
    catch (err) { window.alert(err.message || 'Could not delete expense'); }
  };

  return (
    <div>
      <PageHeader title="Expenses" subtitle="Track operating costs like packaging, shipping, and rent." action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add expense</span></button>} />

      <div className="card p-4 mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">Total (filtered)</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{formatINRPaise(totalAmountPaise)}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] flex items-center justify-center"><Receipt size={20} /></div>
      </div>

      <div className="card p-3 sm:p-4 mb-4 space-y-3">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input className="input pl-10" placeholder="Search expenses..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-24" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState title="No expenses found" description={search || category ? 'Try changing filters.' : 'Record your first business expense.'} action={!search && !category ? <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add expense</span></button> : null} />
      ) : (
        <div className="space-y-3">
          {items.map((e) => (
            <div key={e._id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-[var(--text)] truncate">{e.title}</p>
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[var(--surface-muted)] text-[var(--muted)]">{e.category}</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">{formatDate(e.date)} · {e.paymentMethod.replace('_', ' ')}</p>
                  {e.description && <p className="text-sm text-[var(--muted)] mt-2 line-clamp-2">{e.description}</p>}
                </div>
                <p className="font-semibold text-[var(--text)] flex-shrink-0">{formatINRPaise(e.amountPaise)}</p>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button className="btn btn-secondary min-h-[40px] px-3 py-2" onClick={() => { setEditing(e); setModalOpen(true); }}><Pencil size={16} /><span>Edit</span></button>
                <button className="btn btn-ghost min-h-[40px] px-3 py-2 text-[var(--muted)]" onClick={() => onDelete(e)}><Trash2 size={16} /><span>Delete</span></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ExpenseModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} editing={editing} />
    </div>
  );
}
