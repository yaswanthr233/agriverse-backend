import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { PRICING } from '../../src/utils/constants.js';

describe('Pricing Calculation Logic', () => {
  test('should charge shipping when subtotal is below ₹5000 threshold', () => {
    const subtotal = 3000;
    const shipping = subtotal >= PRICING.FREE_SHIPPING_THRESHOLD ? 0 : PRICING.SHIPPING_FEE;
    const tax = Math.round(subtotal * PRICING.TAX_RATE * 100) / 100;
    const total = subtotal + tax + shipping;

    assert.equal(shipping, 250);
    assert.equal(tax, 150); // 5% of 3000
    assert.equal(total, 3400);
  });

  test('should provide free shipping when subtotal is equal to or above ₹5000 threshold', () => {
    const subtotal = 5000;
    const shipping = subtotal >= PRICING.FREE_SHIPPING_THRESHOLD ? 0 : PRICING.SHIPPING_FEE;
    const tax = Math.round(subtotal * PRICING.TAX_RATE * 100) / 100;
    const total = subtotal + tax + shipping;

    assert.equal(shipping, 0);
    assert.equal(tax, 250); // 5% of 5000
    assert.equal(total, 5250);
  });

  test('should handle delivery partner earning calculation', () => {
    const orderTotal = 2500;
    const earning = Math.round(orderTotal * 0.1 * 100) / 100;
    assert.equal(earning, 250);
  });
});
