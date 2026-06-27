const cloudinary   = require('cloudinary').v2;
const streamifier  = require('streamifier');
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload an image buffer to Cloudinary
 * @param {Buffer} fileBuffer - File buffer from Multer memory storage
 * @param {string} folder     - Subfolder inside campus-exchange-hub/ on Cloudinary
 * @returns {Promise<Object>} Cloudinary upload result ({ secure_url, public_id, ... })
 */
const uploadToCloudinary = (fileBuffer, folder) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder:          `campus-exchange-hub/${folder}`,
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        max_bytes:       5 * 1024 * 1024,
        transformation:  [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
};

/**
 * Delete an image from Cloudinary by its public_id
 * @param {string} publicId
 * @returns {Promise<Object>}
 */
const deleteFromCloudinary = async (publicId) => {
  return await cloudinary.uploader.destroy(publicId);
};

module.exports = { cloudinary, uploadToCloudinary, deleteFromCloudinary };