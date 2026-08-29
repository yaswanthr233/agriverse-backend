import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
);

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME || 'duokznlha',
  api_key: env.CLOUDINARY_API_KEY || '',
  api_secret: env.CLOUDINARY_API_SECRET || '',
  secure: true,
});

export { cloudinary, isConfigured };

/**
 * Uploads a memory buffer to Cloudinary using upload_stream
 * @param {Buffer} buffer 
 * @param {object} options 
 * @returns {Promise<import('cloudinary').UploadApiResponse>}
 */
export function uploadBufferToCloudinary(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'image',
        folder: options.folder || 'agriverse',
        upload_preset: env.CLOUDINARY_UPLOAD_PRESET || 'agriverse_images',
        ...options,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Deletes an image asset from Cloudinary using its public_id
 * @param {string} publicId 
 * @returns {Promise<object>}
 */
export async function deleteFromCloudinary(publicId) {
  if (!publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn(`[cloudinary] Failed to delete asset ${publicId}:`, err.message);
    return null;
  }
}

