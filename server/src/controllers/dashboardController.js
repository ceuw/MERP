import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Purchase } from '../models/Purchase.js';
import { Expense } from '../models/Expense.js';
import { CapitalEntry } from '../models/CapitalEntry.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parseRange(query) {
  const hasFrom = Boolean(query.from);
  const hasTo = Boolean(query.to);
  if (!hasFrom && !hasTo) return { from: null, to: null };
  const now = new Date();
  const from = hasFrom ? new Date(query.from) : new Date(now.getFullYear(), 0, 1);
  const to = hasTo ? new Date(query.to) : now;
  from.setHours(0, 0, 0, 0);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const { from, to } = parseRange(req.query);
  const orderMatch = from && to ? { orderDate: { $gte: from, $lte: to } } : {};
  const purchaseMatch = from && to ? { purchaseDate: { $gte: from, $lte: to } } : {};
  const expenseMatch = from && to ? { date: { $gte: from, $lte: to } } : {};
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
    { $match: { ...orderMatch, status: { $nin: ['Cancelled'] } } },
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
    { $match: { ...orderMatch, status: 'Returned' } },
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
    { $match: { ...purchaseMatch, status: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: null,
        totalPurchasesPaise: { $sum: '$totalAmountPaise' },
        outstandingPayablesPaise: { $sum: '$dueAmountPaise' },
      },
    },
  ]);

  const [receivablesAgg] = await Order.aggregate([
    { $match: { ...orderMatch, status: { $nin: ['Cancelled', 'Returned'] } } },
    { $group: { _id: null, outstandingReceivablesPaise: { $sum: '$dueAmountPaise' } } },
  ]);

  const [expenseAgg] = await Expense.aggregate([
    { $match: expenseMatch },
    { $group: { _id: null, totalExpensesPaise: { $sum: '$amountPaise' } } },
  ]);

  const [orderPaymentsAgg] = await Order.aggregate([
    { $match: { ...orderMatch, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' } } },
  ]);
  const [purchasePaymentsAgg] = await Purchase.aggregate([
    { $match: { ...purchaseMatch, status: { $ne: 'Cancelled' } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' } } },
  ]);
  const capitalMatch = from && to ? { date: { $gte: from, $lte: to } } : {};
  const capitalAgg = await CapitalEntry.aggregate([
    { $match: capitalMatch },
    { $group: { _id: '$type', totalPaise: { $sum: '$amountPaise' } } },
  ]);

  const salesByDate = await Order.aggregate([
    { $match: { ...orderMatch, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate' } }, salesPaise: { $sum: '$totalPaise' } } },
    { $sort: { _id: 1 } },
  ]);

  const grossSales = salesAgg?.totalSalesPaise || 0;
  const returns = returnsAgg?.returnedSalesPaise || 0;
  const cogs = (salesAgg?.totalCogsPaise || 0) - (returnsAgg?.returnedCogsPaise || 0);
  const revenuePaise = grossSales - returns;
  const grossProfitPaise = revenuePaise - cogs;
  const totalExpensesPaise = expenseAgg?.totalExpensesPaise || 0;
  const netProfitPaise = grossProfitPaise - totalExpensesPaise;

  const capitalInPaise = capitalAgg.find((r) => r._id === 'capital_in')?.totalPaise || 0;
  const capitalOutPaise = capitalAgg.find((r) => r._id === 'capital_out')?.totalPaise || 0;
  const cashInPaise = (orderPaymentsAgg?.totalPaise || 0) + capitalInPaise;
  const cashOutPaise = (purchasePaymentsAgg?.totalPaise || 0) + totalExpensesPaise + capitalOutPaise;
  const netCashFlowPaise = cashInPaise - cashOutPaise;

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
      netCashFlowPaise,
      cashInPaise,
      cashOutPaise,
      outstandingReceivablesPaise: receivablesAgg?.outstandingReceivablesPaise || 0,
      outstandingPayablesPaise: purchaseAgg?.outstandingPayablesPaise || 0,
    },
    salesByDate: salesByDate.map((r) => ({ date: r._id, salesPaise: r.salesPaise })),
    range: { from, to },
    recentOrders,
    recentPurchases,
  });
});
