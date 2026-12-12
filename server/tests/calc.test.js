import test from 'node:test';
import assert from 'node:assert/strict';
import { calcLineTotal, calcPayment, calcOrderPayment } from '../src/utils/calc.js';

test('calcLineTotal multiplies quantity and unit paise', () => {
  assert.equal(calcLineTotal(2, 15000), 30000);
  assert.equal(calcLineTotal(1, 0), 0);
});

test('calcPayment returns unpaid/partial/paid correctly', () => {
  assert.deepEqual(calcPayment(10000, 0), { dueAmountPaise: 10000, paymentStatus: 'unpaid' });
  assert.deepEqual(calcPayment(10000, 4000), { dueAmountPaise: 6000, paymentStatus: 'partial' });
  assert.deepEqual(calcPayment(10000, 10000), { dueAmountPaise: 0, paymentStatus: 'paid' });
});

test('calcPayment throws when paid exceeds total', () => {
  assert.throws(() => calcPayment(1000, 2000), /cannot exceed/);
});

test('calcOrderPayment uses order status labels', () => {
  assert.deepEqual(calcOrderPayment(5000, 0), { dueAmountPaise: 5000, paymentStatus: 'Unpaid' });
  assert.deepEqual(calcOrderPayment(5000, 2500), { dueAmountPaise: 2500, paymentStatus: 'Partially Paid' });
  assert.deepEqual(calcOrderPayment(5000, 5000), { dueAmountPaise: 0, paymentStatus: 'Paid' });
});
