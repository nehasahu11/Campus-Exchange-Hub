const express      = require('express');
const router       = express.Router();
const productCtrl  = require('../controllers/productController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { uploadProductImages }   = require('../middleware/uploadMiddleware');

router.get('/categories',                    productCtrl.getCategories);
router.get('/my',               protect,     productCtrl.getMyListings);
router.get('/',                 optionalAuth, productCtrl.getProducts);
router.get('/:id',              optionalAuth, productCtrl.getProductById);
router.post('/',                protect, uploadProductImages, productCtrl.createProduct);
router.put('/:id',              protect, uploadProductImages, productCtrl.updateProduct);
router.patch('/:id/availability', protect,   productCtrl.toggleAvailability);
router.delete('/:id',           protect,     productCtrl.deleteProduct);
router.delete('/:id/images/:imageId',        protect, productCtrl.deleteProductImage);
router.patch('/:id/images/:imageId/primary', protect, productCtrl.setPrimaryImage);

module.exports = router;