import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';
import { generateAccessToken } from '../../src/services/jwt.service.js';
import { OrderStatus } from '../../src/utils/constants.js';

describe('Delivery Partner Order Workflow & API Contract Suite', () => {
  let server;
  let baseUrl;
  let buyer;
  let seller;
  let deliveryPartnerA;
  let deliveryPartnerB;
  let buyerToken;
  let sellerToken;
  let deliveryTokenA;
  let deliveryTokenB;
  let product;
  let testOrderId;

  before(async () => {
    const suffix = Date.now().toString().slice(-6);
    buyer = await prisma.user.findFirst({ where: { role: 'FARMER' } });
    if (!buyer) {
      buyer = await prisma.user.create({
        data: {
          email: `buyer.flow.${suffix}@agriverse.com`,
          phone: `93100${suffix}`,
          fullName: 'Buyer Flow User',
          password: 'hashed_password_placeholder',
          role: 'FARMER',
        },
      });
    }

    seller = await prisma.user.findFirst({ where: { role: 'SELLER' } });
    if (!seller) {
      seller = await prisma.user.create({
        data: {
          email: `seller.flow.${suffix}@agriverse.com`,
          phone: `93200${suffix}`,
          fullName: 'Seller Flow User',
          password: 'hashed_password_placeholder',
          role: 'SELLER',
        },
      });
    }

    deliveryPartnerA = await prisma.user.findFirst({ where: { role: 'DELIVERY_PARTNER' } });
    if (!deliveryPartnerA) {
      deliveryPartnerA = await prisma.user.create({
        data: {
          email: `delivery.flow.a.${suffix}@agriverse.com`,
          phone: `93300${suffix}`,
          fullName: 'Delivery Partner Alpha',
          password: 'hashed_password_placeholder',
          role: 'DELIVERY_PARTNER',
        },
      });
    }

    deliveryPartnerB = await prisma.user.create({
      data: {
        email: `delivery.flow.b.${suffix}@agriverse.com`,
        phone: `93400${suffix}`,
        fullName: 'Delivery Partner Beta',
        password: 'hashed_password_placeholder',
        role: 'DELIVERY_PARTNER',
      },
    });

    buyerToken = generateAccessToken({
      userId: buyer.id,
      email: buyer.email,
      role: buyer.role,
      fullName: buyer.fullName,
    });

    sellerToken = generateAccessToken({
      userId: seller.id,
      email: seller.email,
      role: seller.role,
      fullName: seller.fullName,
    });

    deliveryTokenA = generateAccessToken({
      userId: deliveryPartnerA.id,
      email: deliveryPartnerA.email,
      role: deliveryPartnerA.role,
      fullName: deliveryPartnerA.fullName,
    });

    deliveryTokenB = generateAccessToken({
      userId: deliveryPartnerB.id,
      email: deliveryPartnerB.email,
      role: deliveryPartnerB.role,
      fullName: deliveryPartnerB.fullName,
    });

    // 2. Create test product for seller
    product = await prisma.product.create({
      data: {
        sellerId: seller.id,
        name: 'Workflow Test Bio-Fertilizer',
        price: 1500.0,
        category: 'FERTILIZERS',
        stock: 100,
        unit: 'BAG',
        isActive: true,
      },
    });

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
  });

  after(async () => {
    if (testOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: BigInt(testOrderId) } });
      await prisma.order.deleteMany({ where: { id: BigInt(testOrderId) } });
    }
    if (product?.id) {
      await prisma.product.deleteMany({ where: { id: product.id } });
    }
    await new Promise((resolve) => server.close(resolve));
  });

  describe('End-to-End Order Fulfillment Lifecycle', () => {
    it('Step 1: Buyer creates a new order (status PENDING)', async () => {
      const res = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${buyerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [{ productId: Number(product.id), quantity: 2 }],
          deliveryAddress: 'Green Valley Farms, Mandya, Karnataka - 571401',
          paymentMethod: 'COD',
        }),
      });

      const json = await res.json();
      assert.equal(res.status, 201);
      assert.equal(json.success, true);
      assert.equal(json.data.status, OrderStatus.PENDING);
      assert.ok(json.data.id);
      testOrderId = json.data.id;
    });

    it('Step 2: Seller transitions order: PENDING → CONFIRMED → PACKED → SHIPPED', async () => {
      // Confirm
      const confirmRes = await fetch(`${baseUrl}/api/orders/${testOrderId}/status`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: OrderStatus.CONFIRMED }),
      });
      const confirmJson = await confirmRes.json();
      assert.equal(confirmRes.status, 200);
      assert.equal(confirmJson.data.status, OrderStatus.CONFIRMED);

      // Pack
      const packRes = await fetch(`${baseUrl}/api/orders/${testOrderId}/status`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: OrderStatus.PACKED }),
      });
      const packJson = await packRes.json();
      assert.equal(packRes.status, 200);
      assert.equal(packJson.data.status, OrderStatus.PACKED);

      // Ship
      const shipRes = await fetch(`${baseUrl}/api/orders/${testOrderId}/status`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: OrderStatus.SHIPPED }),
      });
      const shipJson = await shipRes.json();
      assert.equal(shipRes.status, 200);
      assert.equal(shipJson.data.status, OrderStatus.SHIPPED);
    });

    it('Step 3: Delivery Partner fetches available orders via GET /api/delivery/orders/available', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/available`, {
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.ok(Array.isArray(json.data));

      const found = json.data.find((o) => o.id === testOrderId);
      assert.ok(found, `Order #${testOrderId} should be listed in available orders`);
      assert.equal(found.status, OrderStatus.SHIPPED);
      assert.equal(found.buyerName, buyer.fullName);
      assert.ok(found.deliveryAddress.includes('Mandya'));
    });

    it('Step 4: Delivery Partner claims order via POST /api/delivery/orders/:id/claim', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/${testOrderId}/claim`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.status, OrderStatus.OUT_FOR_DELIVERY);
    });

    it('Step 5: Race condition guard: Second delivery partner cannot claim already-claimed order', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/${testOrderId}/claim`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${deliveryTokenB}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 400);
      assert.equal(json.success, false);
      assert.equal(json.errorCode, 'INVALID_STATUS');
    });

    it('Step 6: Order no longer appears in Available Orders queue', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/available`, {
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      const found = json.data.find((o) => o.id === testOrderId);
      assert.equal(found, undefined, 'Claimed order must not appear in available orders');
    });

    it('Step 7: Order appears in active deliveries pipeline via GET /api/orders/delivery', async () => {
      const res = await fetch(`${baseUrl}/api/orders/delivery`, {
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);

      const found = json.data.find((o) => o.id === testOrderId);
      assert.ok(found);
      assert.equal(found.status, OrderStatus.OUT_FOR_DELIVERY);
    });

    it('Step 8: Delivery Partner completes delivery via POST /api/delivery/orders/:id/deliver', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/${testOrderId}/deliver`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.status, OrderStatus.DELIVERED);
    });

    it('Step 9: Delivery earnings endpoint returns computed metrics and ledger entry', async () => {
      const res = await fetch(`${baseUrl}/api/orders/delivery/earnings`, {
        headers: {
          Authorization: `Bearer ${deliveryTokenA}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.ok(json.data.totalEarnings > 0);
      assert.ok(json.data.totalDeliveries > 0);
      assert.ok(Array.isArray(json.data.weeklyBreakdown));
      assert.ok(Array.isArray(json.data.recentTransactions));

      const tx = json.data.recentTransactions.find((t) => t.orderId === testOrderId);
      assert.ok(tx, 'Delivered order should appear in recent settlements');
      assert.ok(tx.amount > 0);
      assert.equal(tx.customer, buyer.fullName);
    });

    it('Step 10: Buyer queries order and sees status DELIVERED', async () => {
      const res = await fetch(`${baseUrl}/api/orders/${testOrderId}`, {
        headers: {
          Authorization: `Bearer ${buyerToken}`,
        },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.data.status, OrderStatus.DELIVERED);
    });
  });

  describe('Security & Authorization Guards', () => {
    it('unauthenticated request to /api/delivery/orders/available returns 401', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/available`);
      assert.equal(res.status, 401);
    });

    it('buyer role cannot access delivery available queue (returns 403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/api/delivery/orders/available`, {
        headers: {
          Authorization: `Bearer ${buyerToken}`,
        },
      });
      assert.equal(res.status, 403);
    });

    it('seller role cannot access delivery earnings (returns 403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/api/orders/delivery/earnings`, {
        headers: {
          Authorization: `Bearer ${sellerToken}`,
        },
      });
      assert.equal(res.status, 403);
    });
  });
});
