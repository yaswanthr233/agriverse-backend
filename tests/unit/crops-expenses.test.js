import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';
import { generateAccessToken } from '../../src/services/jwt.service.js';

describe('Crops & Farm Expenses Endpoints and User Isolation', () => {
  let server;
  let baseUrl;
  let farmerA;
  let farmerB;
  let tokenA;
  let tokenB;

  before(async () => {
    // Create / find test users
    farmerA = await prisma.user.upsert({
      where: { email: 'farmer.crop.test.a@agriverse.com' },
      update: {},
      create: {
        email: 'farmer.crop.test.a@agriverse.com',
        phone: '9100000088',
        fullName: 'Farmer Crop Test A',
        password: 'hashed_password_placeholder',
        role: 'FARMER',
      },
    });

    farmerB = await prisma.user.upsert({
      where: { email: 'farmer.crop.test.b@agriverse.com' },
      update: {},
      create: {
        email: 'farmer.crop.test.b@agriverse.com',
        phone: '9100000089',
        fullName: 'Farmer Crop Test B',
        password: 'hashed_password_placeholder',
        role: 'FARMER',
      },
    });

    tokenA = generateAccessToken({
      sub: farmerA.id.toString(),
      email: farmerA.email,
      role: farmerA.role,
      fullName: farmerA.fullName,
    });

    tokenB = generateAccessToken({
      sub: farmerB.id.toString(),
      email: farmerB.email,
      role: farmerB.role,
      fullName: farmerB.fullName,
    });

    // Start server on ephemeral port
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
  });

  after(async () => {
    // Clean up created crops and expenses
    await prisma.crop.deleteMany({ where: { farmerId: { in: [farmerA.id, farmerB.id] } } });
    await prisma.expense.deleteMany({ where: { farmerId: { in: [farmerA.id, farmerB.id] } } });
    await new Promise((resolve) => server.close(resolve));
  });

  // -------------------------------------------------------------
  // CROPS TESTS
  // -------------------------------------------------------------
  describe('Crop Management Endpoints', () => {
    let createdCropAId;

    it('POST /api/crops creates a new crop for Farmer A', async () => {
      const res = await fetch(`${baseUrl}/api/crops`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          cropName: 'Organic Wheat',
          variety: 'HD-2967',
          fieldAreaAcres: 3.5,
          sowingDate: '2026-07-15',
          expectedHarvestDate: '2026-11-20',
          status: 'GROWING',
          expectedYieldKg: 4200,
          notes: 'First field test',
        }),
      });

      const body = await res.json();
      assert.equal(res.status, 201);
      assert.equal(body.success, true);
      assert.equal(body.data.cropName, 'Organic Wheat');
      assert.equal(body.data.variety, 'HD-2967');
      assert.equal(body.data.fieldAreaAcres, 3.5);
      assert.equal(body.data.sowingDate, '2026-07-15');
      assert.equal(body.data.expectedHarvestDate, '2026-11-20');
      assert.equal(body.data.status, 'GROWING');
      assert.equal(body.data.expectedYieldKg, 4200);

      createdCropAId = body.data.id;
    });

    it('GET /api/crops and GET /api/crops/my return Farmer A crops', async () => {
      // Test GET /api/crops/my
      const resMy = await fetch(`${baseUrl}/api/crops/my`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const bodyMy = await resMy.json();
      assert.equal(resMy.status, 200);
      assert.equal(bodyMy.success, true);
      assert.ok(Array.isArray(bodyMy.data));
      assert.ok(bodyMy.data.some((c) => c.id === createdCropAId));

      // Test GET /api/crops
      const resRoot = await fetch(`${baseUrl}/api/crops`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const bodyRoot = await resRoot.json();
      assert.equal(resRoot.status, 200);
      assert.equal(bodyRoot.success, true);
      assert.ok(bodyRoot.data.some((c) => c.id === createdCropAId));
    });

    it('PUT /api/crops/:id updates Farmer A crop', async () => {
      const res = await fetch(`${baseUrl}/api/crops/${createdCropAId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          status: 'READY_TO_HARVEST',
          notes: 'Crop is mature and ready',
        }),
      });

      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.data.status, 'READY_TO_HARVEST');
      assert.equal(body.data.notes, 'Crop is mature and ready');
    });

    it('User Isolation: Farmer B cannot see, update, or delete Farmer A crop', async () => {
      // Farmer B list does NOT contain Farmer A's crop
      const listRes = await fetch(`${baseUrl}/api/crops/my`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      const listBody = await listRes.json();
      assert.equal(listRes.status, 200);
      assert.ok(!listBody.data.some((c) => c.id === createdCropAId));

      // Farmer B cannot update Farmer A's crop (403)
      const updateRes = await fetch(`${baseUrl}/api/crops/${createdCropAId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ cropName: 'Hacked Crop' }),
      });
      assert.equal(updateRes.status, 403);

      // Farmer B cannot delete Farmer A's crop (403)
      const deleteRes = await fetch(`${baseUrl}/api/crops/${createdCropAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(deleteRes.status, 403);
    });

    it('DELETE /api/crops/:id removes Farmer A crop', async () => {
      const res = await fetch(`${baseUrl}/api/crops/${createdCropAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(res.status, 200);

      // Verify it is gone
      const checkRes = await fetch(`${baseUrl}/api/crops/my`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const checkBody = await checkRes.json();
      assert.ok(!checkBody.data.some((c) => c.id === createdCropAId));
    });
  });

  // -------------------------------------------------------------
  // EXPENSES TESTS
  // -------------------------------------------------------------
  describe('Farm Expenses Endpoints', () => {
    let createdExpenseAId;

    it('POST /api/expenses logs a new expense for Farmer A', async () => {
      const res = await fetch(`${baseUrl}/api/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          category: 'FERTILIZERS',
          amount: 3450.5,
          description: '2 bags of DAP and 1 bag of Potash',
          expenseDate: '2026-08-20',
        }),
      });

      const body = await res.json();
      assert.equal(res.status, 201);
      assert.equal(body.success, true);
      assert.equal(body.data.category, 'FERTILIZERS');
      assert.equal(body.data.categoryLabel, 'Fertilizers');
      assert.equal(body.data.amount, 3450.5);
      assert.equal(body.data.expenseDate, '2026-08-20');
      assert.equal(body.data.description, '2 bags of DAP and 1 bag of Potash');

      createdExpenseAId = body.data.id;
    });

    it('GET /api/expenses and GET /api/expenses/my return Farmer A expenses with filters', async () => {
      // Test GET /api/expenses/my with month & year filter
      const resFilter = await fetch(`${baseUrl}/api/expenses/my?month=8&year=2026`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const bodyFilter = await resFilter.json();
      assert.equal(resFilter.status, 200);
      assert.equal(bodyFilter.success, true);
      assert.ok(Array.isArray(bodyFilter.data));
      assert.ok(bodyFilter.data.some((e) => e.id === createdExpenseAId));

      // Test GET /api/expenses/my with non-matching month filter (e.g. Month 1 January)
      const resEmpty = await fetch(`${baseUrl}/api/expenses/my?month=1&year=2026`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const bodyEmpty = await resEmpty.json();
      assert.equal(resEmpty.status, 200);
      assert.ok(!bodyEmpty.data.some((e) => e.id === createdExpenseAId));

      // Test GET /api/expenses (all)
      const resRoot = await fetch(`${baseUrl}/api/expenses`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const bodyRoot = await resRoot.json();
      assert.equal(resRoot.status, 200);
      assert.ok(bodyRoot.data.some((e) => e.id === createdExpenseAId));
    });

    it('User Isolation: Farmer B cannot see or delete Farmer A expense', async () => {
      // Farmer B list does NOT contain Farmer A's expense
      const listRes = await fetch(`${baseUrl}/api/expenses/my`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      const listBody = await listRes.json();
      assert.equal(listRes.status, 200);
      assert.ok(!listBody.data.some((e) => e.id === createdExpenseAId));

      // Farmer B cannot delete Farmer A's expense (403)
      const deleteRes = await fetch(`${baseUrl}/api/expenses/${createdExpenseAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(deleteRes.status, 403);
    });

    it('DELETE /api/expenses/:id removes Farmer A expense', async () => {
      const res = await fetch(`${baseUrl}/api/expenses/${createdExpenseAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(res.status, 200);

      // Verify it is gone
      const checkRes = await fetch(`${baseUrl}/api/expenses/my`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const checkBody = await checkRes.json();
      assert.ok(!checkBody.data.some((e) => e.id === createdExpenseAId));
    });
  });

  // -------------------------------------------------------------
  // UNAUTHENTICATED ACCESS
  // -------------------------------------------------------------
  describe('Security & Unauthenticated Access', () => {
    it('GET /api/crops/my without token returns 401 Unauthorized', async () => {
      const res = await fetch(`${baseUrl}/api/crops/my`);
      assert.equal(res.status, 401);
    });

    it('GET /api/expenses/my without token returns 401 Unauthorized', async () => {
      const res = await fetch(`${baseUrl}/api/expenses/my`);
      assert.equal(res.status, 401);
    });
  });
});

