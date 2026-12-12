import mongoose from 'mongoose';

export const PURCHASE_PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'];
export const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'card', 'other'];
export const PURCHASE_STATUSES = ['Recorded', 'Cancelled'];

const purchaseItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: { type: String, required: true, trim: true },
    sku: { type: String, default: '', trim: true },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    unitCostPaise: {
      type: Number,
      required: true,
      min: [0, 'Unit cost cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Unit cost must be in paise (integer)' },
    },
    lineTotalPaise: {
      type: Number,
      required: true,
      min: [0, 'Line total cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Line total must be in paise (integer)' },
    },
  },
  { _id: false }
);

const purchaseSchema = new mongoose.Schema(
  {
    purchaseNumber: { type: String, required: true, unique: true, trim: true },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier is required'],
    },
    supplierName: { type: String, required: true, trim: true }, // snapshot
    purchaseDate: { type: Date, required: true, default: Date.now },
    items: {
      type: [purchaseItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one purchase item is required',
      },
    },
    totalAmountPaise: {
      type: Number,
      required: true,
      min: [0, 'Total cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Total must be in paise (integer)' },
    },
    amountPaidPaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Amount paid cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Amount paid must be in paise (integer)' },
    },
    dueAmountPaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Due amount cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Due amount must be in paise (integer)' },
    },
    paymentStatus: {
      type: String,
      enum: PURCHASE_PAYMENT_STATUSES,
      default: 'unpaid',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'cash',
    },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: PURCHASE_STATUSES, default: 'Recorded' },
    stockApplied: { type: Boolean, default: false }, // prevents double inventory updates
  },
  { timestamps: true }
);

purchaseSchema.index({ createdAt: -1 });
purchaseSchema.index({ supplier: 1, createdAt: -1 });
purchaseSchema.index({ paymentStatus: 1 });

export const Purchase = mongoose.model('Purchase', purchaseSchema);
