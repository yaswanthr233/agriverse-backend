import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ApiResponse } from '../../src/utils/ApiResponse.js';

describe('Standard ApiResponse Envelope', () => {
  test('success envelope contains success=true, message, data, and timestamp', () => {
    const data = { id: 10, name: 'Wheat' };
    const response = ApiResponse.success(data, 'Loaded');

    assert.equal(response.success, true);
    assert.equal(response.message, 'Loaded');
    assert.deepEqual(response.data, data);
    assert.ok(typeof response.timestamp === 'string');
    assert.equal(response.errorCode, undefined);
  });

  test('error envelope contains success=false, message, errorCode, errors, and timestamp', () => {
    const errors = [{ field: 'email', message: 'Invalid email' }];
    const response = ApiResponse.error('Validation failed', 'VALIDATION_ERROR', errors);

    assert.equal(response.success, false);
    assert.equal(response.message, 'Validation failed');
    assert.equal(response.errorCode, 'VALIDATION_ERROR');
    assert.deepEqual(response.errors, errors);
    assert.ok(typeof response.timestamp === 'string');
  });
});
