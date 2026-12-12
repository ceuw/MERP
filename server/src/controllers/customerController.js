import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const { search, includeArchived } = req.query;
  const filter = {};
  if (!includeArchived || includeArchived === 'false') filter.isArchived = false;
  if (search && String(search).trim()) {
    const q = String(search).trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ];
  }
  const items = await Customer.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ items });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  const orders = await Order.find({ customer: customer._id }).sort({ orderDate: -1, createdAt: -1 }).limit(20);
  const statsAgg = await Order.aggregate([
    { $match: { customer: customer._id, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: null, totalOrders: { $sum: 1 }, totalSpentPaise: { $sum: '$totalPaise' } } },
  ]);
  const stats = statsAgg[0] || { totalOrders: 0, totalSpentPaise: 0 };
  res.json({ customer, orders, stats: { totalOrders: stats.totalOrders, totalSpentPaise: stats.totalSpentPaise } });
});

export const createCustomer = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw new ApiError(400, 'Customer name is required');
  const customer = await Customer.create({
    name,
    phone: String(req.body?.phone || '').trim(),
    email: String(req.body?.email || '').trim().toLowerCase(),
    address: String(req.body?.address || '').trim(),
    notes: String(req.body?.notes || '').trim(),
  });
  res.status(201).json({ customer });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Customer not found');
  const fields = ['name', 'phone', 'email', 'address', 'notes'];
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(req.body || {}, field)) {
      const val = String(req.body[field] ?? '').trim();
      if (field === 'name' && !val) throw new ApiError(400, 'Customer name is required');
      customer[field] = field === 'email' ? val.toLowerCase() : val;
    }
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'isArchived')) {
    customer.isArchived = Boolean(req.body.isArchived);
  }
  await customer.save();
  res.json({ customer });
});
