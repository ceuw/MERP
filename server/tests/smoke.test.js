import test from 'node:test';
import assert from 'node:assert/strict';

test('core modules import without throwing', async () => {
  const modules = [
    '../src/utils/calc.js',
    '../src/utils/ApiError.js',
    '../src/utils/asyncHandler.js',
    '../src/models/Product.js',
    '../src/models/Supplier.js',
    '../src/models/Purchase.js',
    '../src/models/Customer.js',
    '../src/models/Order.js',
    '../src/models/Expense.js',
  ];

  for (const mod of modules) {
    const imported = await import(mod);
    assert.ok(imported);
  }
});

test('money constants/types are present', async () => {
  const { PRODUCT_CATEGORIES } = await import('../src/models/Product.js');
  const { ORDER_STATUSES } = await import('../src/models/Order.js');
  assert.ok(PRODUCT_CATEGORIES.includes('T-Shirts'));
  assert.ok(ORDER_STATUSES.includes('Cancelled'));
});
