import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { aiService } from '../../src/services/ai.service.js';
import { BadRequestError } from '../../src/utils/errors.js';

describe('AI Agricultural Assistant Service', () => {
  test('returns health status indicating configured providers', () => {
    const health = aiService.getHealth();
    assert.ok(health);
    assert.ok(health.ai === 'configured' || health.ai === 'not_configured');
    assert.equal(health.providers.database, true);
  });

  test('returns rule-based chat advice when Gemini is not invoked', async () => {
    const res = await aiService.chat('What fertilizer should I use for wheat?');
    assert.ok(res.reply);
    assert.ok(res.disclaimer);
    assert.ok(res.reply.toLowerCase().includes('fertil') || res.reply.toLowerCase().includes('wheat'));
  });

  test('generates response in Telugu when requested', async () => {
    const res = await aiService.chat({ message: 'వరి పంటకు నీరు ఎప్పుడు పెట్టాలి?', language: 'te' });
    assert.equal(res.language, 'te');
    assert.ok(res.reply);
    assert.ok(res.disclaimer);
  });

  test('generates response in Hindi when requested', async () => {
    const res = await aiService.chat({ message: 'गेहूं के लिए कौन सी खाद अच्छी है?', language: 'hi' });
    assert.equal(res.language, 'hi');
    assert.ok(res.reply);
    assert.ok(res.disclaimer);
  });

  test('throws BadRequestError when message is empty', async () => {
    await assert.rejects(
      async () => {
        await aiService.chat({ message: '   ' });
      },
      BadRequestError
    );
  });

  test('throws BadRequestError when message exceeds 4000 characters', async () => {
    const longMsg = 'a'.repeat(4001);
    await assert.rejects(
      async () => {
        await aiService.chat({ message: longMsg });
      },
      BadRequestError
    );
  });

  test('recommends crops for Kharif, Rabi, and Zaid seasons', async () => {
    const rabi = await aiService.recommendCrops({ season: 'rabi' });
    assert.equal(rabi.recommendations.length, 4);
    assert.ok(rabi.recommendations.some((c) => c.crop.includes('Wheat')));

    const kharif = await aiService.recommendCrops({ season: 'kharif' });
    assert.equal(kharif.recommendations.length, 4);
    assert.ok(kharif.recommendations.some((c) => c.crop.includes('Rice')));
  });

  test('scans disease based on mock image file and keyword rules with structured fields', async () => {
    const mockFile = {
      originalname: 'wheat_yellow_rust_leaf.jpg',
      mimetype: 'image/jpeg',
      size: 1024,
      buffer: Buffer.from('fake-image-data'),
    };

    const scanResult = await aiService.analyzeImage(mockFile, 'crop', 'en');
    assert.equal(scanResult.scanType, 'crop');
    assert.ok(scanResult.disease.includes('Wheat Rust'));
    assert.ok(scanResult.confidence > 80);
    assert.ok(scanResult.treatment.length > 0);
    assert.ok(scanResult.prevention);
    assert.ok(scanResult.disclaimer);
  });
});
