import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, User, Phone, Mail } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';

const EMPTY = { name: '', phone: '', email: '', address: '', notes: '' };

function CustomerModal({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing ? {
        name: editing.name || '', phone: editing.phone || '', email: editing.email || '',
        address: editing.address || '', notes: editing.notes || '',
      } : EMPTY);
      setError('');
    }
  }, [open, editing]);

  if (!open) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Customer name is required');
    setSaving(true); setError('');
    try {
      if (editing) await api.patch(`/customers/${editing._id}`, form);
      else await api.post('/customers', form);
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Could not save customer'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-lg md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{editing ? 'Edit customer' : 'Add customer'}</h2>
              <p className="text-sm text-[var(--muted)]">Customer details for sales and follow-up.</p>
            </div>
            <button onClick={onClose} className="btn btn-ghost px-3">Close</button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            <div><label className="label">Name *</label><input className="input" value={form.name} onChange={set('name')} required /></div>
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={set('phone')} /></div>
            <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={set('email')} /></div>
            <div><label className="label">Address</label><input className="input" value={form.address} onChange={set('address')} /></div>
            <div><label className="label">Notes</label><textarea className="input min-h-[90px] py-3" value={form.notes} onChange={set('notes')} /></div>
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving...' : 'Save customer'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await api.get('/customers', { params: search.trim() ? { search: search.trim() } : {} });
      setItems(res.data.items || []);
    } catch (err) { setError(err.message || 'Could not load customers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]); // eslint-disable-line

  return (
    <div>
      <PageHeader title="Customers" subtitle="Manage customer details and order history." action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add customer</span></button>} />
      <div className="card p-3 sm:p-4 mb-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input className="input pl-10" placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-24" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState title={search ? 'No customers found' : 'No customers yet'} description={search ? 'Try a different search.' : 'Add customers to track orders and contact details. Guest sales are still allowed.'} action={!search ? <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add customer</span></button> : null} />
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <div key={c._id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)] flex-shrink-0"><User size={18} /></div>
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--text)] truncate">{c.name}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--muted)] mt-0.5">
                        {c.phone && <span className="inline-flex items-center gap-1"><Phone size={12} />{c.phone}</span>}
                        {c.email && <span className="inline-flex items-center gap-1"><Mail size={12} />{c.email}</span>}
                      </div>
                    </div>
                  </div>
                </div>
                <button className="btn btn-secondary min-h-[40px] px-3 py-2" onClick={() => { setEditing(c); setModalOpen(true); }}><Pencil size={16} /><span className="hidden sm:inline">Edit</span></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <CustomerModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} editing={editing} />
    </div>
  );
}
