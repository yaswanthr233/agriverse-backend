import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env.js';
import { BadRequestError } from '../utils/errors.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export class StorageService {
  constructor() {
    this.cloudName = env.CLOUDINARY_CLOUD_NAME || 'duokznlha';
    this.uploadPreset = env.CLOUDINARY_UPLOAD_PRESET || 'agriverse_images';
    this.supabaseBucket = env.SUPABASE_STORAGE_BUCKET || 'agriverse-images';
    this.supabaseUrl = env.SUPABASE_URL ? env.SUPABASE_URL.replace(/\/+$/, '') : '';
    this.supabaseKey = env.SUPABASE_SECRET_KEY || '';
    this.bucketEnsured = false;
  }

  validateImageFile(file) {
    if (!file || !file.buffer) {
      throw new BadRequestError('No image file provided');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestError('Image must be smaller than 5 MB.');
    }

    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES[mime]) {
      throw new BadRequestError('Please upload a JPG, PNG, or WEBP image.');
    }

    return ALLOWED_MIME_TYPES[mime];
  }

  generateFilename(extension) {
    const randomHex = crypto.randomBytes(8).toString('hex');
    const timestamp = Date.now();
    return `${timestamp}-${randomHex}${extension}`;
  }

  generateStoragePath(folder, userId, filename) {
    const sanitizedFolder = (folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
    const sanitizedUserId = String(userId || 'public').replace(/[^a-zA-Z0-9_-]/g, '');
    return `agriverse/${sanitizedFolder}/${sanitizedUserId}/${filename}`;
  }

  async uploadToCloudinary(buffer, { folder = 'products', userId }) {
    if (!env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      return null;
    }

    const sanitizedFolder = (folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '');
    const sanitizedUserId = String(userId || 'public').replace(/[^a-zA-Z0-9_-]/g, '');
    const cloudinaryFolder = `agriverse/${sanitizedFolder}/${sanitizedUserId}`;

    try {
      const result = await uploadBufferToCloudinary(buffer, {
        folder: cloudinaryFolder,
      });

      if (result && result.secure_url) {
        return {
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
          size: result.bytes,
          provider: 'cloudinary',
        };
      }
      return null;
    } catch (err) {
      console.warn('[cloudinary] Upload error, evaluating fallback:', err.message);
      return null;
    }
  }

  async ensureSupabaseBucket() {
    if (this.bucketEnsured || !this.supabaseUrl || !this.supabaseKey) return;
    try {
      const res = await fetch(`${this.supabaseUrl}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.supabaseKey}`,
          apikey: this.supabaseKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: this.supabaseBucket,
          name: this.supabaseBucket,
          public: true,
          file_size_limit: MAX_FILE_SIZE,
          allowed_mime_types: Object.keys(ALLOWED_MIME_TYPES),
        }),
      });
      if (res.status === 200 || res.status === 201 || res.status === 400 || res.status === 409) {
        this.bucketEnsured = true;
      }
    } catch (err) {
      console.warn('[storage] Note: Could not pre-create Supabase bucket:', err.message);
    }
  }

  async uploadToSupabase(storagePath, buffer, mimetype) {
    if (!this.supabaseUrl || !this.supabaseKey) {
      return null;
    }

    await this.ensureSupabaseBucket();

    try {
      const uploadUrl = `${this.supabaseUrl}/storage/v1/object/${this.supabaseBucket}/${storagePath}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.supabaseKey}`,
          apikey: this.supabaseKey,
          'Content-Type': mimetype,
          'x-upsert': 'true',
        },
        body: buffer,
      });

      if (res.ok) {
        const publicUrl = `${this.supabaseUrl}/storage/v1/object/public/${this.supabaseBucket}/${storagePath}`;
        return publicUrl;
      }
      return null;
    } catch (err) {
      console.warn('[storage] Failed uploading to Supabase Storage fallback:', err.message);
      return null;
    }
  }

  saveToLocalStorage(folder, filename, buffer) {
    const uploadDir = path.resolve(process.cwd(), 'uploads', 'images', folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const localFilePath = path.join(uploadDir, filename);
    fs.writeFileSync(localFilePath, buffer);
    return localFilePath;
  }

  async uploadImage(file, { userId, folder = 'products', reqBaseUrl = '' }) {
    const ext = this.validateImageFile(file);
    const filename = this.generateFilename(ext);
    const storagePath = this.generateStoragePath(folder, userId, filename);
    const mimetype = file.mimetype.toLowerCase();

    // 1. Primary: Cloudinary
    const cloudinaryResult = await this.uploadToCloudinary(file.buffer, { folder, userId });
    if (cloudinaryResult) {
      return cloudinaryResult;
    }

    // 2. Secondary: Supabase Storage
    const supabasePublicUrl = await this.uploadToSupabase(storagePath, file.buffer, mimetype);
    if (supabasePublicUrl) {
      return {
        url: supabasePublicUrl,
        publicId: storagePath,
        path: storagePath,
        filename,
        size: file.size,
        mimetype,
        provider: 'supabase',
      };
    }

    // 3. Fallback: Local Express Static Storage (development / test)
    this.saveToLocalStorage(folder, filename, file.buffer);
    const baseUrl = reqBaseUrl ? reqBaseUrl.replace(/\/+$/, '') : '';
    const localUrl = `${baseUrl}/uploads/images/${folder}/${filename}`;

    return {
      url: localUrl,
      publicId: `local/${folder}/${filename}`,
      path: storagePath,
      filename,
      size: file.size,
      mimetype,
      provider: 'local',
    };
  }

  async deleteImage(publicId) {
    if (!publicId) return null;
    if (publicId.startsWith('agriverse/')) {
      return await deleteFromCloudinary(publicId);
    }
    return null;
  }
}

export const storageService = new StorageService();
