const reservationModel  = require('../models/reservationModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { sendEmail }     = require('../config/nodemailer');
const { reservationConfirmationTemplate } = require('../utils/emailTemplates');
const { successResponse, sanitizeString, formatDate, formatTime } = require('../utils/helpers');
const { validateRequiredFields } = require('../utils/validators');

const notify = async (userId, type, title, message, link = null) => {
  try { await notificationModel.createNotification({ userId, type, title, message, link }); } catch {}
};

const createReservation = async (req, res, next) => {
  try {
    const { product_id, seller_id, pickup_location, pickup_date, pickup_time, notes } = req.body;
    const missing = validateRequiredFields(req.body, ['product_id', 'seller_id', 'pickup_location', 'pickup_date', 'pickup_time']);
    if (missing) return res.status(400).json({ success: false, message: missing });

    const productId = parseInt(product_id);
    const [pRows]   = await pool.query(`SELECT id, title, seller_id, is_available FROM products WHERE id=? LIMIT 1`, [productId]);
    if (pRows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
    if (!pRows[0].is_available) return res.status(400).json({ success: false, message: 'This item is no longer available.' });
    if (pRows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot reserve your own listing.' });

    const pickupDate = new Date(pickup_date);
    const today      = new Date(); today.setHours(0,0,0,0);
    if (pickupDate < today) return res.status(400).json({ success: false, message: 'Pickup date must be today or in the future.' });

    const existing = await reservationModel.findActiveReservation(req.user.id, productId);
    if (existing) return res.status(409).json({ success: false, message: `You already have a ${existing.status} reservation for this item.` });

    const reservationId = await reservationModel.createReservation({
      product_id: productId, buyer_id: req.user.id, seller_id: pRows[0].seller_id,
      pickup_location: sanitizeString(pickup_location), pickup_date, pickup_time, notes: notes || null,
    });

    const reservation = await reservationModel.findById(reservationId);
    await notify(pRows[0].seller_id, 'reservation', 'New Reservation Request',
      `${reservation.buyer_name} wants to reserve "${pRows[0].title}".`, '/pages/reservations.html');

    return res.status(201).json(successResponse('Reservation request sent!', { reservation }));
  } catch (error) { next(error); }
};

const getBuyerReservations = async (req, res, next) => {
  try {
    const reservations = await reservationModel.findByBuyer(req.user.id);
    return res.status(200).json(successResponse('Buyer reservations.', { reservations }));
  } catch (error) { next(error); }
};

const getSellerReservations = async (req, res, next) => {
  try {
    const reservations = await reservationModel.findBySeller(req.user.id);
    return res.status(200).json(successResponse('Seller reservations.', { reservations }));
  } catch (error) { next(error); }
};

const getReservationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) return res.status(404).json({ success: false, message: 'Not found.' });
    if (reservation.buyer_id !== req.user.id && reservation.seller_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    return res.status(200).json(successResponse('Reservation.', { reservation }));
  } catch (error) { next(error); }
};

const confirmReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) return res.status(404).json({ success: false, message: 'Not found.' });
    if (reservation.seller_id !== req.user.id) return res.status(403).json({ success: false, message: 'Only seller can confirm.' });
    if (reservation.status !== 'pending') return res.status(400).json({ success: false, message: `Cannot confirm a ${reservation.status} reservation.` });

    await reservationModel.updateStatus(parseInt(id), 'confirmed');

    try {
      await sendEmail({
        to: reservation.buyer_email,
        subject: `Reservation confirmed for "${reservation.product_title}"`,
        html: reservationConfirmationTemplate({
          buyerName: reservation.buyer_name, sellerName: reservation.seller_name,
          productTitle: reservation.product_title, pickupLocation: reservation.pickup_location,
          pickupDate: formatDate(reservation.pickup_date), pickupTime: formatTime(reservation.pickup_time),
        }),
      });
    } catch {}

    await notify(reservation.buyer_id, 'reservation', 'Reservation Confirmed!',
      `${reservation.seller_name} confirmed your pickup for "${reservation.product_title}".`, '/pages/reservations.html');

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(successResponse('Reservation confirmed.', { reservation: updated }));
  } catch (error) { next(error); }
};

const completeReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) return res.status(404).json({ success: false, message: 'Not found.' });
    if (reservation.seller_id !== req.user.id) return res.status(403).json({ success: false, message: 'Only seller can complete.' });
    if (reservation.status !== 'confirmed') return res.status(400).json({ success: false, message: 'Only confirmed reservations can be completed.' });

    await reservationModel.updateStatus(parseInt(id), 'completed');

    const typeMap = { sell:'sale', rent:'rent', exchange:'exchange', donate:'donation' };
    await pool.query(
      `INSERT INTO transactions (reservation_id, product_id, buyer_id, seller_id, transaction_type, amount, status) VALUES (?,?,?,?,?,?,'completed')`,
      [reservation.id, reservation.product_id, reservation.buyer_id, reservation.seller_id,
       typeMap[reservation.product_listing_type] || 'sale', reservation.product_price || 0]
    );
    await pool.query(`UPDATE products SET is_available=0 WHERE id=?`, [reservation.product_id]);

    await notify(reservation.buyer_id,  'reservation', 'Exchange Complete!', `Your pickup for "${reservation.product_title}" is complete.`, '/pages/transactions.html');
    await notify(reservation.seller_id, 'reservation', 'Transaction Recorded', `Sale of "${reservation.product_title}" recorded.`, '/pages/transactions.html');

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(successResponse('Reservation completed.', { reservation: updated }));
  } catch (error) { next(error); }
};

const cancelReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) return res.status(404).json({ success: false, message: 'Not found.' });

    const isBuyer  = reservation.buyer_id  === req.user.id;
    const isSeller = reservation.seller_id === req.user.id;
    if (!isBuyer && !isSeller) return res.status(403).json({ success: false, message: 'Access denied.' });
    if (reservation.status === 'completed') return res.status(400).json({ success: false, message: 'Completed reservations cannot be cancelled.' });
    if (reservation.status === 'cancelled') return res.status(400).json({ success: false, message: 'Already cancelled.' });
    if (isBuyer && !isSeller && reservation.status === 'confirmed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a confirmed reservation. Contact the seller.' });
    }

    await reservationModel.updateStatus(parseInt(id), 'cancelled');
    await pool.query(`UPDATE products SET is_available=1 WHERE id=? AND is_available=0`, [reservation.product_id]);

    const notifyId   = isBuyer ? reservation.seller_id : reservation.buyer_id;
    const notifyName = isBuyer ? reservation.buyer_name : reservation.seller_name;
    await notify(notifyId, 'reservation', 'Reservation Cancelled', `${notifyName} cancelled the reservation for "${reservation.product_title}".`, '/pages/reservations.html');

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(successResponse('Reservation cancelled.', { reservation: updated }));
  } catch (error) { next(error); }
};

const updatePickupDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reservation = await reservationModel.findById(parseInt(id));
    if (!reservation) return res.status(404).json({ success: false, message: 'Not found.' });
    if (reservation.seller_id !== req.user.id) return res.status(403).json({ success: false, message: 'Only seller can update pickup.' });
    if (!['pending','confirmed'].includes(reservation.status)) {
      return res.status(400).json({ success: false, message: 'Cannot update pickup for this reservation.' });
    }

    const { pickup_location, pickup_date, pickup_time, notes } = req.body;
    await reservationModel.updatePickupDetails(parseInt(id), { pickup_location, pickup_date, pickup_time, notes });
    await notify(reservation.buyer_id, 'reservation', 'Pickup Details Updated', `Pickup details for "${reservation.product_title}" updated.`, '/pages/reservations.html');

    const updated = await reservationModel.findById(parseInt(id));
    return res.status(200).json(successResponse('Pickup details updated.', { reservation: updated }));
  } catch (error) { next(error); }
};

const getReservationStats = async (req, res, next) => {
  try {
    const stats = await reservationModel.getReservationStats(req.user.id);
    return res.status(200).json(successResponse('Stats.', { stats }));
  } catch (error) { next(error); }
};

module.exports = {
  createReservation, getBuyerReservations, getSellerReservations, getReservationById,
  confirmReservation, completeReservation, cancelReservation, updatePickupDetails, getReservationStats,
};