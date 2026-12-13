import { useEffect, useState } from 'react';
import { Plus, Search, X, Wallet, ArrowDownLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { formatINRPaise, rupeesToPaise } from '../utils/money.js';
import { formatDate, toDateInputValue } from '../utils/date.js';

const TYPE_LABELS = { capital_in: 'Capital in', capital_out: 'Capital out' };

function TypeBadge({ type }) {
  const isIn = type === 'capital_in';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium ${isIn ? 'bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]' : 'bg-[color-mix(in_srgb,#d89b2b_14%,transparent)] text-[#d89b5a]'}`}>
      {isIn ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
      {TYPE_LABELS[type] || type}
    </span>
  );
}

function Field({ label, children }) { return <div><label className="label">{label}</label>{children}</div>; }

function CapitalModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState({ type: 'capital_in', title: '', amountRupees: '', date: toDateInputValue(new Date()), note: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setError(''); setForm({ type: 'capital_in', title: '', amountRupees: '', date: toDateInputValue(new Date()), note: '' }); } }, [open]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const amountPaise = rupeesToPaise(form.amountRupees);
    if (!form.title.trim()) return setError('Title is required.');
    if (amountPaise === null || amountPaise <= 0) return setError('Enter a valid amount.');
    setSaving(true);
    try {
      await api.post('/capital', { type: form.type, title: form.title.trim(), amountPaise, date: form.date, note: form.note.trim() });
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not save entry'); }
    finally { setSaving(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="sticky top-0 bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">Add capital entry</h2><p className="text-sm text-[var(--muted)]">Record owner investment or withdrawal.</p></div>
            <button onClick={onClose} className="w-10 h-10 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--muted)]" aria-label="Close"><X size={20} /></button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Type">
                <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
                  <option value="capital_in">Capital in (investment)</option>
                  <option value="capital_out">Capital out (withdrawal)</option>
                </select>
              </Field>
              <Field label="Date"><input type="date" className="input" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
            </div>
            <Field label="Title *"><input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Owner investment, Cash withdrawal" required /></Field>
            <Field label="Amount (₹) *"><input className="input" inputMode="decimal" value={form.amountRupees} onChange={(e) => set('amountRupees', e.target.value)} placeholder="0.00" required /></Field>
            <Field label="Note"><textarea className="input min-h-[84px] py-3" value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Optional note" /></Field>
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving...' : 'Save entry'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CapitalPage() {
  const [items, setItems] = useState([]);
  const [totals, setTotals] = useState({ capitalInPaise: 0, capitalOutPaise: 0, netPaise: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await api.get('/capital', { params: type ? { type } : {} });
      setItems(res.data.items || []);
      setTotals(res.data.totals || { capitalInPaise: 0, capitalOutPaise: 0, netPaise: 0 });
    } catch (err) { setError(err.message || 'Could not load capital entries'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [type]);

  const remove = async (entry) => {
    if (!window.confirm(`Delete "${entry.title}"?`)) return;
    try { await api.delete(`/capital/${entry._id}`); await load(); }
    catch (err) { window.alert(err.message || 'Could not delete entry'); }
  };

  const filtered = items.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [e.title, e.note, TYPE_LABELS[e.type]].some((v) => String(v || '').toLowerCase().includes(q));
  });

  return (
    <div>
      <PageHeader title="Capital" subtitle="Track owner investments and withdrawals." action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => setModalOpen(true)}><Plus size={18} /><span>Add entry</span></button>} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <div className="card p-4"><p className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">Capital in</p><p className="mt-1 text-lg font-semibold text-[var(--text)]">{formatINRPaise(totals.capitalInPaise)}</p></div>
        <div className="card p-4"><p className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">Capital out</p><p className="mt-1 text-lg font-semibold text-[var(--text)]">{formatINRPaise(totals.capitalOutPaise)}</p></div>
        <div className="card p-4 col-span-2 sm:col-span-1"><p className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-medium">Net capital</p><p className="mt-1 text-lg font-semibold text-[var(--text)]">{formatINRPaise(totals.netPaise)}</p></div>
      </div>

      <div className="card p-3 sm:p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input className="input pl-10" placeholder="Search entries..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            <option value="capital_in">Capital in</option>
            <option value="capital_out">Capital out</option>
          </select>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      {loading ? <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-20" />)}</div> : filtered.length === 0 ? (
        <EmptyState icon={Wallet} title={search || type ? 'No entries found' : 'No capital entries yet'} description={search || type ? 'Try adjusting filters.' : 'Record owner investments or withdrawals to track capital.'} action={!search && !type ? <button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={18} /><span>Add entry</span></button> : null} />
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => (
            <div key={e._id} className="card p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><p className="font-medium text-[var(--text)] truncate">{e.title}</p><TypeBadge type={e.type} /></div>
                <p className="text-xs text-[var(--muted)] mt-1">{formatDate(e.date)}{e.note ? ` • ${e.note}` : ''}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <p className="font-semibold text-[var(--text)]">{formatINRPaise(e.amountPaise)}</p>
                <button className="w-9 h-9 rounded-lg hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)] flex items-center justify-center" onClick={() => remove(e)} aria-label="Delete"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CapitalModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} />
    </div>
  );
}
