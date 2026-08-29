import test from 'node:test';
import assert from 'node:assert/strict';
import { authService } from '../../src/services/auth.service.js';

test('Auth Service: checkEmail and Registration validation', async (t) => {
  await t.test('checkEmail returns exists: true for existing user', async () => {
    const result = await authService.checkEmail('farmer@gmail.com');
    assert.equal(result.exists, true);
    assert.match(result.message, /already registered/i);
  });

  await t.test('checkEmail returns exists: false for non-existent email', async () => {
    const result = await authService.checkEmail(`unregistered_${Date.now()}@example.com`);
    assert.equal(result.exists, false);
    assert.equal(result.message, undefined);
  });

  await t.test('checkEmail handles empty or null input gracefully', async () => {
    const result = await authService.checkEmail('');
    assert.equal(result.exists, false);
  });
});

