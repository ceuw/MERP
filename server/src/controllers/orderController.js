import mongoose from 'mongoose';
import { Order, ORDER_STATUSES, ORDER_PAYMENT_STATUSES, ORDER_PAYMENT_METHODS, SALES_CHANNELS } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Customer } from '../models/Customer.js';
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

function computePayment(totalPaise, amountPaidPaise) {
  if (amountPaidPaise > totalPaise) throw new ApiError(400, 'Amount paid cannot exceed total');
  const dueAmountPaise = totalPaise - amountPaidPaise;
  let paymentStatus = 'Unpaid';
  if (amountPaidPaise === 0) paymentStatus = 'Unpaid';
  else if (dueAmountPaise === 0) paymentStatus = 'Paid';
  else paymentStatus = 'Partially Paid';
  return { dueAmountPaise, paymentStatus };
}

function generateOrderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${ymd}-${rand}`;
}

async function withOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('Transaction numbers are only allowed') || msg.includes('replica set') || msg.includes('mongos')) {
      return work(null);
    }
    throw err;
  } finally {
    session.endSession();
  }
}

function isStockDeductedStatus(status) {
  return !['Cancelled', 'Returned'].includes(status);
}

export const listOrders = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.paymentStatus && ORDER_PAYMENT_STATUSES.includes(req.query.paymentStatus)) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.channel && SALES_CHANNELS.includes(req.query.channel)) filter.channel = req.query.channel;
  if (req.query.search && String(req.query.search).trim()) {
    const q = String(req.query.search).trim();
    filter.$or = [
      { orderNumber: { $regex: q, $options: 'i' } },
      { customerName: { $regex: q, $options: 'i' } },
      { customerPhone: { $regex: q, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ orderDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer', 'name phone email');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ order });
});

export const createOrder = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) throw new ApiError(400, 'At least one order item is required');

  const status = ORDER_STATUSES.includes(body.status) ? body.status : 'Pending';
  const channel = SALES_CHANNELS.includes(body.channel) ? body.channel : 'Instagram';
  const paymentMethod = ORDER_PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'upi';

  // Customer (optional)
  let customer = null;
  const customerId = String(body.customer || '').trim();
  if (customerId) {
    customer = await Customer.findById(customerId);
    if (!customer) throw new ApiError(400, 'Customer not found');
  }
  const customerName = String(body.customerName || customer?.name || 'Walk-in / Guest').trim() || 'Walk-in / Guest';
  const customerPhone = String(body.customerPhone || customer?.phone || '').trim();
  const customerAddress = String(body.customerAddress || customer?.address || '').trim();

  const normalizedItems = rawItems.map((item) => ({
    product: String(item.product || '').trim(),
    quantity: parseQty(item.quantity),
    unitPricePaise: parsePaise(item.unitPricePaise, 'Unit price'),
  }));

  const productIds = normalizedItems.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  for (const item of normalizedItems) {
    const product = productMap.get(item.product);
    if (!product) throw new ApiError(400, 'One or more products were not found');
    if (product.status !== 'active') throw new ApiError(400, `Product "${product.name}" is not active`);
    if (product.stockQuantity < item.quantity) {
      throw new ApiError(400, `Not enough stock for "${product.name}" (available: ${product.stockQuantity})`);
    }
  }

  const items = normalizedItems.map((item) => {
    const product = productMap.get(item.product);
    return {
      product: product._id,
      productName: product.name,
      sku: product.sku,
      quantity: item.quantity,
      unitPricePaise: item.unitPricePaise,
      unitCostPaise: product.purchaseCostPaise, // cost snapshot at sale time
      lineTotalPaise: item.quantity * item.unitPricePaise,
    };
  });

  const subtotalPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  const discountPaise = parsePaise(body.discountPaise ?? 0, 'Discount', { required: false }) ?? 0;
  const shippingPaise = parsePaise(body.shippingPaise ?? 0, 'Shipping', { required: false }) ?? 0;
  if (discountPaise > subtotalPaise) throw new ApiError(400, 'Discount cannot exceed subtotal');
  const totalPaise = subtotalPaise - discountPaise + shippingPaise;
  const amountPaidPaise = parsePaise(body.amountPaidPaise ?? 0, 'Amount paid', { required: false }) ?? 0;
  const { dueAmountPaise, paymentStatus: computedPaymentStatus } = computePayment(totalPaise, amountPaidPaise);
  // Respect explicit Refunded only when fully paid/handled; otherwise use computed.
  const paymentStatus = body.paymentStatus === 'Refunded' && amountPaidPaise === 0 ? 'Refunded' : computedPaymentStatus;

  const orderDate = body.orderDate ? new Date(body.orderDate) : new Date();
  if (Number.isNaN(orderDate.getTime())) throw new ApiError(400, 'Invalid order date');

  let orderNumber;
  for (let i = 0; i < 5; i += 1) {
    orderNumber = generateOrderNumber();
    // eslint-disable-next-line no-await-in-loop
    const exists = await Order.exists({ orderNumber });
    if (!exists) break;
    orderNumber = null;
  }
  if (!orderNumber) throw new ApiError(500, 'Could not generate order number');

  const shouldDeduct = isStockDeductedStatus(status);

  const order = await withOptionalTransaction(async (session) => {
    // Deduct stock first (with guard) to prevent overselling
    if (shouldDeduct) {
      for (const item of items) {
        const opts = session ? { session } : undefined;
        // eslint-disable-next-line no-await-in-loop
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, status: 'active', stockQuantity: { $gte: item.quantity } },
          { $inc: { stockQuantity: -item.quantity } },
          { new: false, ...opts }
        );
        if (!updated) {
          throw new ApiError(400, `Not enough stock for "${item.productName}"`);
        }
      }
    }

    const docs = await Order.create([
      {
        orderNumber,
        customer: customer?._id || null,
        customerName,
        customerPhone,
        customerAddress,
        channel,
        orderDate,
        items,
        subtotalPaise,
        discountPaise,
        shippingPaise,
        totalPaise,
        amountPaidPaise,
        dueAmountPaise,
        paymentStatus,
        paymentMethod,
        status,
        notes: String(body.notes || '').trim(),
        stockDeducted: shouldDeduct,
      },
    ], session ? { session } : undefined);

    return docs[0];
  });

  res.status(201).json({ order });
});

export const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const body = req.body || {};
  let savedInTransaction = false;

  // Payment updates (apply to in-memory order first)
  if (Object.prototype.hasOwnProperty.call(body, 'amountPaidPaise')) {
    const amountPaidPaise = parsePaise(body.amountPaidPaise, 'Amount paid');
    const { dueAmountPaise, paymentStatus } = computePayment(order.totalPaise, amountPaidPaise);
    if (body.paymentStatus === 'Refunded') {
      order.amountPaidPaise = amountPaidPaise;
      order.dueAmountPaise = dueAmountPaise;
      order.paymentStatus = 'Refunded';
    } else {
      order.amountPaidPaise = amountPaidPaise;
      order.dueAmountPaise = dueAmountPaise;
      order.paymentStatus = paymentStatus;
    }
  } else if (Object.prototype.hasOwnProperty.call(body, 'paymentStatus')) {
    if (!ORDER_PAYMENT_STATUSES.includes(body.paymentStatus)) throw new ApiError(400, 'Invalid payment status');
    if (body.paymentStatus === 'Refunded') {
      order.paymentStatus = 'Refunded';
    } else {
      const { dueAmountPaise, paymentStatus } = computePayment(order.totalPaise, order.amountPaidPaise);
      order.dueAmountPaise = dueAmountPaise;
      order.paymentStatus = paymentStatus;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'paymentMethod')) {
    if (!ORDER_PAYMENT_METHODS.includes(body.paymentMethod)) throw new ApiError(400, 'Invalid payment method');
    order.paymentMethod = body.paymentMethod;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'notes')) order.notes = String(body.notes ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(body, 'customerName')) order.customerName = String(body.customerName ?? '').trim() || order.customerName;
  if (Object.prototype.hasOwnProperty.call(body, 'customerPhone')) order.customerPhone = String(body.customerPhone ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(body, 'customerAddress')) order.customerAddress = String(body.customerAddress ?? '').trim();

  // Handle status transition (stock side effects)
  if (Object.prototype.hasOwnProperty.call(body, 'status')) {
    const nextStatus = body.status;
    if (!ORDER_STATUSES.includes(nextStatus)) throw new ApiError(400, 'Invalid order status');
    const prevStatus = order.status;

    if (prevStatus !== nextStatus) {
      const prevDeducted = isStockDeductedStatus(prevStatus);
      const nextDeducted = isStockDeductedStatus(nextStatus);

      // Disallow reopening cancelled/returned orders in MVP (avoids ambiguous stock/financial state)
      if (!prevDeducted && nextDeducted) {
        throw new ApiError(400, 'Cancelled/Returned orders cannot be reopened. Create a new order instead.');
      }

      if (prevDeducted && !nextDeducted && order.stockDeducted) {
        // restore stock once
        await withOptionalTransaction(async (session) => {
          for (const item of order.items) {
            const opts = session ? { session } : undefined;
            // eslint-disable-next-line no-await-in-loop
            await Product.findByIdAndUpdate(item.product, { $inc: { stockQuantity: item.quantity } }, opts);
          }
          order.stockDeducted = false;
          order.status = nextStatus;
          await order.save(session ? { session } : undefined);
        });
        savedInTransaction = true;
      } else {
        order.status = nextStatus;
      }
    }
  }

  if (!savedInTransaction) await order.save();
  res.json({ order });
});

export const getOrderMeta = asyncHandler(async (req, res) => {
  res.json({
    statuses: ORDER_STATUSES,
    paymentStatuses: ORDER_PAYMENT_STATUSES,
    paymentMethods: ORDER_PAYMENT_METHODS,
    channels: SALES_CHANNELS,
  });
});
