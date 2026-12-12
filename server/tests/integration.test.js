import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const TEST_URI = process.env.MONGODB_URI_TEST;
const canRun = Boolean(TEST_URI);

async function startServer() {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = TEST_URI;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  process.env.PORT = '0';
  const { createApp } = await import('../src/app.js');
  const { connectDb } = await import('../src/config/db.js');
  await connectDb();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  return { server, base };
}

async function api(base, path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

test('DB-backed stock flows (skips without MONGODB_URI_TEST)', { skip: !canRun && 'Set MONGODB_URI_TEST to run' }, async (t) => {
  const { server, base } = await startServer();
  const { User } = await import('../src/models/User.js');
  const { Product } = await import('../src/models/Product.js');
  const { Supplier } = await import('../src/models/Supplier.js');
  const { Purchase } = await import('../src/models/Purchase.js');
  const { Order } = await import('../src/models/Order.js');

  async function reset() {
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Supplier.deleteMany({}),
      Purchase.deleteMany({}),
      Order.deleteMany({}),
    ]);
  }

  await reset();
  await User.create({ name: 'Test Owner', email: 'owner@test.com', password: 'Passw0rd!', role: 'owner' });
  const login = await api(base, '/auth/login', { method: 'POST', body: { email: 'owner@test.com', password: 'Passw0rd!' } });
  assert.equal(login.status, 200);
  const token = login.data.token;

  const productRes = await api(base, '/products', { method: 'POST', token, body: { name: 'Vintage Tee', category: 'T-Shirts', purchaseCostPaise: 10000, sellingPricePaise: 25000, stockQuantity: 2, lowStockThreshold: 1 } });
  assert.equal(productRes.status, 201);
  const product = productRes.data.product;

  await t.test('order deducts stock and blocks oversell', async () => {
    const orderRes = await api(base, '/orders', { method: 'POST', token, body: { channel: 'Instagram', status: 'Confirmed', items: [{ product: product._id, quantity: 1, unitPricePaise: 25000 }], amountPaidPaise: 25000 } });
    assert.equal(orderRes.status, 201);
    const after = await Product.findById(product._id);
    assert.equal(after.stockQuantity, 1);

    const oversell = await api(base, '/orders', { method: 'POST', token, body: { channel: 'Instagram', status: 'Confirmed', items: [{ product: product._id, quantity: 5, unitPricePaise: 25000 }] } });
    assert.equal(oversell.status, 400);
  });

  await t.test('cancel then return-safe behaviour restores stock once', async () => {
    const before = await Product.findById(product._id);
    const startQty = before.stockQuantity;
    const orderRes = await api(base, '/orders', { method: 'POST', token, body: { channel: 'Instagram', status: 'Confirmed', items: [{ product: product._id, quantity: 1, unitPricePaise: 25000 }] } });
    assert.equal(orderRes.status, 201);
    const orderId = orderRes.data.order._id;

    const cancel = await api(base, `/orders/${orderId}`, { method: 'PATCH', token, body: { status: 'Cancelled' } });
    assert.equal(cancel.status, 200);
    const restored = await Product.findById(product._id);
    assert.equal(restored.stockQuantity, startQty);

    // second cancel/update should not double-restore
    const cancelAgain = await api(base, `/orders/${orderId}`, { method: 'PATCH', token, body: { status: 'Cancelled' } });
    assert.equal(cancelAgain.status, 200);
    const afterAgain = await Product.findById(product._id);
    assert.equal(afterAgain.stockQuantity, startQty);
  });

  await t.test('purchase cancel reverses stock and blocks when sold', async () => {
    const supplierRes = await api(base, '/suppliers', { method: 'POST', token, body: { name: 'Test Supplier' } });
    assert.equal(supplierRes.status, 201);
    const supplier = supplierRes.data.supplier;

    // fresh product
    const pRes = await api(base, '/products', { method: 'POST', token, body: { name: 'Cargo Pants', category: 'Bottoms', purchaseCostPaise: 8000, sellingPricePaise: 15000, stockQuantity: 0 } });
    const p = pRes.data.product;

    const purchaseRes = await api(base, '/purchases', { method: 'POST', token, body: { supplier: supplier._id, paymentMethod: 'cash', amountPaidPaise: 16000, items: [{ product: p._id, quantity: 2, unitCostPaise: 8000 }] } });
    assert.equal(purchaseRes.status, 201);
    const purchase = purchaseRes.data.purchase;
    let afterPurchase = await Product.findById(p._id);
    assert.equal(afterPurchase.stockQuantity, 2);

    // sell one unit so cancel should fail (would go negative)
    const sale = await api(base, '/orders', { method: 'POST', token, body: { channel: 'Instagram', status: 'Confirmed', items: [{ product: p._id, quantity: 1, unitPricePaise: 15000 }] } });
    assert.equal(sale.status, 201);

    const cancelFail = await api(base, `/purchases/${purchase._id}/cancel`, { method: 'POST', token });
    assert.equal(cancelFail.status, 400);

    // cancel the sale, then cancel purchase should succeed
    await api(base, `/orders/${sale.data.order._id}`, { method: 'PATCH', token, body: { status: 'Cancelled' } });
    const cancelOk = await api(base, `/purchases/${purchase._id}/cancel`, { method: 'POST', token });
    assert.equal(cancelOk.status, 200);
    const afterCancel = await Product.findById(p._id);
    assert.equal(afterCancel.stockQuantity, 0);
  });

  await reset();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});
