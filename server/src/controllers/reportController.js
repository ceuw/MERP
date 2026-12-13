import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Expense } from '../models/Expense.js';
import { Purchase } from '../models/Purchase.js';
import { CapitalEntry } from '../models/CapitalEntry.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parseDateRange(query) {
  const now = new Date();
  const from = query.from ? new Date(query.from) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = query.to ? new Date(query.to) : now;
  // include whole end day
  to.setHours(23, 59, 59, 999);
  from.setHours(0, 0, 0, 0);
  return { from, to };
}

function csvEscape(value) {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function sendCsv(res, filename, headers, rows) {
  const lines = [headers.join(','), ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(','))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(lines.join('\n'));
}

function paiseToRupees(paise) {
  return (Number(paise || 0) / 100).toFixed(2);
}

export const getProfitOverview = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const dateMatch = { orderDate: { $gte: from, $lte: to } };

  const [salesAgg] = await Order.aggregate([
    { $match: { ...dateMatch, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: null, revenuePaise: { $sum: '$totalPaise' }, orders: { $sum: 1 },
      cogsPaise: { $sum: { $reduce: { input: '$items', initialValue: 0, in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] } } } } } },
  ]);
  const [returnsAgg] = await Order.aggregate([
    { $match: { ...dateMatch, status: 'Returned' } },
    { $group: { _id: null, revenuePaise: { $sum: '$totalPaise' },
      cogsPaise: { $sum: { $reduce: { input: '$items', initialValue: 0, in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] } } } } } },
  ]);
  const [expenseAgg] = await Expense.aggregate([
    { $match: { date: { $gte: from, $lte: to } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
  ]);

  const revenuePaise = (salesAgg?.[0]?.revenuePaise || 0) - (returnsAgg?.[0]?.revenuePaise || 0);
  const cogsPaise = (salesAgg?.[0]?.cogsPaise || 0) - (returnsAgg?.[0]?.cogsPaise || 0);
  const grossProfitPaise = revenuePaise - cogsPaise;
  const expensesPaise = expenseAgg?.[0]?.totalPaise || 0;
  const netProfitPaise = grossProfitPaise - expensesPaise;

  const report = { from, to, revenuePaise, cogsPaise, grossProfitPaise, expensesPaise, netProfitPaise, orders: salesAgg?.[0]?.orders || 0 };
  if (req.query.format === 'csv') {
    return sendCsv(res, 'profit-overview.csv', ['from','to','revenue','cogs','grossProfit','expenses','netProfit','orders'], [{
      from: from.toISOString().slice(0,10), to: to.toISOString().slice(0,10),
      revenue: paiseToRupees(revenuePaise), cogs: paiseToRupees(cogsPaise), grossProfit: paiseToRupees(grossProfitPaise),
      expenses: paiseToRupees(expensesPaise), netProfit: paiseToRupees(netProfitPaise), orders: report.orders,
    }]);
  }
  res.json({ report });
});

export const getSalesByDate = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const rows = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate' } }, orders: { $sum: 1 }, salesPaise: { $sum: '$totalPaise' } } },
    { $sort: { _id: 1 } },
  ]);
  const items = rows.map((r) => ({ date: r._id, orders: r.orders, salesPaise: r.salesPaise }));
  if (req.query.format === 'csv') {
    return sendCsv(res, 'sales-by-date.csv', ['date','orders','sales'], items.map(i => ({ ...i, sales: paiseToRupees(i.salesPaise) })));
  }
  res.json({ from, to, items });
});

export const getSalesByChannel = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const rows = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: '$channel', orders: { $sum: 1 }, salesPaise: { $sum: '$totalPaise' } } },
    { $sort: { salesPaise: -1 } },
  ]);
  const items = rows.map((r) => ({ channel: r._id || 'Unknown', orders: r.orders, salesPaise: r.salesPaise }));
  if (req.query.format === 'csv') {
    return sendCsv(res, 'sales-by-channel.csv', ['channel','orders','sales'], items.map(i => ({ ...i, sales: paiseToRupees(i.salesPaise) })));
  }
  res.json({ from, to, items });
});

export const getBestSellers = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const rows = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled', 'Returned'] } } },
    { $unwind: '$items' },
    { $group: { _id: { product: '$items.product', name: '$items.productName', sku: '$items.sku' }, quantitySold: { $sum: '$items.quantity' }, revenuePaise: { $sum: '$items.lineTotalPaise' }, cogsPaise: { $sum: { $multiply: ['$items.quantity', '$items.unitCostPaise'] } } } },
    { $sort: { quantitySold: -1, revenuePaise: -1 } },
    { $limit: 20 },
  ]);
  const items = rows.map((r) => ({ name: r._id.name, sku: r._id.sku, quantitySold: r.quantitySold, revenuePaise: r.revenuePaise, grossProfitPaise: r.revenuePaise - r.cogsPaise }));
  if (req.query.format === 'csv') {
    return sendCsv(res, 'best-sellers.csv', ['name','sku','quantitySold','revenue','grossProfit'], items.map(i => ({ ...i, revenue: paiseToRupees(i.revenuePaise), grossProfit: paiseToRupees(i.grossProfitPaise) })));
  }
  res.json({ from, to, items });
});

export const getInventoryValuation = asyncHandler(async (req, res) => {
  const products = await Product.find({ status: 'active' }).sort({ name: 1 }).select('name sku category stockQuantity purchaseCostPaise sellingPricePaise');
  const items = products.map((p) => ({
    name: p.name, sku: p.sku, category: p.category, stockQuantity: p.stockQuantity,
    costValuePaise: p.stockQuantity * p.purchaseCostPaise,
    retailValuePaise: p.stockQuantity * p.sellingPricePaise,
  }));
  const totals = items.reduce((acc, i) => ({ costValuePaise: acc.costValuePaise + i.costValuePaise, retailValuePaise: acc.retailValuePaise + i.retailValuePaise, units: acc.units + i.stockQuantity }), { costValuePaise: 0, retailValuePaise: 0, units: 0 });
  if (req.query.format === 'csv') {
    return sendCsv(res, 'inventory-valuation.csv', ['name','sku','category','stockQuantity','costValue','retailValue'], items.map(i => ({ ...i, costValue: paiseToRupees(i.costValuePaise), retailValue: paiseToRupees(i.retailValuePaise) })));
  }
  res.json({ totals, items });
});

export const getExpensesByCategory = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const rows = await Expense.aggregate([
    { $match: { date: { $gte: from, $lte: to } } },
    { $group: { _id: '$category', totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
    { $sort: { totalPaise: -1 } },
  ]);
  const items = rows.map((r) => ({ category: r._id, count: r.count, totalPaise: r.totalPaise }));
  if (req.query.format === 'csv') {
    return sendCsv(res, 'expenses-by-category.csv', ['category','count','total'], items.map(i => ({ ...i, total: paiseToRupees(i.totalPaise) })));
  }
  res.json({ from, to, items });
});

export const getCashFlow = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);

  const [orderAgg] = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' }, count: { $sum: 1 } } },
  ]);
  const [purchaseAgg] = await Purchase.aggregate([
    { $match: { purchaseDate: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' }, count: { $sum: 1 } } },
  ]);
  const [expenseAgg] = await Expense.aggregate([
    { $match: { date: { $gte: from, $lte: to } } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
  ]);
  const [capitalInAgg] = await CapitalEntry.aggregate([
    { $match: { date: { $gte: from, $lte: to }, type: 'capital_in' } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
  ]);
  const [capitalOutAgg] = await CapitalEntry.aggregate([
    { $match: { date: { $gte: from, $lte: to }, type: 'capital_out' } },
    { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
  ]);

  const orderPaymentsPaise = orderAgg?.[0]?.totalPaise || 0;
  const capitalInPaise = capitalInAgg?.[0]?.totalPaise || 0;
  const cashInPaise = orderPaymentsPaise + capitalInPaise;
  const purchasePaymentsPaise = purchaseAgg?.[0]?.totalPaise || 0;
  const expensePaymentsPaise = expenseAgg?.[0]?.totalPaise || 0;
  const capitalOutPaise = capitalOutAgg?.[0]?.totalPaise || 0;
  const cashOutPaise = purchasePaymentsPaise + expensePaymentsPaise + capitalOutPaise;
  const netCashFlowPaise = cashInPaise - cashOutPaise;

  const [orderByDay, purchaseByDay, expenseByDay, capitalInByDay, capitalOutByDay] = await Promise.all([
    Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate' } }, inPaise: { $sum: '$amountPaidPaise' } } },
    ]),
    Purchase.aggregate([
      { $match: { purchaseDate: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$purchaseDate' } }, purchaseOutPaise: { $sum: '$amountPaidPaise' } } },
    ]),
    Expense.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, expenseOutPaise: { $sum: '$amountPaise' } } },
    ]),
    CapitalEntry.aggregate([
      { $match: { date: { $gte: from, $lte: to }, type: 'capital_in' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, capitalInPaise: { $sum: '$amountPaise' } } },
    ]),
    CapitalEntry.aggregate([
      { $match: { date: { $gte: from, $lte: to }, type: 'capital_out' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, capitalOutPaise: { $sum: '$amountPaise' } } },
    ]),
  ]);

  const byDate = new Map();
  const ensure = (d) => { if (!byDate.has(d)) byDate.set(d, { date: d }); return byDate.get(d); };
  for (const r of orderByDay) ensure(r._id).inPaise = r.inPaise;
  for (const r of purchaseByDay) ensure(r._id).purchaseOutPaise = r.purchaseOutPaise;
  for (const r of expenseByDay) ensure(r._id).expenseOutPaise = r.expenseOutPaise;
  for (const r of capitalInByDay) ensure(r._id).capitalInPaise = r.capitalInPaise;
  for (const r of capitalOutByDay) ensure(r._id).capitalOutPaise = r.capitalOutPaise;

  const items = Array.from(byDate.values())
    .map((r) => {
      const inPaise = (r.inPaise || 0) + (r.capitalInPaise || 0);
      const outPaise = (r.purchaseOutPaise || 0) + (r.expenseOutPaise || 0) + (r.capitalOutPaise || 0);
      return {
        date: r.date,
        orderInPaise: r.inPaise || 0,
        capitalInPaise: r.capitalInPaise || 0,
        inPaise,
        purchaseOutPaise: r.purchaseOutPaise || 0,
        expenseOutPaise: r.expenseOutPaise || 0,
        capitalOutPaise: r.capitalOutPaise || 0,
        outPaise,
        netPaise: inPaise - outPaise,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const report = {
    from, to,
    orderPaymentsPaise,
    capitalInPaise,
    cashInPaise,
    purchasePaymentsPaise,
    expensePaymentsPaise,
    capitalOutPaise,
    cashOutPaise,
    netCashFlowPaise,
    counts: {
      orders: orderAgg?.[0]?.count || 0,
      purchases: purchaseAgg?.[0]?.count || 0,
      expenses: expenseAgg?.[0]?.count || 0,
      capitalIn: capitalInAgg?.[0]?.count || 0,
      capitalOut: capitalOutAgg?.[0]?.count || 0,
    },
    items,
  };

  if (req.query.format === 'csv') {
    return sendCsv(res, 'cash-flow.csv', ['date', 'orderPayments', 'capitalIn', 'cashIn', 'purchasePayments', 'expensePayments', 'capitalOut', 'cashOut', 'netCashFlow'],
      items.map((i) => ({ date: i.date, orderPayments: paiseToRupees(i.orderInPaise), capitalIn: paiseToRupees(i.capitalInPaise), cashIn: paiseToRupees(i.inPaise), purchasePayments: paiseToRupees(i.purchaseOutPaise), expensePayments: paiseToRupees(i.expenseOutPaise), capitalOut: paiseToRupees(i.capitalOutPaise), cashOut: paiseToRupees(i.outPaise), netCashFlow: paiseToRupees(i.netPaise) })));
  }

  res.json({ report });
});
