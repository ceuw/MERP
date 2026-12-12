import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Phone, User, MapPin, Truck } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';

const EMPTY = { name: '', contactPerson: '', phone: '', address: '', notes: '' };

function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function SupplierModal({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing ? {
        name: editing.name || '',
        contactPerson: editing.contactPerson || '',
        phone: editing.phone || '',
        address: editing.address || '',
        notes: editing.notes || '',
      } : EMPTY);
      setError('');
    }
  }, [open, editing]);

  if (!open) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Supplier name is required');
    setSaving(true);
    setError('');
    try {
      if (editing) await api.patch(`/suppliers/${editing._id}`, form);
      else await api.post('/suppliers', form);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save supplier');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-lg md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{editing ? 'Edit supplier' : 'Add supplier'}</h2>
              <p className="text-sm text-[var(--muted)]">Wholesaler or vendor details.</p>
            </div>
            <button onClick={onClose} className="btn btn-ghost px-3">Close</button>
          </div>
          <form onSubmit={submit} className="p-4 sm:p-6 space-y-4">
            <Field label="Supplier name *">
              <input className="input" value={form.name} onChange={set('name')} placeholder="Supplier name" required />
            </Field>
            <Field label="Contact person">
              <input className="input" value={form.contactPerson} onChange={set('contactPerson')} placeholder="Name" />
            </Field>
            <Field label="Phone">
              <input className="input" value={form.phone} onChange={set('phone')} placeholder="Phone number" />
            </Field>
            <Field label="Address">
              <input className="input" value={form.address} onChange={set('address')} placeholder="Address" />
            </Field>
            <Field label="Notes">
              <textarea className="input min-h-[90px] py-3" value={form.notes} onChange={set('notes')} placeholder="Notes" />
            </Field>
            {error && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving...' : 'Save supplier'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function SuppliersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/suppliers', { params: search.trim() ? { search: search.trim() } : {} });
      setItems(res.data.items || []);
    } catch (err) {
      setError(err.message || 'Could not load suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div>
      <PageHeader
        title="Suppliers"
        subtitle="Keep track of wholesalers and vendor details."
        action={<button className="btn btn-primary w-full sm:w-auto" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add supplier</span></button>}
      />

      <div className="card p-3 sm:p-4 mb-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input className="input pl-10" placeholder="Search suppliers..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-4 animate-pulse h-24" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState
          title={search ? 'No suppliers found' : 'No suppliers yet'}
          description={search ? 'Try a different search.' : 'Add your first supplier to start recording purchases.'}
          action={!search ? <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={18} /><span>Add supplier</span></button> : null}
        />
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <div key={s._id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)] flex-shrink-0">
                      <Truck size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--text)] truncate">{s.name}</p>
                      {s.contactPerson && <p className="text-xs text-[var(--muted)] truncate flex items-center gap-1"><User size={12} />{s.contactPerson}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--muted)]">
                    {s.phone && <span className="inline-flex items-center gap-1"><Phone size={14} />{s.phone}</span>}
                    {s.address && <span className="inline-flex items-center gap-1"><MapPin size={14} />{s.address}</span>}
                  </div>
                </div>
                <button className="btn btn-secondary min-h-[40px] px-3 py-2" onClick={() => { setEditing(s); setModalOpen(true); }}>
                  <Pencil size={16} /><span className="hidden sm:inline">Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} editing={editing} />
    </div>
  );
}
