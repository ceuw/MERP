import { CapitalEntry, CAPITAL_TYPES } from '../models/CapitalEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parsePaise(value, fieldName) {
  if (value === undefined || value === null || value === '') throw new ApiError(400, `${fieldName} is required`);
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) throw new ApiError(400, `${fieldName} must be a positive integer (paise)`);
  return n;
}

export const getCapitalMeta = asyncHandler(async (req, res) => {
  res.json({ types: CAPITAL_TYPES });
});

export const listCapitalEntries = asyncHandler(async (req, res) => {
  const { type, from, to } = req.query;
  const filter = {};
  if (type && CAPITAL_TYPES.includes(type)) filter.type = type;
  if (from || to) {
    filter.date = {};
    if (from) { const d = new Date(from); d.setHours(0,0,0,0); filter.date.$gte = d; }
    if (to) { const d = new Date(to); d.setHours(23,59,59,999); filter.date.$lte = d; }
  }
  const items = await CapitalEntry.find(filter).sort({ date: -1, createdAt: -1 }).limit(200);
  const totals = items.reduce((acc, i) => {
    if (i.type === 'capital_in') acc.capitalInPaise += i.amountPaise;
    if (i.type === 'capital_out') acc.capitalOutPaise += i.amountPaise;
    return acc;
  }, { capitalInPaise: 0, capitalOutPaise: 0 });
  totals.netPaise = totals.capitalInPaise - totals.capitalOutPaise;
  res.json({ items, totals });
});

export const createCapitalEntry = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const type = String(body.type || '').trim();
  if (!CAPITAL_TYPES.includes(type)) throw new ApiError(400, 'Invalid capital entry type');
  const title = String(body.title || '').trim();
  if (!title) throw new ApiError(400, 'Title is required');
  const amountPaise = parsePaise(body.amountPaise, 'Amount');
  const date = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date');
  const note = String(body.note || '').trim();

  const entry = await CapitalEntry.create({ type, title, amountPaise, date, note });
  res.status(201).json({ entry });
});

export const deleteCapitalEntry = asyncHandler(async (req, res) => {
  const entry = await CapitalEntry.findById(req.params.id);
  if (!entry) throw new ApiError(404, 'Capital entry not found');
  await entry.deleteOne();
  res.json({ message: 'Capital entry deleted' });
});
