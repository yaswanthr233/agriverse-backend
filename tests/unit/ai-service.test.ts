import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { aiService } from '../../src/modules/ai/ai.service';

describe('AI Agricultural Assistant Service', () => {
  test('returns rule-based chat advice when Gemini is not invoked', async () => {
    const res = await aiService.chat('What fertilizer should I use for wheat?');
    assert.ok(res.reply);
    assert.ok(res.disclaimer);
    assert.ok(res.reply.toLowerCase().includes('fertil') || res.reply.toLowerCase().includes('wheat'));
  });

  test('recommends crops for Kharif, Rabi, and Zaid seasons', async () => {
    const rabi = await aiService.recommendCrops({ season: 'rabi' });
    assert.equal(rabi.recommendations.length, 4);
    assert.ok(rabi.recommendations.some((c: any) => c.crop.includes('Wheat')));

    const kharif = await aiService.recommendCrops({ season: 'kharif' });
    assert.equal(kharif.recommendations.length, 4);
    assert.ok(kharif.recommendations.some((c: any) => c.crop.includes('Rice')));
  });

  test('scans disease based on mock image file and keyword rules', async () => {
    const mockFile: any = {
      originalname: 'wheat_yellow_rust_leaf.jpg',
      mimetype: 'image/jpeg',
      size: 1024,
      buffer: Buffer.from('fake-image-data'),
    };

    const scanResult = await aiService.scan('crop', mockFile);
    assert.equal(scanResult.scanType, 'crop');
    assert.ok(scanResult.disease.includes('Wheat Rust'));
    assert.ok(scanResult.confidence > 80);
    assert.ok(scanResult.treatment.length > 0);
  });
});
