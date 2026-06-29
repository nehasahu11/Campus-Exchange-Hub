const reportModel  = require('../models/reportModel');
const { pool }     = require('../config/db');
const { successResponse } = require('../utils/helpers');

const VALID_REASONS = ['spam','misleading','prohibited','fraud','offensive','other'];

const submitReport = async (req, res, next) => {
  try {
    const { reported_product_id, reported_user_id, reason, description } = req.body;

    if (!reason || !VALID_REASONS.includes(reason)) {
      return res.status(400).json({ success: false, message: 'Please select a valid reason.' });
    }

    const hasProduct = !!reported_product_id && !isNaN(parseInt(reported_product_id));
    const hasUser    = !!reported_user_id    && !isNaN(parseInt(reported_user_id));

    if (!hasProduct && !hasUser) return res.status(400).json({ success: false, message: 'Specify a product or user to report.' });
    if (hasProduct && hasUser)  return res.status(400).json({ success: false, message: 'Report a product or user, not both.' });

    const productId = hasProduct ? parseInt(reported_product_id) : null;
    const userId    = hasUser    ? parseInt(reported_user_id)    : null;

    if (userId && userId === req.user.id) return res.status(400).json({ success: false, message: 'Cannot report yourself.' });

    if (productId) {
      const [rows] = await pool.query(`SELECT id, seller_id FROM products WHERE id=? LIMIT 1`, [productId]);
      if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });
      if (rows[0].seller_id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot report your own listing.' });
      const already = await reportModel.hasAlreadyReportedProduct(req.user.id, productId);
      if (already) return res.status(409).json({ success: false, message: 'Already reported this listing.' });
    }

    if (userId) {
      const [rows] = await pool.query(`SELECT id FROM users WHERE id=? AND is_active=1 LIMIT 1`, [userId]);
      if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
      const already = await reportModel.hasAlreadyReportedUser(req.user.id, userId);
      if (already) return res.status(409).json({ success: false, message: 'Already reported this user.' });
    }

    const reportId = await reportModel.createReport({
      reporter_id: req.user.id, reported_product_id: productId, reported_user_id: userId,
      reason, description: description ? description.trim() : null,
    });

    const report = await reportModel.findById(reportId);
    return res.status(201).json(successResponse('Report submitted. Thank you for keeping our community safe.', { report }));
  } catch (error) { next(error); }
};

const getMyReports = async (req, res, next) => {
  try {
    const reports = await reportModel.findByReporter(req.user.id);
    return res.status(200).json(successResponse('My reports.', { reports }));
  } catch (error) { next(error); }
};

module.exports = { submitReport, getMyReports };