import { BusinessSetting } from '../models/BusinessSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function getOrCreateSettings() {
  let settings = await BusinessSetting.findOne({ key: 'default' });
  if (!settings) {
    settings = await BusinessSetting.create({ key: 'default' });
  }
  return settings;
}

export const getBusinessSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  res.json({ settings });
});

export const updateBusinessSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  const body = req.body || {};

  if (Object.prototype.hasOwnProperty.call(body, 'businessName')) {
    const name = String(body.businessName || '').trim();
    if (!name) throw new ApiError(400, 'Business name is required');
    settings.businessName = name;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'location')) {
    settings.location = String(body.location || '').trim();
  }
  if (Object.prototype.hasOwnProperty.call(body, 'currency')) {
    settings.currency = String(body.currency || '').trim() || 'INR (₹)';
  }

  await settings.save();
  res.json({ settings });
});
