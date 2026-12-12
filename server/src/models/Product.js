import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'Tops',
  'Shirts',
  'T-Shirts',
  'Bottoms',
  'Jeans',
  'Jackets',
  'Outerwear',
  'Accessories',
  'Others',
];

export const PRODUCT_STATUSES = ['active', 'archived'];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 160,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 40,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: PRODUCT_CATEGORIES,
        message: 'Invalid category',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    size: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    color: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    // Monetary values stored as integer paise (INR)
    purchaseCostPaise: {
      type: Number,
      required: [true, 'Purchase cost is required'],
      min: [0, 'Purchase cost cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Purchase cost must be an integer (paise)',
      },
    },
    sellingPricePaise: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Selling price must be an integer (paise)',
      },
    },
    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Stock quantity must be a whole number',
      },
    },
    lowStockThreshold: {
      type: Number,
      default: 1,
      min: [0, 'Low stock threshold cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Low stock threshold must be a whole number',
      },
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: 'active',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', sku: 'text', category: 'text', color: 'text', size: 'text' });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ category: 1 });

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.status === 'active' && this.stockQuantity <= this.lowStockThreshold;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export const Product = mongoose.model('Product', productSchema);
