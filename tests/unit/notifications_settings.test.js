import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';
import { generateAccessToken } from '../../src/services/jwt.service.js';

describe('Notifications & Settings Integration Suite', () => {
  let server;
  let baseUrl;
  let testUser;
  let testUserToken;
  let testUserB;
  let testUserBToken;
  let testOrder;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;

    testUser = await prisma.user.create({
      data: {
        fullName: 'Test Notif Farmer',
        email: `farmer_notif_${Date.now()}@agriverse.in`,
        phone: `91${Date.now().toString().slice(-8)}`,
        password: 'hashedpassword123',
        role: 'FARMER',
        city: 'Mandya',
        state: 'Karnataka',
        isVerified: true,
      },
    });

    testUserToken = generateAccessToken({
      userId: testUser.id,
      email: testUser.email,
      role: testUser.role,
      fullName: testUser.fullName,
    });

    testUserB = await prisma.user.create({
      data: {
        fullName: 'Test Notif Seller',
        email: `seller_notif_${Date.now()}@agriverse.in`,
        phone: `92${Date.now().toString().slice(-8)}`,
        password: 'hashedpassword123',
        role: 'SELLER',
        city: 'Pune',
        state: 'Maharashtra',
        isVerified: true,
      },
    });

    testUserBToken = generateAccessToken({
      userId: testUserB.id,
      email: testUserB.email,
      role: testUserB.role,
      fullName: testUserB.fullName,
    });

    // Create persistent test order for testUser
    testOrder = await prisma.order.create({
      data: {
        buyerId: testUser.id,
        status: 'CONFIRMED',
        totalAmount: 1500.0,
        deliveryAddress: 'Test Mandya Farm, Mandya, Karnataka - 571401',
      },
    });
  });

  after(async () => {
    try {
      await prisma.notificationReadMarker.deleteMany({
        where: { userId: { in: [testUser.id, testUserB.id] } },
      });
      await prisma.userPreference.deleteMany({
        where: { userId: { in: [testUser.id, testUserB.id] } },
      });
      await prisma.order.deleteMany({
        where: { buyerId: testUser.id },
      });
      await prisma.user.deleteMany({
        where: { id: { in: [testUser.id, testUserB.id] } },
      });
    } catch (_) {}

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  describe('Settings & Preferences Endpoints', () => {
    it('GET /api/settings returns default preferences', async () => {
      const res = await fetch(`${baseUrl}/api/settings`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.language, 'en');
      assert.strictEqual(body.data.notificationsEnabled, true);
      assert.strictEqual(body.data.orderNotifications, true);
    });

    it('PUT /api/settings updates language and persists in PostgreSQL', async () => {
      const res = await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language: 'te',
          orderNotifications: false,
        }),
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.language, 'te');
      assert.strictEqual(body.data.orderNotifications, false);

      const dbPref = await prisma.userPreference.findUnique({
        where: { userId: testUser.id },
      });
      assert.ok(dbPref);
      assert.strictEqual(dbPref.language, 'te');
      assert.strictEqual(dbPref.orderNotifications, false);
    });

    it('PUT /api/settings rejects unsupported language code', async () => {
      const res = await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language: 'invalid_lang' }),
      });
      const body = await res.json();
      assert.strictEqual(res.status, 400);
      assert.strictEqual(body.success, false);
    });
  });

  describe('Notifications Endpoints & Preferences Integration', () => {
    it('GET /api/notifications returns order notification for user', async () => {
      // Re-enable order notifications and set language to en
      await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language: 'en', orderNotifications: true }),
      });

      const res = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.success, true);
      assert.ok(body.data.length > 0);
      assert.strictEqual(body.data[0].type, 'order');
      assert.strictEqual(body.data[0].title, 'Order Confirmed');
      assert.strictEqual(body.data[0].read, false);
    });

    it('GET /api/notifications returns Telugu notification when user preference is te', async () => {
      await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language: 'te', orderNotifications: true }),
      });

      const res = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data[0].title, 'ఆర్డర్ నిర్ధారించబడింది');
    });

    it('GET /api/notifications respects orderNotifications=false preference toggle', async () => {
      await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderNotifications: false }),
      });

      const res = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.data.length, 0);
    });

    it('GET /api/notifications/unread-count returns correct unread count', async () => {
      // Re-enable order notifications
      await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testUserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderNotifications: true }),
      });

      const res = await fetch(`${baseUrl}/api/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const body = await res.json();
      assert.strictEqual(res.status, 200);
      assert.ok(body.data.unreadCount > 0);
    });

    it('PATCH /api/notifications/:id/read marks notification as read in database', async () => {
      const listRes = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const listBody = await listRes.json();
      const notifId = listBody.data[0].id;

      const markRes = await fetch(`${baseUrl}/api/notifications/${encodeURIComponent(notifId)}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const markBody = await markRes.json();
      assert.strictEqual(markRes.status, 200);
      assert.strictEqual(markBody.success, true);

      const unreadRes = await fetch(`${baseUrl}/api/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const unreadBody = await unreadRes.json();
      assert.strictEqual(unreadBody.data.unreadCount, 0);
    });

    it('PATCH /api/notifications/read-all marks all user notifications as read', async () => {
      const markAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const markAllBody = await markAllRes.json();
      assert.strictEqual(markAllRes.status, 200);
      assert.strictEqual(markAllBody.success, true);

      const unreadRes = await fetch(`${baseUrl}/api/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${testUserToken}` },
      });
      const unreadBody = await unreadRes.json();
      assert.strictEqual(unreadBody.data.unreadCount, 0);
    });

    it('Enforces strict User Isolation (User A does not see User B notifications)', async () => {
      const resB = await fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${testUserBToken}` },
      });
      const bodyB = await resB.json();
      assert.strictEqual(resB.status, 200);
      assert.strictEqual(bodyB.data.length, 0);
    });

    it('Rejects unauthenticated requests with 401', async () => {
      const res = await fetch(`${baseUrl}/api/notifications`);
      assert.strictEqual(res.status, 401);
    });
  });
});

