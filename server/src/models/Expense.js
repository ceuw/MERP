import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = ['Shipping', 'Packaging', 'Marketing', 'Transportation', 'Rent', 'Utilities', 'Miscellaneous'];
export const EXPENSE_PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'card', 'other'];

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Expense title is required'], trim: true, maxlength: 160 },
    category: { type: String, required: true, enum: { values: EXPENSE_CATEGORIES, message: 'Invalid category' } },
    amountPaise: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Amount must be in paise (integer)' },
    },
    date: { type: Date, required: true, default: Date.now },
    paymentMethod: { type: String, enum: EXPENSE_PAYMENT_METHODS, default: 'cash' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    receiptUrl: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

expenseSchema.index({ date: -1, createdAt: -1 });
expenseSchema.index({ category: 1 });

export const Expense = mongoose.model('Expense', expenseSchema);
