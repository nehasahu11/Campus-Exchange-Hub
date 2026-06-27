const donationModel     = require('../models/donationModel');
const reservationModel  = require('../models/reservationModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const {
  successResponse,
  paginate,
  sanitizeString,
  createError,
} = require('../utils/helpers');
const {
  validateRequiredFields,
  validatePagination,
} = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   Helper — silent notification
───────────────────────────────────────────────────────── */
const notify = async (userId, type, title, message, link = null) => {
  try {
    await notificationModel.createNotification({ userId, type, title, message, link });
  } catch (err) {
    console.error('Donation notification failed:', err.message);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations
   Public (optional auth) — browse available donations
   Query params: category, page, limit
───────────────────────────────────────────────────────── */
const getAvailableDonations = async (req, res, next) => {
  try {
    const { category, page, limit } = req.query;
    const { page: cp, limit: pp }   = validatePagination(page, limit);
    const { offset }                = paginate(cp, pp, 0);

    // Resolve category slug → id
    let categoryId = null;
    if (category) {
      const [cats] = await pool.query(
        `SELECT id, slug FROM categories WHERE id = ? OR slug = ? LIMIT 1`,
        [parseInt(category) || 0, category]
      );
      if (cats.length > 0) categoryId = cats[0].id;
    }

    const { donations, total } = await donationModel.getAvailableDonations({
      category_id:    categoryId,
      limit:          pp,
      offset,
      viewer_user_id: req.user?.id || null,
    });

    const { totalPages } = paginate(cp, pp, total);

    return res.status(200).json(
      successResponse('Available donations fetched.', {
        donations,
        pagination: {
          currentPage: cp,
          perPage:     pp,
          totalCount:  total,
          totalPages,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/donations/claim
   Protected — claim a donation item
   Creates a reservation with status='pending'
   Donor receives a notification and confirms via reservations page

   Body:
     product_id       {number}  required
     pickup_location  {string}  optional
     pickup_date      {string}  optional (YYYY-MM-DD)
     pickup_time      {string}  optional (HH:mm)
     notes            {string}  optional
───────────────────────────────────────────────────────── */
const claimDonation = async (req, res, next) => {
  try {
    const {
      product_id,
      pickup_location,
      pickup_date,
      pickup_time,
      notes,
    } = req.body;

    // ── Required field ──
    const missing = validateRequiredFields(req.body, ['product_id']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    const productId = parseInt(product_id);
    if (isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    // ── Fetch product — must be a donation listing ──
    const [productRows] = await pool.query(
      `SELECT id, title, seller_id, listing_type, is_available
       FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const product = productRows[0];

    if (product.listing_type !== 'donate') {
      return res.status(400).json({
        success: false,
        message: 'This item is not listed as a donation.',
      });
    }

    if (!product.is_available) {
      return res.status(400).json({
        success: false,
        message: 'This item is no longer available for claiming.',
      });
    }

    // ── Prevent self-claim ──
    if (product.seller_id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot claim your own donation.',
      });
    }

    // ── Prevent duplicate active claim ──
    const alreadyClaimed = await donationModel.hasActiveClaim(req.user.id, productId);
    if (alreadyClaimed) {
      return res.status(409).json({
        success: false,
        message: 'You have already claimed this item. Check your reservations page.',
      });
    }

    // ── Validate pickup date if provided ──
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

    // ── Create a reservation for the donation claim ──
    // Donations start as 'pending' — the donor confirms when ready
    const reservationId = await reservationModel.createReservation({
      product_id:      productId,
      buyer_id:        req.user.id,
      seller_id:       product.seller_id,
      pickup_location: pickup_location
        ? sanitizeString(pickup_location)
        : 'To be arranged — message the donor',
      pickup_date:     pickup_date     || null,
      pickup_time:     pickup_time     || null,
      notes:           notes           || null,
    });

    const reservation = await reservationModel.findById(reservationId);

    // ── Notify the donor ──
    await notify(
      product.seller_id,
      'reservation',
      'New Donation Claim!',
      `${req.user.name} wants to claim your donation: "${product.title}". Head to your reservations to confirm pickup.`,
      `/pages/reservations.html`
    );

    return res.status(201).json(
      successResponse(
        'Item claimed! The donor has been notified. Check your reservations for updates.',
        { reservation }
      )
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations/given
   Protected — items I've listed as donations (as the donor/seller)
───────────────────────────────────────────────────────── */
const getGivenDonations = async (req, res, next) => {
  try {
    const donations = await donationModel.getDonationsGiven(req.user.id);
    return res.status(200).json(
      successResponse('Given donations fetched.', { donations })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations/received
   Protected — donation items I've claimed or received (as buyer)
───────────────────────────────────────────────────────── */
const getReceivedDonations = async (req, res, next) => {
  try {
    const donations = await donationModel.getDonationsReceived(req.user.id);
    return res.status(200).json(
      successResponse('Received donations fetched.', { donations })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations/stats
   Protected — donation counts for the dashboard
───────────────────────────────────────────────────────── */
const getDonationStats = async (req, res, next) => {
  try {
    const stats = await donationModel.getDonationStats(req.user.id);
    return res.status(200).json(
      successResponse('Donation stats fetched.', { stats })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations/top-donors
   Public — leaderboard of top community donors
───────────────────────────────────────────────────────── */
const getTopDonors = async (req, res, next) => {
  try {
    const limit  = Math.min(20, Math.max(1, parseInt(req.query.limit) || 10));
    const donors = await donationModel.getTopDonors(limit);
    return res.status(200).json(
      successResponse('Top donors fetched.', { donors })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/donations/check/:productId
   Protected — check claim status for a specific product
   Returns: { has_claimed, claim_status, reservation_id }
───────────────────────────────────────────────────────── */
const checkClaimStatus = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!productId || isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const existingClaim = await donationModel.getExistingClaim(
      req.user.id,
      parseInt(productId)
    );

    return res.status(200).json(
      successResponse('Claim status checked.', {
        has_claimed:    !!existingClaim,
        claim_status:   existingClaim?.status   || null,
        reservation_id: existingClaim?.id       || null,
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAvailableDonations,
  claimDonation,
  getGivenDonations,
  getReceivedDonations,
  getDonationStats,
  getTopDonors,
  checkClaimStatus,
};