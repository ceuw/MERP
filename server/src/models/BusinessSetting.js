import mongoose from 'mongoose';

const businessSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    businessName: { type: String, required: true, trim: true, maxlength: 120, default: 'Dial-Up Closet' },
    location: { type: String, trim: true, maxlength: 200, default: 'Bongaigaon, Assam, India' },
    currency: { type: String, trim: true, maxlength: 20, default: 'INR (₹)' },
  },
  { timestamps: true }
);

export const BusinessSetting = mongoose.model('BusinessSetting', businessSettingSchema);
