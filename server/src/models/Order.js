import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
export const ORDER_PAYMENT_STATUSES = ['Unpaid', 'Partially Paid', 'Paid', 'Refunded'];
export const ORDER_PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'card', 'cod', 'other'];
export const SALES_CHANNELS = ['Instagram', 'Direct / Word of Mouth', 'Website', 'Physical Store', 'B2B'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true, trim: true },
    sku: { type: String, default: '', trim: true },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    unitPricePaise: {
      type: Number, required: true, min: 0,
      validate: { validator: Number.isInteger, message: 'Unit price must be in paise (integer)' },
    },
    unitCostPaise: {
      type: Number, required: true, min: 0,
      validate: { validator: Number.isInteger, message: 'Unit cost must be in paise (integer)' },
    },
    lineTotalPaise: {
      type: Number, required: true, min: 0,
      validate: { validator: Number.isInteger, message: 'Line total must be in paise (integer)' },
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerName: { type: String, trim: true, default: 'Walk-in / Guest' },
    customerPhone: { type: String, trim: true, default: '' },
    customerAddress: { type: String, trim: true, default: '' },
    channel: { type: String, enum: SALES_CHANNELS, default: 'Instagram' },
    orderDate: { type: Date, required: true, default: Date.now },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v) => Array.isArray(v) && v.length > 0, message: 'At least one item is required' },
    },
    subtotalPaise: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: 'Subtotal must be integer paise' } },
    discountPaise: { type: Number, required: true, default: 0, min: 0, validate: { validator: Number.isInteger, message: 'Discount must be integer paise' } },
    shippingPaise: { type: Number, required: true, default: 0, min: 0, validate: { validator: Number.isInteger, message: 'Shipping must be integer paise' } },
    totalPaise: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: 'Total must be integer paise' } },
    amountPaidPaise: { type: Number, required: true, default: 0, min: 0, validate: { validator: Number.isInteger, message: 'Amount paid must be integer paise' } },
    dueAmountPaise: { type: Number, required: true, default: 0, min: 0, validate: { validator: Number.isInteger, message: 'Due must be integer paise' } },
    paymentStatus: { type: String, enum: ORDER_PAYMENT_STATUSES, default: 'Unpaid' },
    paymentMethod: { type: String, enum: ORDER_PAYMENT_METHODS, default: 'upi' },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    stockDeducted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ orderDate: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

export const Order = mongoose.model('Order', orderSchema);
