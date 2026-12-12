import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Purchase } from '../models/Purchase.js';
import { Expense } from '../models/Expense.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const [productAgg] = await Product.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        lowStockCount: { $sum: { $cond: [{ $lte: ['$stockQuantity', '$lowStockThreshold'] }, 1, 0] } },
        inventoryValuePaise: { $sum: { $multiply: ['$stockQuantity', '$purchaseCostPaise'] } },
      },
    },
  ]);

  const [salesAgg] = await Order.aggregate([
    { $match: { status: { $nin: ['Cancelled'] } } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalSalesPaise: { $sum: '$totalPaise' },
        totalDiscountPaise: { $sum: '$discountPaise' },
        totalShippingPaise: { $sum: '$shippingPaise' },
        totalCogsPaise: {
          $sum: {
            $reduce: {
              input: '$items',
              initialValue: 0,
              in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] },
            },
          },
        },
      },
    },
  ]);

  // Adjust for returned orders: subtract their totals/COGS (simple MVP treatment)
  const [returnsAgg] = await Order.aggregate([
    { $match: { status: 'Returned' } },
    {
      $group: {
        _id: null,
        returnedSalesPaise: { $sum: '$totalPaise' },
        returnedCogsPaise: {
          $sum: {
            $reduce: {
              input: '$items',
              initialValue: 0,
              in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] },
            },
          },
        },
      },
    },
  ]);

  const [purchaseAgg] = await Purchase.aggregate([
    { $match: { status: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: null,
        totalPurchasesPaise: { $sum: '$totalAmountPaise' },
        outstandingPayablesPaise: { $sum: '$dueAmountPaise' },
      },
    },
  ]);

  const [receivablesAgg] = await Order.aggregate([
    { $match: { status: { $nin: ['Cancelled', 'Returned'] } } },
    { $group: { _id: null, outstandingReceivablesPaise: { $sum: '$dueAmountPaise' } } },
  ]);

  const [expenseAgg] = await Expense.aggregate([
    { $group: { _id: null, totalExpensesPaise: { $sum: '$amountPaise' } } },
  ]);

  const grossSales = salesAgg?.totalSalesPaise || 0;
  const returns = returnsAgg?.returnedSalesPaise || 0;
  const cogs = (salesAgg?.totalCogsPaise || 0) - (returnsAgg?.returnedCogsPaise || 0);
  const revenuePaise = grossSales - returns;
  const grossProfitPaise = revenuePaise - cogs;
  const totalExpensesPaise = expenseAgg?.totalExpensesPaise || 0;
  const netProfitPaise = grossProfitPaise - totalExpensesPaise;

  const recentOrders = await Order.find().sort({ orderDate: -1, createdAt: -1 }).limit(5).select('orderNumber customerName totalPaise status paymentStatus orderDate channel');
  const recentPurchases = await Purchase.find().sort({ purchaseDate: -1, createdAt: -1 }).limit(5).select('purchaseNumber supplierName totalAmountPaise paymentStatus purchaseDate dueAmountPaise');

  res.json({
    summary: {
      totalSalesPaise: revenuePaise,
      totalOrders: salesAgg?.totalOrders || 0,
      totalProducts: productAgg?.totalProducts || 0,
      lowStockCount: productAgg?.lowStockCount || 0,
      inventoryValuePaise: productAgg?.inventoryValuePaise || 0,
      grossProfitPaise,
      cogsPaise: cogs,
      totalExpensesPaise,
      netProfitPaise,
      outstandingReceivablesPaise: receivablesAgg?.outstandingReceivablesPaise || 0,
      outstandingPayablesPaise: purchaseAgg?.outstandingPayablesPaise || 0,
    },
    recentOrders,
    recentPurchases,
  });
});
