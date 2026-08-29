import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cloudinary, uploadBufferToCloudinary, deleteFromCloudinary } from '../../src/config/cloudinary.js';
import { storageService } from '../../src/services/storage.service.js';
import { env } from '../../src/config/env.js';

describe('Cloudinary Integration & Image Storage Architecture', () => {
  it('initializes Cloudinary with configured cloud name and upload preset', () => {
    assert.ok(cloudinary);
    const config = cloudinary.config();
    assert.equal(config.cloud_name, env.CLOUDINARY_CLOUD_NAME || 'duokznlha');
    assert.equal(config.secure, true);
  });

  it('exports helper functions for stream upload and asset deletion', () => {
    assert.equal(typeof uploadBufferToCloudinary, 'function');
    assert.equal(typeof deleteFromCloudinary, 'function');
    assert.equal(typeof storageService.uploadImage, 'function');
    assert.equal(typeof storageService.deleteImage, 'function');
  });

  it('validates image MIME types and rejects unsupported formats', () => {
    const validFile = {
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      size: 1024,
      mimetype: 'image/jpeg',
    };
    const ext = storageService.validateImageFile(validFile);
    assert.equal(ext, '.jpg');

    const invalidFile = {
      buffer: Buffer.from('script'),
      size: 1024,
      mimetype: 'application/x-sh',
    };
    assert.throws(() => storageService.validateImageFile(invalidFile), {
      message: 'Please upload a JPG, PNG, or WEBP image.',
    });
  });

  it('rejects image files exceeding 5 MB limit', () => {
    const hugeFile = {
      buffer: Buffer.alloc(6 * 1024 * 1024),
      size: 6 * 1024 * 1024,
      mimetype: 'image/png',
    };
    assert.throws(() => storageService.validateImageFile(hugeFile), {
      message: 'Image must be smaller than 5 MB.',
    });
  });

  it('generates structured storage paths partitioned by folder and user ID', () => {
    const path = storageService.generateStoragePath('products', 42, 'test.jpg');
    assert.equal(path, 'agriverse/products/42/test.jpg');

    const livestockPath = storageService.generateStoragePath('livestock', 99, 'cow.png');
    assert.equal(livestockPath, 'agriverse/livestock/99/cow.png');
  });

  it('uploadImage processes buffer and returns clean URL metadata envelope', async () => {
    const sampleJpg = {
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]),
      size: 10,
      mimetype: 'image/jpeg',
    };

    const result = await storageService.uploadImage(sampleJpg, {
      userId: 101,
      folder: 'products',
      reqBaseUrl: 'http://localhost:8080',
    });

    assert.ok(result.url);
    assert.ok(typeof result.url === 'string');
    assert.ok(!result.url.startsWith('data:image')); // NOT base64
    assert.equal(result.size, 10);
    assert.equal(result.mimetype, 'image/jpeg');
  });
});

