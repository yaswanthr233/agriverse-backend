import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';
import { generateAccessToken } from '../../src/services/jwt.service.js';

describe('Image Upload System & Security Suite', () => {
  let server;
  let baseUrl;
  let sellerA;
  let sellerB;
  let farmerUser;
  let buyerUser;
  let sellerAToken;
  let sellerBToken;
  let farmerToken;
  let buyerToken;

  before(async () => {
    sellerA = await prisma.user.upsert({
      where: { email: 'seller.upload.a@agriverse.com' },
      update: {},
      create: {
        email: 'seller.upload.a@agriverse.com',
        phone: '9200000071',
        fullName: 'Seller Upload A',
        password: 'hashed_password_placeholder',
        role: 'SELLER',
      },
    });

    sellerB = await prisma.user.upsert({
      where: { email: 'seller.upload.b@agriverse.com' },
      update: {},
      create: {
        email: 'seller.upload.b@agriverse.com',
        phone: '9200000072',
        fullName: 'Seller Upload B',
        password: 'hashed_password_placeholder',
        role: 'SELLER',
      },
    });

    farmerUser = await prisma.user.upsert({
      where: { email: 'farmer.upload.test@agriverse.com' },
      update: {},
      create: {
        email: 'farmer.upload.test@agriverse.com',
        phone: '9200000073',
        fullName: 'Farmer Upload User',
        password: 'hashed_password_placeholder',
        role: 'FARMER',
      },
    });

    buyerUser = await prisma.user.upsert({
      where: { email: 'buyer.upload.test@agriverse.com' },
      update: {},
      create: {
        email: 'buyer.upload.test@agriverse.com',
        phone: '9200000074',
        fullName: 'Buyer Upload User',
        password: 'hashed_password_placeholder',
        role: 'DELIVERY_PARTNER',
      },
    });

    sellerAToken = generateAccessToken({
      userId: sellerA.id,
      email: sellerA.email,
      role: sellerA.role,
      fullName: sellerA.fullName,
    });

    sellerBToken = generateAccessToken({
      userId: sellerB.id,
      email: sellerB.email,
      role: sellerB.role,
      fullName: sellerB.fullName,
    });

    farmerToken = generateAccessToken({
      userId: farmerUser.id,
      email: farmerUser.email,
      role: farmerUser.role,
      fullName: farmerUser.fullName,
    });

    buyerToken = generateAccessToken({
      userId: buyerUser.id,
      email: buyerUser.email,
      role: buyerUser.role,
      fullName: buyerUser.fullName,
    });

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  // Helper to build multipart/form-data payload with boundary
  function createMultipartPayload({ fieldName, filename, mimetype, content, extraFields = {} }) {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const crlf = '\r\n';

    let body = '';
    // Extra fields
    for (const [key, value] of Object.entries(extraFields)) {
      body += `--${boundary}${crlf}`;
      body += `Content-Disposition: form-data; name="${key}"${crlf}${crlf}`;
      body += `${value}${crlf}`;
    }

    // File part
    body += `--${boundary}${crlf}`;
    body += `Content-Disposition: form-data; name="${fieldName}"; filename="${filename}"${crlf}`;
    body += `Content-Type: ${mimetype}${crlf}${crlf}`;

    const headBuffer = Buffer.from(body, 'utf-8');
    const tailBuffer = Buffer.from(`${crlf}--${boundary}--${crlf}`, 'utf-8');
    const fullBuffer = Buffer.concat([headBuffer, Buffer.isBuffer(content) ? content : Buffer.from(content), tailBuffer]);

    return {
      contentType: `multipart/form-data; boundary=${boundary}`,
      buffer: fullBuffer,
    };
  }

  // Minimal 1x1 pixel image buffers
  const sampleJpgBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
    0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
    0xff, 0xd9,
  ]);

  const samplePngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ]);

  const sampleWebpBuffer = Buffer.from([
    0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c,
    0x0e, 0x00, 0x00, 0x00, 0x2f, 0x00, 0x00, 0x00, 0x10, 0x07, 0x10, 0x11, 0x11, 0x88, 0x88, 0xfe,
    0x07, 0x00,
  ]);

  describe('Valid Image Uploads', () => {
    it('uploads valid JPG image and returns permanent accessible URL', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'mirchi.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
        extraFields: { folder: 'products' },
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 201);
      assert.equal(json.success, true);
      assert.ok(json.data.url);
      assert.ok(json.data.path.startsWith('products/'));
      assert.equal(json.data.mimetype, 'image/jpeg');
    });

    it('uploads valid PNG image and returns 201', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'tractor.png',
        mimetype: 'image/png',
        content: samplePngBuffer,
        extraFields: { folder: 'products' },
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 201);
      assert.equal(json.success, true);
      assert.equal(json.data.mimetype, 'image/png');
    });

    it('uploads valid WebP image and returns 201', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'fertilizer.webp',
        mimetype: 'image/webp',
        content: sampleWebpBuffer,
        extraFields: { folder: 'products' },
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 201);
      assert.equal(json.success, true);
      assert.equal(json.data.mimetype, 'image/webp');
    });

    it('uploads livestock photo for farmer into livestock folder', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'gir_cow.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
        extraFields: { folder: 'livestock' },
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${farmerToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 201);
      assert.ok(json.data.path.startsWith('livestock/'));
    });
  });

  describe('Validation & Error Handling', () => {
    it('rejects oversized file (> 5 MB) with friendly error', async () => {
      const oversizedBuffer = Buffer.alloc(6 * 1024 * 1024); // 6 MB
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'huge.jpg',
        mimetype: 'image/jpeg',
        content: oversizedBuffer,
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 400);
      assert.equal(json.success, false);
      assert.ok(json.message.includes('5 MB') || json.message.includes('large'));
    });

    it('rejects invalid file type (.sh / text/plain)', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'script.sh',
        mimetype: 'application/x-sh',
        content: '#!/bin/bash\necho hack',
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      const json = await res.json();
      assert.equal(res.status, 400);
      assert.equal(json.success, false);
      assert.ok(json.message.includes('JPG, PNG, or WEBP'));
    });

    it('rejects upload when no file is attached', async () => {
      const boundary = '----WebKitFormBoundaryEmpty';
      const emptyPayload = `--${boundary}\r\nContent-Disposition: form-data; name="folder"\r\n\r\nproducts\r\n--${boundary}--\r\n`;

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body: emptyPayload,
      });

      const json = await res.json();
      assert.equal(res.status, 400);
      assert.equal(json.success, false);
    });
  });

  describe('Security & Authorization Suite', () => {
    it('unauthenticated upload returns 401 Unauthorized', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'mirchi.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      assert.equal(res.status, 401);
    });

    it('unauthorized role cannot upload to products folder (returns 403 Forbidden)', async () => {
      const payload = createMultipartPayload({
        fieldName: 'file',
        filename: 'mirchi.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
        extraFields: { folder: 'products' },
      });

      const res = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${buyerToken}`, // DELIVERY_PARTNER
          'Content-Type': payload.contentType,
        },
        body: payload.buffer,
      });

      assert.equal(res.status, 403);
    });

    it('multi-user path isolation: Sellers receive distinct non-colliding paths', async () => {
      const payloadA = createMultipartPayload({
        fieldName: 'file',
        filename: 'item.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
      });

      const resA = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerAToken}`,
          'Content-Type': payloadA.contentType,
        },
        body: payloadA.buffer,
      });
      const jsonA = await resA.json();

      const payloadB = createMultipartPayload({
        fieldName: 'file',
        filename: 'item.jpg',
        mimetype: 'image/jpeg',
        content: sampleJpgBuffer,
      });

      const resB = await fetch(`${baseUrl}/api/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sellerBToken}`,
          'Content-Type': payloadB.contentType,
        },
        body: payloadB.buffer,
      });
      const jsonB = await resB.json();

      assert.equal(resA.status, 201);
      assert.equal(resB.status, 201);
      assert.notEqual(jsonA.data.path, jsonB.data.path);
      assert.ok(jsonA.data.path.includes(String(sellerA.id)));
      assert.ok(jsonB.data.path.includes(String(sellerB.id)));
    });
  });
});

