import { Supplier } from '../models/Supplier.js';
import { Purchase } from '../models/Purchase.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const { search, includeArchived } = req.query;
  const filter = {};
  if (!includeArchived || includeArchived === 'false') filter.isArchived = false;
  if (search && String(search).trim()) {
    const q = String(search).trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { contactPerson: { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
    ];
  }
  const items = await Supplier.find(filter).sort({ name: 1 });
  res.json({ items });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  const purchases = await Purchase.find({ supplier: supplier._id })
    .sort({ purchaseDate: -1, createdAt: -1 })
    .limit(20);

  res.json({ supplier, purchases });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw new ApiError(400, 'Supplier name is required');

  const supplier = await Supplier.create({
    name,
    contactPerson: String(req.body?.contactPerson || '').trim(),
    phone: String(req.body?.phone || '').trim(),
    address: String(req.body?.address || '').trim(),
    notes: String(req.body?.notes || '').trim(),
  });

  res.status(201).json({ supplier });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  const fields = ['name', 'contactPerson', 'phone', 'address', 'notes'];
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(req.body || {}, field)) {
      const value = String(req.body[field] ?? '').trim();
      if (field === 'name' && !value) throw new ApiError(400, 'Supplier name is required');
      supplier[field] = value;
    }
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'isArchived')) {
    supplier.isArchived = Boolean(req.body.isArchived);
  }

  await supplier.save();
  res.json({ supplier });
});
