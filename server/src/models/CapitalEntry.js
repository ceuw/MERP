import mongoose from 'mongoose';

export const CAPITAL_TYPES = ['capital_in', 'capital_out'];

const capitalEntrySchema = new mongoose.Schema(
  {
    type: { type: String, enum: CAPITAL_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amountPaise: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than 0'],
      validate: { validator: Number.isInteger, message: 'Amount must be in paise (integer)' },
    },
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

capitalEntrySchema.index({ date: -1, createdAt: -1 });
capitalEntrySchema.index({ type: 1, date: -1 });

export const CapitalEntry = mongoose.model('CapitalEntry', capitalEntrySchema);
