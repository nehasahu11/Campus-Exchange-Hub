const reservationModel = require('../models/reservationModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { sendEmail }     = require('../config/nodemailer');
const {
  reservationConfirmationTemplate,
} = require('../utils/emailTemplates');
const {
  successResponse,
  createError,
  formatDate,
  formatTime,
} = require('../utils/helpers');
const { validateRequiredFields } = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   Helper — create a notification record
   Non-fatal: errors are caught and logged, not thrown
───────────────────────────────────────────────────────── */
const notify = async (userId, type, title, message, link = null) => {
  try {
    await notificationModel.createNotification({ userId, type, title, message, link });
  } catch (err) {
    console.error('Notification create failed:', err.message);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/reservations
   Protected — buyer creates a reservation request
───────────────────────────────────────────────────────── */
const createReservation = async (req, res, next) => {
  try {
    const {
      product_id,
      seller_id,
      pickup_location,
      pickup_date,
      pickup_time,
      notes,
    } = req.body;

    // ── Required field validation ──
    const missing = validateRequiredFields(req.body, [
      'product_id', 'seller_id', 'pickup_location', 'pickup_date', 'pickup_time',
    ]);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    const productId = parseInt(product_id);
    const sellerId  = parseInt(seller_id);

    // ── Verify product exists and is available ──
    const [productRows] = await pool.query(
      `SELECT id, title, price, listing_type, seller_id, is_available
       FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const product = productRows[0];

    if (!product.is_available) {
      return res.status(400).json({
        success: false,
        message: 'This listing is no longer available.',
      });
    }

    // ── Prevent self-reservation ──
    if (req.user.id === sellerId || req.user.id === product.seller_id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot reserve your own listing.',
      });
    }

    // ── Pickup date must be today or in the future ──
    const pickupDate = new Date(pickup_date);
    const today      = new Date();
    today.setHours(0, 0, 0, 0);
    if (pickupDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Pickup date must be today or in the future.',
      });
    }

    // ── Check for existing active reservation ──
    const existing = await reservationModel.findActiveReservation(req.user.id, productId);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `You already have a ${existing.status} reservation for this item.`,
      });
    }

    // ── Create the reservation ──
    const reservationId = await reservationModel.createReservation({
      product_id:      productId,
      buyer_id:        req.user.id,
      seller_id:       product.seller_id,
      pickup_location: pickup_location.trim(),
      pickup_date:     pickup_date,
      pickup_time:     pickup_time,
      notes:           notes || null,
    });

    const reservation = await reservationModel.findById(reservationId);

    // ── Notify the seller ──
    await notify(
      product.seller_id,
      'reservation',
      'New Reservation Request',
      `${reservation.buyer_name} wants to reserve your listing: "${product.title}".`,
      `/pages/reservations.html`
    );

    return res.status(201).json(
      successResponse('Reservation request sent successfully!', { reservation })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reservations/buyer
   Protected — get all reservations where user is the buyer
───────────────────────────────────────────────────────── */
const getBuyerReservations = async (req, res, next) => {
  try {
    const reservations = await reservationModel.findByBuyer(req.user.id);
    return res.status(200).json(
      successResponse('Buyer reservations fetched.', { reservations })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reservations/seller
   Protected — get all reservations where user is the seller
───────────────────────────────────────────────────────── */
const getSellerReservations = async (req, res, next) => {
  try {
    const reservations = await reservationModel.findBySeller(req.user.id);
    return res.status(200).json(
      successResponse('Seller reservations fetched.', { reservations })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reservations/:id
   Protected — get a single reservation (buyer or seller only)
───────────────────────────────────────────────────────── */
const getReservationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation ID.' });
    }

    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    // Only buyer or seller can view the reservation
    if (reservation.buyer_id !== req.user.id && reservation.seller_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    return res.status(200).json(
      successResponse('Reservation fetched.', { reservation })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/reservations/:id/confirm
   Protected (seller only) — confirm a pending reservation
   Sends confirmation email to buyer
───────────────────────────────────────────────────────── */
const confirmReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation ID.' });
    }

    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    // Only the seller can confirm
    if (reservation.seller_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the seller can confirm a reservation.' });
    }

    if (reservation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm a reservation with status "${reservation.status}".`,
      });
    }

    await reservationModel.updateStatus(parseInt(id), 'confirmed');

    // ── Send confirmation email to buyer ──
    try {
      const html = reservationConfirmationTemplate({
        buyerName:       reservation.buyer_name,
        sellerName:      reservation.seller_name,
        productTitle:    reservation.product_title,
        pickupLocation:  reservation.pickup_location,
        pickupDate:      formatDate(reservation.pickup_date),
        pickupTime:      formatTime(reservation.pickup_time),
      });
      await sendEmail({
        to:      reservation.buyer_email,
        subject: `Your reservation for "${reservation.product_title}" is confirmed!`,
        html,
      });
    } catch (emailErr) {
      console.error('Confirmation email failed:', emailErr.message);
    }

    // ── Notify the buyer in-app ──
    await notify(
      reservation.buyer_id,
      'reservation',
      'Reservation Confirmed!',
      `${reservation.seller_name} confirmed your pickup for "${reservation.product_title}".`,
      `/pages/reservations.html`
    );

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(
      successResponse('Reservation confirmed successfully.', { reservation: updated })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/reservations/:id/complete
   Protected (seller only) — mark reservation as completed
   Creates a transaction record automatically
───────────────────────────────────────────────────────── */
const completeReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation ID.' });
    }

    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    // Only the seller can mark as complete
    if (reservation.seller_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the seller can mark a reservation as completed.',
      });
    }

    if (reservation.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Only confirmed reservations can be marked as completed.',
      });
    }

    await reservationModel.updateStatus(parseInt(id), 'completed');

    // ── Create transaction record ──
    const txTypeMap = {
      sell:     'sale',
      rent:     'rent',
      exchange: 'exchange',
      donate:   'donation',
    };

    const transactionType = txTypeMap[reservation.product_listing_type] || 'sale';

    await pool.query(
      `INSERT INTO transactions
         (reservation_id, product_id, buyer_id, seller_id, transaction_type, amount, status)
       VALUES (?, ?, ?, ?, ?, ?, 'completed')`,
      [
        reservation.id,
        reservation.product_id,
        reservation.buyer_id,
        reservation.seller_id,
        transactionType,
        reservation.product_price || 0,
      ]
    );

    // ── Mark product as unavailable once sold ──
    await pool.query(
      `UPDATE products SET is_available = 0 WHERE id = ?`,
      [reservation.product_id]
    );

    // ── Notify buyer ──
    await notify(
      reservation.buyer_id,
      'reservation',
      'Exchange Complete!',
      `Your pickup for "${reservation.product_title}" has been marked as completed.`,
      `/pages/transactions.html`
    );

    // ── Notify seller ──
    await notify(
      reservation.seller_id,
      'reservation',
      'Transaction Recorded',
      `Your sale of "${reservation.product_title}" has been recorded in your transaction history.`,
      `/pages/transactions.html`
    );

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(
      successResponse('Reservation marked as completed. Transaction recorded.', {
        reservation: updated,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/reservations/:id/cancel
   Protected — buyer or seller can cancel
   Rules:
     - Buyer: can cancel pending reservations anytime
     - Seller: can cancel pending or confirmed reservations
     - Completed reservations cannot be cancelled
───────────────────────────────────────────────────────── */
const cancelReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation ID.' });
    }

    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const isBuyer  = reservation.buyer_id  === req.user.id;
    const isSeller = reservation.seller_id === req.user.id;

    if (!isBuyer && !isSeller) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (reservation.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Completed reservations cannot be cancelled.',
      });
    }

    if (reservation.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'This reservation is already cancelled.',
      });
    }

    // Buyers can only cancel pending, not confirmed reservations
    if (isBuyer && !isSeller && reservation.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'You cannot cancel a confirmed reservation. Please contact the seller.',
      });
    }

    await reservationModel.updateStatus(parseInt(id), 'cancelled');

    // ── Re-mark product as available if it was made unavailable ──
    await pool.query(
      `UPDATE products SET is_available = 1
       WHERE id = ? AND is_available = 0`,
      [reservation.product_id]
    );

    // ── Notify the other party ──
    const cancelledBy = isBuyer ? 'buyer' : 'seller';
    const notifyUserId = isBuyer ? reservation.seller_id : reservation.buyer_id;
    const notifyName   = isBuyer ? reservation.buyer_name : reservation.seller_name;

    await notify(
      notifyUserId,
      'reservation',
      'Reservation Cancelled',
      `${notifyName} cancelled the reservation for "${reservation.product_title}".`,
      `/pages/reservations.html`
    );

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(
      successResponse('Reservation cancelled.', { reservation: updated })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/reservations/:id/pickup
   Protected (seller only) — update pickup details
───────────────────────────────────────────────────────── */
const updatePickupDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation ID.' });
    }

    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    if (reservation.seller_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the seller can update pickup details.',
      });
    }

    if (!['pending', 'confirmed'].includes(reservation.status)) {
      return res.status(400).json({
        success: false,
        message: 'Pickup details can only be updated for pending or confirmed reservations.',
      });
    }

    const { pickup_location, pickup_date, pickup_time, notes } = req.body;

    if (pickup_date) {
      const pDate = new Date(pickup_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (pDate < today) {
        return res.status(400).json({
          success: false,
          message: 'Pickup date cannot be in the past.',
        });
      }
    }

    await reservationModel.updatePickupDetails(parseInt(id), {
      pickup_location,
      pickup_date,
      pickup_time,
      notes,
    });

    // ── Notify buyer about the change ──
    await notify(
      reservation.buyer_id,
      'reservation',
      'Pickup Details Updated',
      `The seller updated the pickup details for "${reservation.product_title}". Please check your reservations.`,
      `/pages/reservations.html`
    );

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(
      successResponse('Pickup details updated.', { reservation: updated })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reservations/stats
   Protected — reservation counts by status for dashboard
───────────────────────────────────────────────────────── */
const getReservationStats = async (req, res, next) => {
  try {
    const stats = await reservationModel.getReservationStats(req.user.id);
    return res.status(200).json(
      successResponse('Reservation stats fetched.', { stats })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReservation,
  getBuyerReservations,
  getSellerReservations,
  getReservationById,
  confirmReservation,
  completeReservation,
  cancelReservation,
  updatePickupDetails,
  getReservationStats,
};