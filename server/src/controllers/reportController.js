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

export const getReceivables = asyncHandler(async (req, res) => {
  const items = await Order.find({
    status: { $nin: ['Cancelled', 'Returned'] },
    dueAmountPaise: { $gt: 0 },
  })
    .sort({ orderDate: -1 })
    .select('orderNumber orderDate customerName customerPhone channel totalPaise amountPaidPaise dueAmountPaise paymentStatus status');

  const totals = items.reduce((acc, o) => {
    acc.totalDuePaise += o.dueAmountPaise;
    acc.totalSalesPaise += o.totalPaise;
    acc.totalPaidPaise += o.amountPaidPaise;
    return acc;
  }, { totalDuePaise: 0, totalSalesPaise: 0, totalPaidPaise: 0, count: items.length });
  totals.count = items.length;

  if (req.query.format === 'csv') {
    return sendCsv(res, 'receivables.csv', ['orderNumber', 'orderDate', 'customer', 'phone', 'channel', 'total', 'paid', 'due', 'paymentStatus', 'status'],
      items.map((o) => ({
        orderNumber: o.orderNumber,
        orderDate: new Date(o.orderDate).toISOString().slice(0, 10),
        customer: o.customerName,
        phone: o.customerPhone || '',
        channel: o.channel,
        total: paiseToRupees(o.totalPaise),
        paid: paiseToRupees(o.amountPaidPaise),
        due: paiseToRupees(o.dueAmountPaise),
        paymentStatus: o.paymentStatus,
        status: o.status,
      })));
  }
  res.json({ totals, items });
});

export const getPayables = asyncHandler(async (req, res) => {
  const items = await Purchase.find({
    status: { $ne: 'Cancelled' },
    dueAmountPaise: { $gt: 0 },
  })
    .sort({ purchaseDate: -1 })
    .select('purchaseNumber purchaseDate supplierName totalAmountPaise amountPaidPaise dueAmountPaise paymentStatus status paymentMethod');

  const totals = items.reduce((acc, p) => {
    acc.totalDuePaise += p.dueAmountPaise;
    acc.totalAmountPaise += p.totalAmountPaise;
    acc.totalPaidPaise += p.amountPaidPaise;
    return acc;
  }, { totalDuePaise: 0, totalAmountPaise: 0, totalPaidPaise: 0, count: items.length });
  totals.count = items.length;

  if (req.query.format === 'csv') {
    return sendCsv(res, 'payables.csv', ['purchaseNumber', 'purchaseDate', 'supplier', 'total', 'paid', 'due', 'paymentStatus', 'status', 'paymentMethod'],
      items.map((p) => ({
        purchaseNumber: p.purchaseNumber,
        purchaseDate: new Date(p.purchaseDate).toISOString().slice(0, 10),
        supplier: p.supplierName,
        total: paiseToRupees(p.totalAmountPaise),
        paid: paiseToRupees(p.amountPaidPaise),
        due: paiseToRupees(p.dueAmountPaise),
        paymentStatus: p.paymentStatus,
        status: p.status,
        paymentMethod: p.paymentMethod,
      })));
  }
  res.json({ totals, items });
});

export const getLedger = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);
  const typeFilter = String(req.query.type || '').trim(); // 'in' | 'out' | ''

  const [orders, purchases, expenses, capitalIns, capitalOuts] = await Promise.all([
    Order.find({ orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] }, amountPaidPaise: { $gt: 0 } })
      .select('orderNumber orderDate customerName amountPaidPaise paymentMethod').lean(),
    Purchase.find({ purchaseDate: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' }, amountPaidPaise: { $gt: 0 } })
      .select('purchaseNumber purchaseDate supplierName amountPaidPaise paymentMethod').lean(),
    Expense.find({ date: { $gte: from, $lte: to } })
      .select('title date category amountPaise paymentMethod').lean(),
    CapitalEntry.find({ date: { $gte: from, $lte: to }, type: 'capital_in' })
      .select('title date amountPaise note').lean(),
    CapitalEntry.find({ date: { $gte: from, $lte: to }, type: 'capital_out' })
      .select('title date amountPaise note').lean(),
  ]);

  let entries = [
    ...orders.map((o) => ({
      date: o.orderDate,
      kind: 'in',
      category: 'Order payment',
      reference: o.orderNumber,
      party: o.customerName || 'Customer',
      method: o.paymentMethod || '',
      amountPaise: o.amountPaidPaise,
      note: '',
    })),
    ...purchases.map((p) => ({
      date: p.purchaseDate,
      kind: 'out',
      category: 'Purchase payment',
      reference: p.purchaseNumber,
      party: p.supplierName || 'Supplier',
      method: p.paymentMethod || '',
      amountPaise: p.amountPaidPaise,
      note: '',
    })),
    ...expenses.map((e) => ({
      date: e.date,
      kind: 'out',
      category: `Expense: ${e.category}`,
      reference: e.title,
      party: '',
      method: e.paymentMethod || '',
      amountPaise: e.amountPaise,
      note: '',
    })),
    ...capitalIns.map((c) => ({
      date: c.date,
      kind: 'in',
      category: 'Capital in',
      reference: c.title,
      party: 'Owner',
      method: '',
      amountPaise: c.amountPaise,
      note: c.note || '',
    })),
    ...capitalOuts.map((c) => ({
      date: c.date,
      kind: 'out',
      category: 'Capital out',
      reference: c.title,
      party: 'Owner',
      method: '',
      amountPaise: c.amountPaise,
      note: c.note || '',
    })),
  ];

  if (typeFilter === 'in' || typeFilter === 'out') entries = entries.filter((e) => e.kind === typeFilter);
  entries.sort((a, b) => new Date(b.date) - new Date(a.date) || (a.kind === 'in' ? -1 : 1));

  const totals = entries.reduce((acc, e) => {
    if (e.kind === 'in') acc.cashInPaise += e.amountPaise;
    else acc.cashOutPaise += e.amountPaise;
    return acc;
  }, { cashInPaise: 0, cashOutPaise: 0 });
  totals.netPaise = totals.cashInPaise - totals.cashOutPaise;
  totals.count = entries.length;

  const limited = entries.slice(0, 500);

  if (req.query.format === 'csv') {
    return sendCsv(res, 'ledger.csv', ['date', 'type', 'category', 'reference', 'party', 'method', 'amount', 'note'],
      limited.map((e) => ({
        date: new Date(e.date).toISOString().slice(0, 10),
        type: e.kind === 'in' ? 'Cash in' : 'Cash out',
        category: e.category,
        reference: e.reference,
        party: e.party,
        method: e.method,
        amount: paiseToRupees(e.amountPaise),
        note: e.note,
      })));
  }

  res.json({ from, to, totals, items: limited });
});

export const getPaymentMethodBreakdown = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);

  const [orderRows, purchaseRows, expenseRows] = await Promise.all([
    Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] }, amountPaidPaise: { $gt: 0 } } },
      { $group: { _id: '$paymentMethod', totalPaise: { $sum: '$amountPaidPaise' }, count: { $sum: 1 } } },
      { $sort: { totalPaise: -1 } },
    ]),
    Purchase.aggregate([
      { $match: { purchaseDate: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' }, amountPaidPaise: { $gt: 0 } } },
      { $group: { _id: '$paymentMethod', totalPaise: { $sum: '$amountPaidPaise' }, count: { $sum: 1 } } },
      { $sort: { totalPaise: -1 } },
    ]),
    Expense.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: '$paymentMethod', totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
      { $sort: { totalPaise: -1 } },
    ]),
  ]);

  const mapRows = (rows) => rows.map((r) => ({ method: r._id || 'unknown', count: r.count, totalPaise: r.totalPaise }));
  const report = {
    from,
    to,
    orderPayments: mapRows(orderRows),
    purchasePayments: mapRows(purchaseRows),
    expenses: mapRows(expenseRows),
  };

  if (req.query.format === 'csv') {
    const rows = [];
    for (const r of report.orderPayments) rows.push({ group: 'Order payments (in)', method: r.method, count: r.count, amount: paiseToRupees(r.totalPaise) });
    for (const r of report.purchasePayments) rows.push({ group: 'Purchase payments (out)', method: r.method, count: r.count, amount: paiseToRupees(r.totalPaise) });
    for (const r of report.expenses) rows.push({ group: 'Expenses (out)', method: r.method, count: r.count, amount: paiseToRupees(r.totalPaise) });
    return sendCsv(res, 'payment-method-breakdown.csv', ['group', 'method', 'count', 'amount'], rows);
  }

  res.json({ report });
});

export const getAccountingSummary = asyncHandler(async (req, res) => {
  const { from, to } = parseDateRange(req.query);

  const [
    salesAgg,
    returnsAgg,
    expenseAgg,
    orderPaymentsAgg,
    purchasePaymentsAgg,
    capitalInAgg,
    capitalOutAgg,
    receivablesAgg,
    payablesAgg,
    productAgg,
    capitalAllAgg,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
      { $group: { _id: null, revenuePaise: { $sum: '$totalPaise' }, orders: { $sum: 1 }, discountPaise: { $sum: '$discountPaise' }, shippingPaise: { $sum: '$shippingPaise' },
        cogsPaise: { $sum: { $reduce: { input: '$items', initialValue: 0, in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] } } } } } },
    ]),
    Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: 'Returned' } },
      { $group: { _id: null, revenuePaise: { $sum: '$totalPaise' },
        cogsPaise: { $sum: { $reduce: { input: '$items', initialValue: 0, in: { $add: ['$$value', { $multiply: ['$$this.quantity', '$$this.unitCostPaise'] }] } } } } } },
    ]),
    Expense.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: { $nin: ['Cancelled'] } } },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' } } },
    ]),
    Purchase.aggregate([
      { $match: { purchaseDate: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaidPaise' } } },
    ]),
    CapitalEntry.aggregate([
      { $match: { date: { $gte: from, $lte: to }, type: 'capital_in' } },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),
    CapitalEntry.aggregate([
      { $match: { date: { $gte: from, $lte: to }, type: 'capital_out' } },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),
    Order.aggregate([
      { $match: { status: { $nin: ['Cancelled', 'Returned'] }, dueAmountPaise: { $gt: 0 } } },
      { $group: { _id: null, totalPaise: { $sum: '$dueAmountPaise' }, count: { $sum: 1 } } },
    ]),
    Purchase.aggregate([
      { $match: { status: { $ne: 'Cancelled' }, dueAmountPaise: { $gt: 0 } } },
      { $group: { _id: null, totalPaise: { $sum: '$dueAmountPaise' }, count: { $sum: 1 } } },
    ]),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, costValuePaise: { $sum: { $multiply: ['$stockQuantity', '$purchaseCostPaise'] } }, retailValuePaise: { $sum: { $multiply: ['$stockQuantity', '$sellingPricePaise'] } }, units: { $sum: '$stockQuantity' } } },
    ]),
    CapitalEntry.aggregate([
      { $group: { _id: '$type', totalPaise: { $sum: '$amountPaise' } } },
    ]),
  ]);

  const grossSales = salesAgg[0]?.revenuePaise || 0;
  const returnedSales = returnsAgg[0]?.revenuePaise || 0;
  const revenuePaise = grossSales - returnedSales;
  const cogsPaise = (salesAgg[0]?.cogsPaise || 0) - (returnsAgg[0]?.cogsPaise || 0);
  const grossProfitPaise = revenuePaise - cogsPaise;
  const expensesPaise = expenseAgg[0]?.totalPaise || 0;
  const netProfitPaise = grossProfitPaise - expensesPaise;

  const orderPaymentsPaise = orderPaymentsAgg[0]?.totalPaise || 0;
  const purchasePaymentsPaise = purchasePaymentsAgg[0]?.totalPaise || 0;
  const capitalInPaise = capitalInAgg[0]?.totalPaise || 0;
  const capitalOutPaise = capitalOutAgg[0]?.totalPaise || 0;
  const cashInPaise = orderPaymentsPaise + capitalInPaise;
  const cashOutPaise = purchasePaymentsPaise + expensesPaise + capitalOutPaise;
  const netCashFlowPaise = cashInPaise - cashOutPaise;

  const capitalAll = { inPaise: 0, outPaise: 0 };
  for (const row of capitalAllAgg) {
    if (row._id === 'capital_in') capitalAll.inPaise = row.totalPaise;
    if (row._id === 'capital_out') capitalAll.outPaise = row.totalPaise;
  }
  capitalAll.netPaise = capitalAll.inPaise - capitalAll.outPaise;

  const report = {
    from,
    to,
    profitAndLoss: {
      revenuePaise,
      grossSalesPaise: grossSales,
      returnsPaise: returnedSales,
      cogsPaise,
      grossProfitPaise,
      expensesPaise,
      netProfitPaise,
      orders: salesAgg[0]?.orders || 0,
      expenseEntries: expenseAgg[0]?.count || 0,
    },
    cashFlow: {
      orderPaymentsPaise,
      capitalInPaise,
      cashInPaise,
      purchasePaymentsPaise,
      expensePaymentsPaise: expensesPaise,
      capitalOutPaise,
      cashOutPaise,
      netCashFlowPaise,
    },
    balances: {
      receivablesPaise: receivablesAgg[0]?.totalPaise || 0,
      receivablesCount: receivablesAgg[0]?.count || 0,
      payablesPaise: payablesAgg[0]?.totalPaise || 0,
      payablesCount: payablesAgg[0]?.count || 0,
      inventoryCostValuePaise: productAgg[0]?.costValuePaise || 0,
      inventoryRetailValuePaise: productAgg[0]?.retailValuePaise || 0,
      inventoryUnits: productAgg[0]?.units || 0,
      ownerCapitalNetPaise: capitalAll.netPaise,
      ownerCapitalInPaise: capitalAll.inPaise,
      ownerCapitalOutPaise: capitalAll.outPaise,
    },
  };

  if (req.query.format === 'csv') {
    return sendCsv(res, 'accounting-summary.csv', ['section', 'metric', 'amount'], [
      { section: 'P&L', metric: 'Revenue', amount: paiseToRupees(revenuePaise) },
      { section: 'P&L', metric: 'COGS', amount: paiseToRupees(cogsPaise) },
      { section: 'P&L', metric: 'Gross profit', amount: paiseToRupees(grossProfitPaise) },
      { section: 'P&L', metric: 'Expenses', amount: paiseToRupees(expensesPaise) },
      { section: 'P&L', metric: 'Net profit', amount: paiseToRupees(netProfitPaise) },
      { section: 'Cash flow', metric: 'Cash in', amount: paiseToRupees(cashInPaise) },
      { section: 'Cash flow', metric: 'Cash out', amount: paiseToRupees(cashOutPaise) },
      { section: 'Cash flow', metric: 'Net cash flow', amount: paiseToRupees(netCashFlowPaise) },
      { section: 'Balances', metric: 'Receivables', amount: paiseToRupees(report.balances.receivablesPaise) },
      { section: 'Balances', metric: 'Payables', amount: paiseToRupees(report.balances.payablesPaise) },
      { section: 'Balances', metric: 'Inventory cost value', amount: paiseToRupees(report.balances.inventoryCostValuePaise) },
      { section: 'Balances', metric: 'Owner capital net', amount: paiseToRupees(report.balances.ownerCapitalNetPaise) },
    ]);
  }

  res.json({ report });
});
