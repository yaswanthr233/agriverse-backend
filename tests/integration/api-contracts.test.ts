import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../../src/app';

describe('Public API Contract Tests (Matching React Frontend Expected Shapes)', () => {
  let server: http.Server;
  let baseUrl: string;

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as any;
        baseUrl = `http://localhost:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    const { prisma } = await import('../../src/config/database');
    await prisma.$disconnect();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  async function getJson(path: string) {
    const res = await fetch(`${baseUrl}${path}`);
    const data = await res.json();
    return { status: res.status, data };
  }

  test('GET /health returns standard health status', async () => {
    const { status, data } = await getJson('/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'UP');
    assert.ok(data.components);
  });

  test('GET /actuator/health returns Spring Actuator compatible UP status', async () => {
    const { status, data } = await getJson('/actuator/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'UP');
    assert.equal(data.components?.diskSpace?.status, 'UP');
  });

  test('GET /v3/api-docs returns OpenAPI specification', async () => {
    const { status, data } = await getJson('/v3/api-docs');
    assert.equal(status, 200);
    assert.ok(data.openapi.startsWith('3.'));
    assert.equal(data.info?.title, 'AgriVerse API');
  });

  test('GET /api/weather/locations returns ApiResponse format with 16 cities', async () => {
    const { status, data } = await getJson('/api/weather/locations');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.data));
    assert.equal(data.data.length, 16);
    assert.ok(data.data[0].city);
    assert.ok(data.data[0].state);
    assert.ok(data.data[0].label);
  });

  test('GET /api/weather returns live or fallback weather matching React state', async () => {
    const { status, data } = await getJson('/api/weather?city=Anand&state=Gujarat');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    const w = data.data;
    assert.equal(w.city, 'Anand');
    assert.equal(w.state, 'Gujarat');
    assert.ok(typeof w.tempCelsius === 'number');
    assert.ok(typeof w.humidity === 'number');
    assert.ok(typeof w.condition === 'string');
    assert.ok(typeof w.advisory === 'string');
  });

  test('GET /api/payments/config returns payment config shape expected by checkout', async () => {
    const { status, data } = await getJson('/api/payments/config');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(typeof data.data.razorpayEnabled, 'boolean');
  });

  test('POST /auth/login with missing fields returns 400 with validation errors', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid-email' }),
    });
    const body: any = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.ok(body.errors);
  });
});
