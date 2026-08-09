import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary from environment variables
function ensureConfigured() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;

  if (!cloud || !key || !secret) {
    throw new Error(
      'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET environment variables.'
    );
  }

  cloudinary.config({ cloud_name: cloud, api_key: key, api_secret: secret });
}

/**
 * Upload a file buffer to Cloudinary
 * Returns the secure URL of the uploaded image
 */
export async function uploadToCloudinary(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'skkn-manager',
        resource_type: 'image',
        public_id: `${Date.now()}-${filename.replace(/\.[^/.]+$/, '').replace(/\s+/g, '_')}`,
        format: mimeType.split('/')[1],
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error('No URL returned from Cloudinary'));
        resolve(result.secure_url);
      }
    );
    uploadStream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary by its URL
 */
export async function deleteFromCloudinary(fileUrl: string): Promise<void> {
  ensureConfigured();

  // Extract public_id from URL
  // URL format: https://res.cloudinary.com/{cloud}/image/upload/v{version}/{folder}/{public_id}.{ext}
  const urlParts = fileUrl.split('/');
  const uploadIdx = urlParts.indexOf('upload');
  if (uploadIdx === -1) return; // Not a valid Cloudinary URL

  // Skip version segment (v{number}) if present
  let startIdx = uploadIdx + 1;
  if (/^v\d+$/.test(urlParts[startIdx] ?? '')) startIdx++;

  const publicIdWithExt = urlParts.slice(startIdx).join('/');
  const publicId = publicIdWithExt.replace(/\.[^/.]+$/, ''); // Remove extension

  await cloudinary.uploader.destroy(publicId);
}
