const donationModel     = require('../models/donationModel');
const reservationModel  = require('../models/reservationModel');
const notificationModel = require('../models/notificationModel');
const { pool }          = require('../config/db');
const { successResponse, paginate, sanitizeString } = require('../utils/helpers');
const { validatePagination } = require('../utils/validators');

const notify = async (userId, type, title, message, link = null) => {
  try { await notificationModel.createNotification({ userId, type, title, message, link }); } catch {}
};

const getAvailableDonations = async (req, res, next) => {
  try {
    const { category, page, limit }         = req.query;
    const { page: cp, limit: pp }           = validatePagination(page, limit);
    const { offset }                        = paginate(cp, pp, 0);

    let categoryId = null;
    if (category) {
      const [cats] = await pool.query(`SELECT id FROM categories WHERE id=? OR slug=? LIMIT 1`, [parseInt(category) || 0, category]);
      if (cats.length > 0) categoryId = cats[0].id;
    }

    const { donations, total } = await donationModel.getAvailableDonations({
      category_id: categoryId, limit: pp, offset, viewer_user_id: req.user?.id || null,
    });

    return res.status(200).json(successResponse('Donations.', {
      donations,
      pagination: { currentPage: cp, perPage: pp, totalCount: total, totalPages: Math.ceil(total / pp) },
    }));
  } catch (error) { next(error); }
};

const claimDonation = async (req, res, next) => {
  try {
    const { product_id, pickup_location, pickup_date, pickup_time, notes } = req.body;
    if (!product_id || isNaN(parseInt(product_id))) return res.status(400).json({ success: false, message: 'product_id required.' });

    const productId = parseInt(product_id);
    const [pRows]   = await pool.query(`SELECT id, title, seller_id, listing_type, is_available FROM products WHERE id=? LIMIT 1`, [productId]);
    if (pRows.length === 0) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (pRows[0].listing_type !== 'donate') return res.status(400).json({ success: false, message: 'Not a donation listing.' });
    if (!pRows[0].is_available) return res.status(400).json({ success: false, message: 'Item no longer available.' });
    if (pRows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot claim your own donation.' });

    const alreadyClaimed = await donationModel.hasActiveClaim(req.user.id, productId);
    if (alreadyClaimed) return res.status(409).json({ success: false, message: 'You have already claimed this item.' });

    const reservationId = await reservationModel.createReservation({
      product_id: productId, buyer_id: req.user.id, seller_id: pRows[0].seller_id,
      pickup_location: pickup_location ? sanitizeString(pickup_location) : 'To be arranged — message the donor',
      pickup_date: pickup_date || null, pickup_time: pickup_time || null, notes: notes || null,
    });

    const reservation = await reservationModel.findById(reservationId);
    await notify(pRows[0].seller_id, 'reservation', 'New Donation Claim!',
      `${req.user.name} wants to claim your donation: "${pRows[0].title}".`, '/pages/reservations.html');

    return res.status(201).json(successResponse('Item claimed! The donor will be notified.', { reservation }));
  } catch (error) { next(error); }
};

const getGivenDonations    = async (req, res, next) => { try { const donations = await donationModel.getDonationsGiven(req.user.id); return res.status(200).json(successResponse('Given donations.', { donations })); } catch (error) { next(error); } };
const getReceivedDonations = async (req, res, next) => { try { const donations = await donationModel.getDonationsReceived(req.user.id); return res.status(200).json(successResponse('Received donations.', { donations })); } catch (error) { next(error); } };
const getDonationStats     = async (req, res, next) => { try { const stats = await donationModel.getDonationStats(req.user.id); return res.status(200).json(successResponse('Stats.', { stats })); } catch (error) { next(error); } };
const getTopDonors         = async (req, res, next) => { try { const limit = Math.min(20, parseInt(req.query.limit) || 10); const donors = await donationModel.getTopDonors(limit); return res.status(200).json(successResponse('Top donors.', { donors })); } catch (error) { next(error); } };
const checkClaimStatus     = async (req, res, next) => { try { const { productId } = req.params; if (!productId || isNaN(productId)) return res.status(400).json({ success: false, message: 'Invalid ID.' }); const claim = await donationModel.getExistingClaim(req.user.id, parseInt(productId)); return res.status(200).json(successResponse('Claim status.', { has_claimed: !!claim, claim_status: claim?.status || null, reservation_id: claim?.id || null })); } catch (error) { next(error); } };

module.exports = { getAvailableDonations, claimDonation, getGivenDonations, getReceivedDonations, getDonationStats, getTopDonors, checkClaimStatus };