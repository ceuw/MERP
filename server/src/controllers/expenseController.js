import { Expense, EXPENSE_CATEGORIES, EXPENSE_PAYMENT_METHODS } from '../models/Expense.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parsePaise(value, fieldName) {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative integer (paise)`);
  }
  return n;
}

export const listExpenses = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.category && EXPENSE_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
  if (req.query.search && String(req.query.search).trim()) {
    const q = String(req.query.search).trim();
    filter.$or = [{ title: { $regex: q, $options: 'i' } }, { description: { $regex: q, $options: 'i' } }];
  }

  const [items, total, agg] = await Promise.all([
    Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(filter),
    Expense.aggregate([{ $match: filter }, { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } }]),
  ]);

  res.json({
    items,
    totalAmountPaise: agg[0]?.totalPaise || 0,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json({ expense });
});

export const createExpense = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const title = String(body.title || '').trim();
  if (!title) throw new ApiError(400, 'Expense title is required');
  if (!EXPENSE_CATEGORIES.includes(body.category)) throw new ApiError(400, 'Invalid category');
  const amountPaise = parsePaise(body.amountPaise, 'Amount');
  const date = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date');
  const paymentMethod = EXPENSE_PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'cash';

  const expense = await Expense.create({
    title,
    category: body.category,
    amountPaise,
    date,
    paymentMethod,
    description: String(body.description || '').trim(),
    receiptUrl: String(body.receiptUrl || '').trim(),
  });
  res.status(201).json({ expense });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');
  const body = req.body || {};

  if (Object.prototype.hasOwnProperty.call(body, 'title')) {
    const title = String(body.title || '').trim();
    if (!title) throw new ApiError(400, 'Expense title is required');
    expense.title = title;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'category')) {
    if (!EXPENSE_CATEGORIES.includes(body.category)) throw new ApiError(400, 'Invalid category');
    expense.category = body.category;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'amountPaise')) expense.amountPaise = parsePaise(body.amountPaise, 'Amount');
  if (Object.prototype.hasOwnProperty.call(body, 'date')) {
    const date = new Date(body.date);
    if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date');
    expense.date = date;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'paymentMethod')) {
    if (!EXPENSE_PAYMENT_METHODS.includes(body.paymentMethod)) throw new ApiError(400, 'Invalid payment method');
    expense.paymentMethod = body.paymentMethod;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'description')) expense.description = String(body.description || '').trim();
  if (Object.prototype.hasOwnProperty.call(body, 'receiptUrl')) expense.receiptUrl = String(body.receiptUrl || '').trim();

  await expense.save();
  res.json({ expense });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');
  await expense.deleteOne();
  res.json({ message: 'Expense deleted' });
});

export const getExpenseMeta = asyncHandler(async (req, res) => {
  res.json({ categories: EXPENSE_CATEGORIES, paymentMethods: EXPENSE_PAYMENT_METHODS });
});
