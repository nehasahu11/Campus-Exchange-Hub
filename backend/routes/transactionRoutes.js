const express     = require('express');
const router      = express.Router();
const txCtrl      = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/stats', protect, txCtrl.getTransactionStats);
router.get('/',      protect, txCtrl.getTransactions);
router.get('/:id',   protect, txCtrl.getTransactionById);

module.exports = router;