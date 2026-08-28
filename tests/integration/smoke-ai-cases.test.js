import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../../src/app.js';
import { prisma } from '../../src/config/database.js';

describe('Complete 10 AI Test Cases (Requirement 56 Smoke Verification)', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://localhost:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await prisma.$disconnect();
    await new Promise((resolve) => {
      server.close(() => resolve());
    });
  });

  test('Case 0: GET /api/ai/health returns 200 with AI service configuration status', async () => {
    const res = await fetch(`${baseUrl}/api/ai/health`);
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.ok(data.data.ai);
    assert.equal(data.data.providers.database, true);
  });

  test('Case 1: "Which crop is suitable for black soil?" returns agricultural recommendation', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Which crop is suitable for black soil?' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'CROP_RECOMMENDATION');
    assert.ok(data.data.reply.includes('Wheat') || data.data.reply.includes('Cotton'));
  });

  test('Case 2: "Should I irrigate today?" returns weather + soil context recommendation', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Should I irrigate today?' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'IRRIGATION');
    assert.ok(data.data.reply.toLowerCase().includes('irrigat') || data.data.reply.toLowerCase().includes('moisture'));
  });

  test('Case 3: "What fertilizer is suitable for wheat?" returns safe balanced nutrient guidance', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What fertilizer is suitable for wheat?' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'FERTILIZER');
    assert.ok(data.data.reply.includes('NPK') || data.data.reply.includes('Urea') || data.data.reply.includes('DAP'));
    assert.ok(data.data.disclaimer);
  });

  test('Case 4: "What is today\'s wheat price?" retrieves data from MarketPrice database', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: "What is today's wheat price?" }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'MARKET');
    assert.ok(data.data.reply.includes('Wheat') || data.data.reply.includes('APMC'));
    assert.ok(data.data.source.includes('Mandi Price'));
  });

  test('Case 5: "Which government schemes can I apply for?" uses GovernmentScheme database', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Which government schemes can I apply for?' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'GOVERNMENT_SCHEME');
    assert.ok(data.data.reply.includes('PM-KISAN') || data.data.reply.includes('PMFBY'));
    assert.ok(data.data.source.includes('Government Schemes'));
  });

  test('Case 6: "How should I manage my cattle?" returns livestock and dairy guidance', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'How should I manage my cattle?' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.intent, 'LIVESTOCK');
    assert.ok(data.data.reply.toLowerCase().includes('fodder') || data.data.reply.toLowerCase().includes('vaccin'));
  });

  test('Case 7: Telugu question returns fluent Telugu response with Telugu disclaimer', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'వరి పంటకు నీరు ఎప్పుడు పెట్టాలి?', language: 'te' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.language, 'te');
    assert.ok(data.data.reply.includes('రైతు'));
    assert.ok(data.data.disclaimer.includes('అగ్రివర్స్'));
  });

  test('Case 8: Hindi question returns fluent Hindi response with Hindi disclaimer', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'गेहूं के लिए कौन सी खाद अच्छी है?', language: 'hi' }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.language, 'hi');
    assert.ok(data.data.reply.includes('किसान') || data.data.reply.includes('उर्वरक') || data.data.reply.includes('यूरिया'));
    assert.ok(data.data.disclaimer.includes('एग्रीवर्स'));
  });

  test('Case 9: Upload crop image returns preliminary disease analysis with structured fields', async () => {
    const formData = new FormData();
    const blob = new Blob(['sample-leaf-binary'], { type: 'image/jpeg' });
    formData.append('image', blob, 'wheat_rust_leaf.jpg');
    formData.append('type', 'crop');

    const res = await fetch(`${baseUrl}/api/ai/analyze-image`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.scanType, 'crop');
    assert.ok(data.data.disease.includes('Wheat Rust'));
    assert.ok(data.data.confidence > 80);
    assert.ok(Array.isArray(data.data.treatment));
    assert.ok(data.data.disclaimer);
  });

  test('Case 10: Upload invalid file type returns friendly 400 validation error', async () => {
    const formData = new FormData();
    const blob = new Blob(['invalid-pdf-content'], { type: 'application/pdf' });
    formData.append('image', blob, 'document.pdf');

    const res = await fetch(`${baseUrl}/api/ai/analyze-image`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    assert.equal(res.status, 400);
    assert.equal(data.success, false);
    assert.ok(data.message.includes('JPEG, PNG, and WebP'));
  });
});

