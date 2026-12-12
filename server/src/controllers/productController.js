import { Product, PRODUCT_CATEGORIES, PRODUCT_STATUSES } from '../models/Product.js';
import { Purchase } from '../models/Purchase.js';
import { Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parsePositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n) || n < 0) return fallback;
  return n;
}

function parseMoneyToPaise(value, fieldName) {
  // Accept integer paise, or a decimal rupee string/number and convert safely.
  if (value === undefined || value === null || value === '') {
    throw new ApiError(400, `${fieldName} is required`);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) throw new ApiError(400, `${fieldName} is invalid`);
    // If it's an integer, treat as paise when explicitly flagged isn't possible; we expect paise from API.
    // To be safe, require integer.
    if (!Number.isInteger(value)) throw new ApiError(400, `${fieldName} must be in paise (integer)`);
    return value;
  }
  const str = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    throw new ApiError(400, `${fieldName} must be a valid amount`);
  }
  const [rupees, paisa = ''] = str.split('.');
  const paise = Number.parseInt(rupees, 10) * 100 + Number.parseInt((paisa + '00').slice(0, 2), 10);
  return paise;
}

function parsePaise(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw new ApiError(400, `${fieldName} is required`);
  }
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative integer (paise)`);
  }
  return n;
}

function parseOptionalPaise(value, fieldName) {
  if (value === undefined) return undefined;
  return parsePaise(value, fieldName);
}

function parseStock(value, fieldName, { required = false, defaultValue = undefined } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${fieldName} is required`);
    return defaultValue;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative whole number`);
  }
  return n;
}

function generateSku() {
  const time = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DU-${time}-${rand}`;
}

function normalizeProductPayload(body, { partial = false } = {}) {
  const payload = {};
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);

  if (!partial || has('name')) {
    const name = String(body.name ?? '').trim();
    if (!name) throw new ApiError(400, 'Product name is required');
    payload.name = name;
  }

  if (has('sku')) {
    const sku = String(body.sku ?? '').trim().toUpperCase();
    if (sku) payload.sku = sku;
  }

  if (!partial || has('category')) {
    const category = String(body.category ?? '').trim();
    if (!category) throw new ApiError(400, 'Category is required');
    if (!PRODUCT_CATEGORIES.includes(category)) throw new ApiError(400, 'Invalid category');
    payload.category = category;
  }

  if (!partial || has('purchaseCostPaise')) {
    payload.purchaseCostPaise = parsePaise(body.purchaseCostPaise, 'Purchase cost');
  } else if (has('purchaseCostRupees')) {
    // convenience for manual API use
    payload.purchaseCostPaise = parseMoneyToPaise(body.purchaseCostRupees, 'Purchase cost');
  }

  if (!partial || has('sellingPricePaise')) {
    payload.sellingPricePaise = parsePaise(body.sellingPricePaise, 'Selling price');
  } else if (has('sellingPriceRupees')) {
    payload.sellingPricePaise = parseMoneyToPaise(body.sellingPriceRupees, 'Selling price');
  }

  if (!partial || has('stockQuantity')) {
    payload.stockQuantity = parseStock(body.stockQuantity, 'Stock quantity', {
      required: !partial,
      defaultValue: 0,
    });
  }

  if (has('lowStockThreshold')) {
    payload.lowStockThreshold = parseStock(body.lowStockThreshold, 'Low stock threshold', {
      defaultValue: 1,
    });
  } else if (!partial) {
    payload.lowStockThreshold = 1;
  }

  if (has('description')) payload.description = String(body.description ?? '').trim();
  if (has('size')) payload.size = String(body.size ?? '').trim();
  if (has('color')) payload.color = String(body.color ?? '').trim();
  if (has('imageUrl')) payload.imageUrl = String(body.imageUrl ?? '').trim();
  if (has('notes')) payload.notes = String(body.notes ?? '').trim();

  if (has('status')) {
    const status = String(body.status).trim();
    if (!PRODUCT_STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
    payload.status = status;
  }

  return payload;
}

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parsePositiveInt(req.query.page, 1));
  const limit = Math.min(100, Math.max(1, parsePositiveInt(req.query.limit, 20)));
  const skip = (page - 1) * limit;

  const { search, category, status, stock } = req.query;
  const filter = {};

  if (status && PRODUCT_STATUSES.includes(String(status))) {
    filter.status = String(status);
  } else if (status !== 'all') {
    filter.status = 'active';
  }

  if (category && PRODUCT_CATEGORIES.includes(String(category))) {
    filter.category = String(category);
  }

  if (stock === 'low') {
    filter.$expr = { $lte: ['$stockQuantity', '$lowStockThreshold'] };
    filter.status = 'active';
  } else if (stock === 'out') {
    filter.stockQuantity = 0;
    filter.status = 'active';
  } else if (stock === 'in') {
    filter.stockQuantity = { $gt: 0 };
  }

  if (search && String(search).trim()) {
    const q = String(search).trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { sku: { $regex: q, $options: 'i' } },
      { category: { $regex: q, $options: 'i' } },
      { color: { $regex: q, $options: 'i' } },
      { size: { $regex: q, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = normalizeProductPayload(req.body || {}, { partial: false });

  if (!payload.sku) {
    // generate a unique-ish SKU; retry a few times in case of collision
    let sku;
    for (let i = 0; i < 5; i += 1) {
      sku = generateSku();
      // eslint-disable-next-line no-await-in-loop
      const exists = await Product.exists({ sku });
      if (!exists) break;
      sku = null;
    }
    if (!sku) throw new ApiError(500, 'Could not generate a unique SKU');
    payload.sku = sku;
  } else {
    const exists = await Product.exists({ sku: payload.sku });
    if (exists) throw new ApiError(409, 'SKU already exists');
  }

  const product = await Product.create(payload);
  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const payload = normalizeProductPayload(req.body || {}, { partial: true });

  if (payload.sku && payload.sku !== product.sku) {
    const exists = await Product.exists({ sku: payload.sku, _id: { $ne: product._id } });
    if (exists) throw new ApiError(409, 'SKU already exists');
  }

  Object.assign(product, payload);
  await product.save();

  res.json({ product });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  if (String(req.query.permanent) === 'true') {
    const [purchaseRef, orderRef] = await Promise.all([
      Purchase.exists({ 'items.product': product._id }),
      Order.exists({ 'items.product': product._id }),
    ]);
    if (purchaseRef || orderRef) {
      throw new ApiError(400, 'This product is used in purchases/orders and cannot be permanently deleted. Archive it instead.');
    }
    await product.deleteOne();
    return res.json({ message: 'Product deleted' });
  }

  product.status = 'archived';
  await product.save();

  res.json({ product, message: 'Product archived' });
});

export const getProductMeta = asyncHandler(async (req, res) => {
  res.json({
    categories: PRODUCT_CATEGORIES,
    statuses: PRODUCT_STATUSES,
  });
});

export const getInventorySummary = asyncHandler(async (req, res) => {
  const [agg] = await Product.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalUnits: { $sum: '$stockQuantity' },
        inventoryValuePaise: { $sum: { $multiply: ['$stockQuantity', '$purchaseCostPaise'] } },
        retailValuePaise: { $sum: { $multiply: ['$stockQuantity', '$sellingPricePaise'] } },
        lowStockCount: {
          $sum: {
            $cond: [{ $lte: ['$stockQuantity', '$lowStockThreshold'] }, 1, 0],
          },
        },
        outOfStockCount: {
          $sum: {
            $cond: [{ $eq: ['$stockQuantity', 0] }, 1, 0],
          },
        },
      },
    },
  ]);

  res.json({
    summary: {
      totalProducts: agg?.totalProducts || 0,
      totalUnits: agg?.totalUnits || 0,
      inventoryValuePaise: agg?.inventoryValuePaise || 0,
      retailValuePaise: agg?.retailValuePaise || 0,
      lowStockCount: agg?.lowStockCount || 0,
      outOfStockCount: agg?.outOfStockCount || 0,
    },
  });
});
