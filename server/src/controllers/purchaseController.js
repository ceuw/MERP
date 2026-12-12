import mongoose from 'mongoose';
import { Purchase, PURCHASE_PAYMENT_STATUSES, PAYMENT_METHODS, PURCHASE_STATUSES } from '../models/Purchase.js';
import { Product } from '../models/Product.js';
import { Supplier } from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parsePaise(value, fieldName, { required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${fieldName} is required`);
    return undefined;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative integer (paise)`);
  }
  return n;
}

function parseQty(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) {
    throw new ApiError(400, 'Quantity must be at least 1');
  }
  return n;
}

function computePayment(totalAmountPaise, amountPaidPaise) {
  if (amountPaidPaise > totalAmountPaise) {
    throw new ApiError(400, 'Amount paid cannot exceed total amount');
  }
  const dueAmountPaise = totalAmountPaise - amountPaidPaise;
  let paymentStatus = 'unpaid';
  if (amountPaidPaise === 0) paymentStatus = 'unpaid';
  else if (dueAmountPaise === 0) paymentStatus = 'paid';
  else paymentStatus = 'partial';
  return { dueAmountPaise, paymentStatus };
}

function generatePurchaseNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PU-${ymd}-${rand}`;
}

async function withOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    // Fallback for standalone MongoDB (no replica set) where transactions aren't supported.
    const msg = String(err?.message || '');
    if (msg.includes('Transaction numbers are only allowed') || msg.includes('replica set') || msg.includes('mongos')) {
      return work(null);
    }
    throw err;
  } finally {
    session.endSession();
  }
}

export const listPurchases = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.supplier) filter.supplier = req.query.supplier;
  if (req.query.paymentStatus && PURCHASE_PAYMENT_STATUSES.includes(req.query.paymentStatus)) {
    filter.paymentStatus = req.query.paymentStatus;
  }

  const [items, total] = await Promise.all([
    Purchase.find(filter).sort({ purchaseDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    Purchase.countDocuments(filter),
  ]);

  res.json({ items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

export const getPurchase = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id).populate('supplier', 'name phone contactPerson');
  if (!purchase) throw new ApiError(404, 'Purchase not found');
  res.json({ purchase });
});

export const createPurchase = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const supplierId = String(body.supplier || '').trim();
  if (!supplierId) throw new ApiError(400, 'Supplier is required');

  const supplier = await Supplier.findById(supplierId);
  if (!supplier) throw new ApiError(400, 'Supplier not found');
  if (supplier.isArchived) throw new ApiError(400, 'Cannot create purchase for an archived supplier');

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) throw new ApiError(400, 'At least one purchase item is required');

  // Normalize and validate items
  const normalizedItems = rawItems.map((item) => ({
    product: String(item.product || '').trim(),
    quantity: parseQty(item.quantity),
    unitCostPaise: parsePaise(item.unitCostPaise, 'Unit cost'),
  }));

  const productIds = normalizedItems.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  for (const item of normalizedItems) {
    const product = productMap.get(item.product);
    if (!product) throw new ApiError(400, 'One or more products were not found');
    if (product.status === 'archived') {
      throw new ApiError(400, `Product "${product.name}" is archived`);
    }
  }

  const items = normalizedItems.map((item) => {
    const product = productMap.get(item.product);
    return {
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitCostPaise: item.unitCostPaise,
      lineTotalPaise: item.quantity * item.unitCostPaise,
    };
  });

  const totalAmountPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  const amountPaidPaise = parsePaise(body.amountPaidPaise ?? 0, 'Amount paid', { required: false }) ?? 0;
  const { dueAmountPaise, paymentStatus } = computePayment(totalAmountPaise, amountPaidPaise);

  const paymentMethod = PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'cash';
  const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : new Date();
  if (Number.isNaN(purchaseDate.getTime())) throw new ApiError(400, 'Invalid purchase date');

  let purchaseNumber;
  for (let i = 0; i < 5; i += 1) {
    purchaseNumber = generatePurchaseNumber();
    // eslint-disable-next-line no-await-in-loop
    const exists = await Purchase.exists({ purchaseNumber });
    if (!exists) break;
    purchaseNumber = null;
  }
  if (!purchaseNumber) throw new ApiError(500, 'Could not generate purchase number');

  const purchase = await withOptionalTransaction(async (session) => {
    const docs = await Purchase.create(
      [
        {
          purchaseNumber,
          supplier: supplier._id,
          supplierName: supplier.name,
          purchaseDate,
          items,
          totalAmountPaise,
          amountPaidPaise,
          dueAmountPaise,
          paymentStatus,
          paymentMethod,
          notes: String(body.notes || '').trim(),
          status: 'Recorded',
          stockApplied: true,
        },
      ],
      session ? { session } : undefined
    );
    const created = docs[0];

    for (const item of items) {
      const update = {
        $inc: { stockQuantity: item.quantity },
        $set: { purchaseCostPaise: item.unitCostPaise },
      };
      const opts = session ? { session } : undefined;
      // eslint-disable-next-line no-await-in-loop
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, status: 'active' },
        update,
        { new: false, ...opts }
      );
      if (!updated) {
        throw new ApiError(400, 'Product not found while updating stock');
      }
    }

    return created;
  });

  res.status(201).json({ purchase });
});

export const updatePurchasePayment = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id);
  if (!purchase) throw new ApiError(404, 'Purchase not found');
  if (purchase.status === 'Cancelled') throw new ApiError(400, 'Cancelled purchases cannot be updated');

  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'amountPaidPaise')) {
    const amountPaidPaise = parsePaise(req.body.amountPaidPaise, 'Amount paid');
    const { dueAmountPaise, paymentStatus } = computePayment(purchase.totalAmountPaise, amountPaidPaise);
    purchase.amountPaidPaise = amountPaidPaise;
    purchase.dueAmountPaise = dueAmountPaise;
    purchase.paymentStatus = paymentStatus;
  }

  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'paymentMethod')) {
    if (!PAYMENT_METHODS.includes(req.body.paymentMethod)) {
      throw new ApiError(400, 'Invalid payment method');
    }
    purchase.paymentMethod = req.body.paymentMethod;
  }

  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'notes')) {
    purchase.notes = String(req.body.notes ?? '').trim();
  }

  await purchase.save();
  res.json({ purchase });
});

export const cancelPurchase = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id);
  if (!purchase) throw new ApiError(404, 'Purchase not found');
  if (purchase.status === 'Cancelled') return res.json({ purchase, message: 'Purchase already cancelled' });

  await withOptionalTransaction(async (session) => {
    // reverse stock only if it was applied
    if (purchase.stockApplied) {
      for (const item of purchase.items) {
        const opts = session ? { session } : undefined;
        // eslint-disable-next-line no-await-in-loop
        const product = await Product.findById(item.product, null, opts);
        if (!product) {
          throw new ApiError(400, `Product "${item.productName}" not found; cannot safely reverse stock`);
        }
        if (product.stockQuantity < item.quantity) {
          throw new ApiError(400, `Cannot cancel purchase: "${product.name}" stock would go negative. Adjust stock/orders first.`);
        }
        // eslint-disable-next-line no-await-in-loop
        await Product.findByIdAndUpdate(item.product, { $inc: { stockQuantity: -item.quantity } }, opts);
      }
    }
    purchase.status = 'Cancelled';
    purchase.stockApplied = false;
    await purchase.save(session ? { session } : undefined);
  });

  res.json({ purchase, message: 'Purchase cancelled and stock reversed' });
});

export const getPurchaseMeta = asyncHandler(async (req, res) => {
  res.json({
    paymentStatuses: PURCHASE_PAYMENT_STATUSES,
    paymentMethods: PAYMENT_METHODS,
    statuses: PURCHASE_STATUSES,
  });
});
