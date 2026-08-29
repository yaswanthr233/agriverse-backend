import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';
import { generateAccessToken } from '../../src/services/jwt.service.js';

describe('Profile & Settings Endpoints Suite Across All Roles', () => {
  let server;
  let baseUrl;

  // Test users for all 5 roles
  let farmerUser;
  let sellerUser;
  let adminUser;
  let vetUser;
  let deliveryUser;

  let farmerToken;
  let sellerToken;
  let adminToken;
  let vetToken;
  let deliveryToken;

  const defaultPassword = 'Password123!';

  before(async () => {
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    farmerUser = await prisma.user.upsert({
      where: { email: 'farmer.profile.test@agriverse.com' },
      update: {
        password: hashedPassword,
        fullName: 'Farmer Ramesh',
        city: 'Mandya',
        state: 'Karnataka',
        phone: '9300000081',
        avatarUrl: null,
      },
      create: {
        email: 'farmer.profile.test@agriverse.com',
        phone: '9300000081',
        fullName: 'Farmer Ramesh',
        password: hashedPassword,
        role: 'FARMER',
        city: 'Mandya',
        state: 'Karnataka',
      },
    });

    sellerUser = await prisma.user.upsert({
      where: { email: 'seller.profile.test@agriverse.com' },
      update: { password: hashedPassword },
      create: {
        email: 'seller.profile.test@agriverse.com',
        phone: '9300000082',
        fullName: 'Seller Agro Mart',
        password: hashedPassword,
        role: 'SELLER',
        city: 'Pune',
        state: 'Maharashtra',
      },
    });

    adminUser = await prisma.user.upsert({
      where: { email: 'admin.profile.test@agriverse.com' },
      update: { password: hashedPassword },
      create: {
        email: 'admin.profile.test@agriverse.com',
        phone: '9300000083',
        fullName: 'Admin Super',
        password: hashedPassword,
        role: 'ADMIN',
        city: 'Delhi',
        state: 'Delhi',
      },
    });

    vetUser = await prisma.user.upsert({
      where: { email: 'vet.profile.test@agriverse.com' },
      update: { password: hashedPassword },
      create: {
        email: 'vet.profile.test@agriverse.com',
        phone: '9300000084',
        fullName: 'Dr. Anita Rao',
        password: hashedPassword,
        role: 'VETERINARIAN',
        city: 'Bengaluru',
        state: 'Karnataka',
      },
    });

    deliveryUser = await prisma.user.upsert({
      where: { email: 'delivery.profile.test@agriverse.com' },
      update: { password: hashedPassword },
      create: {
        email: 'delivery.profile.test@agriverse.com',
        phone: '9300000085',
        fullName: 'Delivery Ravi',
        password: hashedPassword,
        role: 'DELIVERY_PARTNER',
        city: 'Hyderabad',
        state: 'Telangana',
      },
    });

    farmerToken = generateAccessToken({
      userId: farmerUser.id,
      email: farmerUser.email,
      role: farmerUser.role,
      fullName: farmerUser.fullName,
    });

    sellerToken = generateAccessToken({
      userId: sellerUser.id,
      email: sellerUser.email,
      role: sellerUser.role,
      fullName: sellerUser.fullName,
    });

    adminToken = generateAccessToken({
      userId: adminUser.id,
      email: adminUser.email,
      role: adminUser.role,
      fullName: adminUser.fullName,
    });

    vetToken = generateAccessToken({
      userId: vetUser.id,
      email: vetUser.email,
      role: vetUser.role,
      fullName: vetUser.fullName,
    });

    deliveryToken = generateAccessToken({
      userId: deliveryUser.id,
      email: deliveryUser.email,
      role: deliveryUser.role,
      fullName: deliveryUser.fullName,
    });

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  describe('GET /api/users/me Profile Retrieval', () => {
    it('returns farmer profile with expected shape and no password hash', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${farmerToken}` },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.email, farmerUser.email);
      assert.equal(json.data.role, 'FARMER');
      assert.equal(json.data.fullName, 'Farmer Ramesh');
      assert.equal(json.data.password, undefined);
    });

    it('returns seller profile for seller token', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${sellerToken}` },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.data.role, 'SELLER');
      assert.equal(json.data.email, sellerUser.email);
    });

    it('returns veterinarian profile for vet token', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${vetToken}` },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.data.role, 'VETERINARIAN');
    });

    it('returns delivery partner profile for delivery token', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${deliveryToken}` },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.data.role, 'DELIVERY_PARTNER');
    });

    it('returns admin profile for admin token', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.data.role, 'ADMIN');
    });
  });

  describe('User Isolation Suite', () => {
    it('User A and User B receive strictly isolated profile records', async () => {
      const resA = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${farmerToken}` },
      });
      const resB = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${sellerToken}` },
      });

      const jsonA = await resA.json();
      const jsonB = await resB.json();

      assert.notEqual(jsonA.data.id, jsonB.data.id);
      assert.notEqual(jsonA.data.email, jsonB.data.email);
      assert.equal(jsonA.data.email, farmerUser.email);
      assert.equal(jsonB.data.email, sellerUser.email);
    });
  });

  describe('PUT /api/users/me Profile Updates', () => {
    it('updates user profile details including avatarUrl', async () => {
      const updatedData = {
        fullName: 'Farmer Ramesh Updated',
        phone: '9300000081',
        city: 'Mysuru',
        state: 'Karnataka',
        avatarUrl: 'https://example.com/avatar_farmer.jpg',
      };

      const res = await fetch(`${baseUrl}/api/users/me`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${farmerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedData),
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.fullName, 'Farmer Ramesh Updated');
      assert.equal(json.data.city, 'Mysuru');
      assert.equal(json.data.avatarUrl, 'https://example.com/avatar_farmer.jpg');

      // Verify persistence with a fresh GET
      const verifyRes = await fetch(`${baseUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${farmerToken}` },
      });
      const verifyJson = await verifyRes.json();
      assert.equal(verifyJson.data.fullName, 'Farmer Ramesh Updated');
      assert.equal(verifyJson.data.city, 'Mysuru');
    });

    it('rejects duplicate phone number collision (409 Conflict)', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${farmerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: sellerUser.phone, // Already used by seller
        }),
      });

      assert.equal(res.status, 409);
    });
  });

  describe('Password Security Suite (PUT /api/users/password)', () => {
    it('rejects incorrect current password with 400 Bad Request', async () => {
      const res = await fetch(`${baseUrl}/api/users/password`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${farmerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: 'WrongPassword!',
          newPassword: 'BrandNewPassword123!',
        }),
      });

      const json = await res.json();
      assert.equal(res.status, 400);
      assert.equal(json.success, false);
      assert.ok(json.message.includes('Current password'));
    });

    it('successfully changes password when current password is valid', async () => {
      const res = await fetch(`${baseUrl}/api/users/password`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${farmerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: defaultPassword,
          newPassword: 'NewSecurePassword123!',
        }),
      });

      const json = await res.json();
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
      assert.ok(json.message.includes('Password updated'));

      // Verify login with new password works
      const loginRes = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: farmerUser.email,
          password: 'NewSecurePassword123!',
        }),
      });

      const loginJson = await loginRes.json();
      assert.equal(loginRes.status, 200);
      assert.ok(loginJson.data.accessToken);
    });
  });

  describe('Unauthenticated & Validation Guards', () => {
    it('unauthenticated request to /api/users/me returns 401', async () => {
      const res = await fetch(`${baseUrl}/api/users/me`);
      assert.equal(res.status, 401);
    });

    it('unauthenticated request to /api/users/password returns 401', async () => {
      const res = await fetch(`${baseUrl}/api/users/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: 'foo',
          newPassword: 'bar',
        }),
      });
      assert.equal(res.status, 401);
    });

    it('rejects short new password (< 6 chars) with 400 validation error', async () => {
      const res = await fetch(`${baseUrl}/api/users/password`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: defaultPassword,
          newPassword: '123',
        }),
      });

      assert.equal(res.status, 400);
    });
  });
});
