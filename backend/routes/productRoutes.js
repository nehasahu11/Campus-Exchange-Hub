const express     = require('express');
const router      = express.Router();
const productCtrl = require('../controllers/productController');
const { protect }              = require('../middleware/authMiddleware');
const { uploadProductImages }  = require('../middleware/uploadMiddleware');

// ── Public Routes ──────────────────────────────────────────

// GET /api/products/categories
router.get('/categories', productCtrl.getCategories);

// GET /api/products/my  — must be before /:id to avoid conflict
router.get('/my', protect, productCtrl.getMyListings);

// GET /api/products  — browse with filters
router.get('/', productCtrl.getProducts);

// GET /api/products/:id  — single product detail
router.get('/:id', productCtrl.getProductById);

// ── Protected Routes ───────────────────────────────────────

// POST /api/products  — create listing (up to 5 images)
router.post('/', protect, uploadProductImages, productCtrl.createProduct);

// PUT /api/products/:id  — update listing (can add more images)
router.put('/:id', protect, uploadProductImages, productCtrl.updateProduct);

// PATCH /api/products/:id/availability  — toggle is_available
router.patch('/:id/availability', protect, productCtrl.toggleAvailability);

// DELETE /api/products/:id  — delete listing
router.delete('/:id', protect, productCtrl.deleteProduct);

// DELETE /api/products/:id/images/:imageId  — remove one image
router.delete('/:id/images/:imageId', protect, productCtrl.deleteProductImage);

// PATCH /api/products/:id/images/:imageId/primary  — set cover image
router.patch('/:id/images/:imageId/primary', protect, productCtrl.setPrimaryImage);

module.exports = router;