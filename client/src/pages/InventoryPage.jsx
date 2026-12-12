import { useEffect, useMemo, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  X,
  Archive,
  Pencil,
  AlertTriangle,
  IndianRupee,
  Boxes,
  Trash2,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { formatINRPaise, paiseToRupeeString, rupeesToPaise } from '../utils/money.js';
import { PRODUCT_CATEGORIES } from '../utils/constants.js';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: '',
  description: '',
  size: '',
  color: '',
  purchaseCostRupees: '',
  sellingPriceRupees: '',
  stockQuantity: '1',
  lowStockThreshold: '1',
  imageUrl: '',
  notes: '',
  status: 'active',
};

function toForm(product) {
  return {
    name: product.name || '',
    sku: product.sku || '',
    category: product.category || '',
    description: product.description || '',
    size: product.size || '',
    color: product.color || '',
    purchaseCostRupees: paiseToRupeeString(product.purchaseCostPaise),
    sellingPriceRupees: paiseToRupeeString(product.sellingPricePaise),
    stockQuantity: String(product.stockQuantity ?? 0),
    lowStockThreshold: String(product.lowStockThreshold ?? 1),
    imageUrl: product.imageUrl || '',
    notes: product.notes || '',
    status: product.status || 'active',
  };
}

function StockBadge({ product }) {
  if (product.status === 'archived') {
    return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[var(--surface-muted)] text-[var(--muted)]">Archived</span>;
  }
  if (product.stockQuantity === 0) {
    return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] text-[var(--danger)]">Out of stock</span>;
  }
  if (product.stockQuantity <= product.lowStockThreshold) {
    return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[color-mix(in_srgb,#d89b2b_14%,transparent)] text-[#d89b5a]">Low stock</span>;
  }
  return <span className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-medium bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-[var(--success)]">In stock</span>;
}

function SummaryCard({ icon: Icon, label, value, tone = 'default' }) {
  const toneMap = {
    default: 'bg-[var(--surface-muted)] text-[#444]',
    warn: 'bg-[#fff8e8] text-[#d89b5a]',
    accent: 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)]',
  };
  return (
    <div className="card p-4 min-w-0">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${toneMap[tone]}`}>
          <Icon size={20} strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)] truncate">{label}</p>
          <p className="mt-0.5 text-lg sm:text-xl font-semibold tracking-tight text-[var(--text)] break-words">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

function ProductFormModal({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing ? toForm(editing) : EMPTY_FORM);
      setError('');
    }
  }, [open, editing]);

  if (!open) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const purchaseCostPaise = rupeesToPaise(form.purchaseCostRupees);
    const sellingPricePaise = rupeesToPaise(form.sellingPriceRupees);
    const stockQuantity = Number.parseInt(form.stockQuantity, 10);
    const lowStockThreshold = Number.parseInt(form.lowStockThreshold || '0', 10);

    if (!form.name.trim()) return setError('Product name is required.');
    if (!form.category) return setError('Category is required.');
    if (purchaseCostPaise === null) return setError('Enter a valid purchase cost (e.g. 250 or 250.00).');
    if (sellingPricePaise === null) return setError('Enter a valid selling price (e.g. 499 or 499.00).');
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) return setError('Stock quantity must be 0 or more.');
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) return setError('Low stock threshold must be 0 or more.');

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || undefined,
      category: form.category,
      description: form.description.trim(),
      size: form.size.trim(),
      color: form.color.trim(),
      purchaseCostPaise,
      sellingPricePaise,
      stockQuantity,
      lowStockThreshold,
      imageUrl: form.imageUrl.trim(),
      notes: form.notes.trim(),
      status: form.status,
    };

    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/products/${editing._id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40">
      <button className="absolute inset-0 bg-black/30" aria-label="Close" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center p-0 md:p-6">
        <div className="bg-[var(--surface)] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl border border-[var(--border)] shadow-xl max-h-[92dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          <div className="sticky top-0 bg-[color-mix(in_srgb,var(--surface)_95%,transparent)] backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text)]">
                {editing ? 'Edit product' : 'Add product'}
              </h2>
              <p className="text-sm text-[var(--muted)]">
                {editing ? 'Update product details and stock.' : 'Add a new item to your inventory.'}
              </p>
            </div>
            <button onClick={onClose} className="w-10 h-10 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--muted)]" aria-label="Close">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
            <Field label="Product name *">
              <input className="input" value={form.name} onChange={set('name')} placeholder="e.g. Vintage Levi's Denim Jacket" required />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Category *">
                <select className="input" value={form.category} onChange={set('category')} required>
                  <option value="">Select category</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="SKU" hint="Leave blank to auto-generate.">
                <input className="input" value={form.sku} onChange={set('sku')} placeholder="Auto" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Size">
                <input className="input" value={form.size} onChange={set('size')} placeholder="S / M / L / 32" />
              </Field>
              <Field label="Color">
                <input className="input" value={form.color} onChange={set('color')} placeholder="e.g. Blue" />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Purchase cost (₹) *">
                <input className="input" inputMode="decimal" value={form.purchaseCostRupees} onChange={set('purchaseCostRupees')} placeholder="0.00" required />
              </Field>
              <Field label="Selling price (₹) *">
                <input className="input" inputMode="decimal" value={form.sellingPriceRupees} onChange={set('sellingPriceRupees')} placeholder="0.00" required />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Stock quantity *">
                <input className="input" inputMode="numeric" value={form.stockQuantity} onChange={set('stockQuantity')} placeholder="1" required />
              </Field>
              <Field label="Low stock alert">
                <input className="input" inputMode="numeric" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} placeholder="1" />
              </Field>
            </div>

            <Field label="Image URL">
              <input className="input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
            </Field>

            <Field label="Description">
              <textarea className="input min-h-[96px] py-3" value={form.description} onChange={set('description')} placeholder="Condition, notes, fit, etc." />
            </Field>

            {editing && (
              <Field label="Status">
                <select className="input" value={form.status} onChange={set('status')}>
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>
            )}

            {error && (
              <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button type="button" className="btn btn-secondary w-full sm:w-auto" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');
  const [status, setStatus] = useState('active');
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50, status: status || 'active' };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (stock) params.stock = stock;
      const [listRes, summaryRes] = await Promise.all([
        api.get('/products', { params }),
        api.get('/products/summary'),
      ]);
      setItems(listRes.data.items || []);
      setSummary(summaryRes.data.summary || null);
    } catch (err) {
      setError(err.message || 'Could not load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, category, stock]);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setModalOpen(true);
  };

  const archive = async (product) => {
    if (!window.confirm(`Archive "${product.name}"? You can restore it later from Archived.`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      await load();
    } catch (err) {
      window.alert(err.message || 'Could not archive product');
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Permanently delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${product._id}?permanent=true`);
      await load();
    } catch (err) {
      window.alert(err.message || 'Could not delete product');
    }
  };

  const hasFilters = !!(search || category || stock || status !== 'active');

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Manage products, stock levels, and pricing."
        action={
          <button onClick={openCreate} className="btn btn-primary w-full sm:w-auto">
            <Plus size={18} />
            <span>Add product</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <SummaryCard icon={Package} label="Products" value={summary?.totalProducts ?? '—'} />
        <SummaryCard icon={Boxes} label="Units in stock" value={summary?.totalUnits ?? '—'} />
        <SummaryCard icon={AlertTriangle} label="Low / out" value={summary ? `${summary.lowStockCount}` : '—'} tone="warn" />
        <SummaryCard icon={IndianRupee} label="Stock value" value={summary ? formatINRPaise(summary.inventoryValuePaise) : '—'} tone="accent" />
      </div>

      <div className="card p-3 sm:p-4 mb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              className="input pl-10"
              placeholder="Search name, SKU, color..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={`btn btn-secondary px-3 ${showFilters ? 'bg-[var(--surface-muted)]' : ''}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Filters"
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-[var(--border)]">
            <div>
              <label className="label">Category</label>
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Stock</label>
              <select className="input" value={stock} onChange={(e) => setStock(e.target.value)}>
                <option value="">All stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
                <option value="in">In stock</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="flex gap-3">
                <div className="w-16 h-16 rounded-xl bg-[var(--surface-muted)]" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-[var(--surface-muted)] rounded w-2/3" />
                  <div className="h-3 bg-[var(--surface-muted)] rounded w-1/3" />
                  <div className="h-3 bg-[var(--surface-muted)] rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No products found' : 'No products yet'}
          description={
            hasFilters
              ? 'Try changing your search or filters.'
              : 'Add your first product to start tracking inventory.'
          }
          action={
            !hasFilters ? (
              <button onClick={openCreate} className="btn btn-primary">
                <Plus size={18} />
                <span>Add product</span>
              </button>
            ) : (
              <button
                onClick={() => { setSearch(''); setCategory(''); setStock(''); setStatus('active'); }}
                className="btn btn-secondary"
              >
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((product) => (
            <div key={product._id} className="card p-4">
              <div className="flex gap-3">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] overflow-hidden flex-shrink-0 flex items-center justify-center text-[var(--muted)]">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <Package size={24} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--text)] truncate">{product.name}</p>
                      <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
                        {product.sku}{product.size ? ` · ${product.size}` : ''}{product.color ? ` · ${product.color}` : ''}
                      </p>
                    </div>
                    <StockBadge product={product} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-medium text-[var(--text)]">{formatINRPaise(product.sellingPricePaise)}</span>
                    <span className="text-[var(--muted)]">Cost {formatINRPaise(product.purchaseCostPaise)}</span>
                    <span className="text-[var(--muted)]">Qty {product.stockQuantity}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button onClick={() => openEdit(product)} className="btn btn-secondary min-h-[40px] px-3 py-2 text-sm">
                      <Pencil size={16} />
                      <span>Edit</span>
                    </button>
                    {product.status !== 'archived' && (
                      <button
                        onClick={() => archive(product)}
                        className="btn btn-ghost min-h-[40px] px-3 py-2 text-sm text-[var(--muted)]"
                      >
                        <Archive size={16} />
                        <span>Archive</span>
                      </button>
                    )}
                    <button
                      onClick={() => remove(product)}
                      className="btn btn-ghost min-h-[40px] px-3 py-2 text-sm text-[var(--danger)]"
                    >
                      <Trash2 size={16} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={load}
        editing={editing}
      />
    </div>
  );
}
