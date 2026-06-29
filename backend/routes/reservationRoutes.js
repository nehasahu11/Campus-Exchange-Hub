const express         = require('express');
const router          = express.Router();
const reservationCtrl = require('../controllers/reservationController');
const { protect }     = require('../middleware/authMiddleware');

router.get('/buyer',          protect, reservationCtrl.getBuyerReservations);
router.get('/seller',         protect, reservationCtrl.getSellerReservations);
router.get('/stats',          protect, reservationCtrl.getReservationStats);
router.get('/:id',            protect, reservationCtrl.getReservationById);
router.post('/',              protect, reservationCtrl.createReservation);
router.patch('/:id/confirm',  protect, reservationCtrl.confirmReservation);
router.patch('/:id/complete', protect, reservationCtrl.completeReservation);
router.patch('/:id/cancel',   protect, reservationCtrl.cancelReservation);
router.patch('/:id/pickup',   protect, reservationCtrl.updatePickupDetails);

module.exports = router;