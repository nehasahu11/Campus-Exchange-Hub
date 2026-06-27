const express         = require('express');
const router          = express.Router();
const reservationCtrl = require('../controllers/reservationController');
const { protect }     = require('../middleware/authMiddleware');

// All reservation routes require authentication

// ── Read ───────────────────────────────────────────────────

// GET /api/reservations/buyer   — my reservations as buyer
router.get('/buyer',        protect, reservationCtrl.getBuyerReservations);

// GET /api/reservations/seller  — my reservations as seller
router.get('/seller',       protect, reservationCtrl.getSellerReservations);

// GET /api/reservations/stats   — counts by status (dashboard)
router.get('/stats',        protect, reservationCtrl.getReservationStats);

// GET /api/reservations/:id     — single reservation detail
router.get('/:id',          protect, reservationCtrl.getReservationById);

// ── Create ─────────────────────────────────────────────────

// POST /api/reservations        — create a reservation request
router.post('/',            protect, reservationCtrl.createReservation);

// ── Update Status ──────────────────────────────────────────

// PATCH /api/reservations/:id/confirm   — seller confirms
router.patch('/:id/confirm',  protect, reservationCtrl.confirmReservation);

// PATCH /api/reservations/:id/complete  — seller marks complete
router.patch('/:id/complete', protect, reservationCtrl.completeReservation);

// PATCH /api/reservations/:id/cancel    — buyer or seller cancels
router.patch('/:id/cancel',   protect, reservationCtrl.cancelReservation);

// PATCH /api/reservations/:id/pickup    — seller updates pickup details
router.patch('/:id/pickup',   protect, reservationCtrl.updatePickupDetails);

module.exports = router;