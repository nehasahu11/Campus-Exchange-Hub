const multer = require('multer');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PRODUCT_IMAGES  = 5;

// Store files in memory so we can stream them directly to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only JPG, PNG, and WebP images are allowed.'), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files:    MAX_PRODUCT_IMAGES,
  },
});

/**
 * Wrap a Multer middleware function with consistent error formatting.
 * Converts MulterError instances into standard JSON API errors.
 */
const handleUploadError = (uploadFn) => (req, res, next) => {
  uploadFn(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Each image must be under 5 MB.',
        });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          success: false,
          message: `Maximum ${MAX_PRODUCT_IMAGES} images allowed per listing.`,
        });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

// Single file for user avatar — field name must be "avatar"
const uploadAvatar = handleUploadError(upload.single('avatar'));

// Up to 5 files for product images — field name must be "images"
const uploadProductImages = handleUploadError(upload.array('images', MAX_PRODUCT_IMAGES));

module.exports = { uploadAvatar, uploadProductImages };