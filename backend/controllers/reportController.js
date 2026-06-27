const reportModel  = require('../models/reportModel');
const { pool }     = require('../config/db');
const { successResponse } = require('../utils/helpers');
const { validateRequiredFields } = require('../utils/validators');

const VALID_REASONS = ['spam', 'misleading', 'prohibited', 'fraud', 'offensive', 'other'];

/* ─────────────────────────────────────────────────────────
   POST /api/reports
   Protected — submit a community report against a product or user

   Body:
     reported_product_id  {number}  — one of these two is required
     reported_user_id     {number}  — one of these two is required
     reason               {string}  — from VALID_REASONS enum
     description          {string}  — optional additional detail
───────────────────────────────────────────────────────── */
const submitReport = async (req, res, next) => {
  try {
    const {
      reported_product_id,
      reported_user_id,
      reason,
      description,
    } = req.body;

    // ── Validation ──
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Please select a reason for the report.' });
    }

    if (!VALID_REASONS.includes(reason)) {
      return res.status(400).json({ success: false, message: 'Invalid report reason.' });
    }

    // Must report either a product OR a user, not neither, not both
    const hasProduct = !!reported_product_id && !isNaN(parseInt(reported_product_id));
    const hasUser    = !!reported_user_id    && !isNaN(parseInt(reported_user_id));

    if (!hasProduct && !hasUser) {
      return res.status(400).json({
        success: false,
        message: 'A reported product or user must be specified.',
      });
    }

    if (hasProduct && hasUser) {
      return res.status(400).json({
        success: false,
        message: 'Please report a product or a user, not both at once.',
      });
    }

    if (description && description.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Description must not exceed 1000 characters.',
      });
    }

    const productId = hasProduct ? parseInt(reported_product_id) : null;
    const userId    = hasUser    ? parseInt(reported_user_id)    : null;

    // ── Cannot report yourself ──
    if (userId && userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot report yourself.',
      });
    }

    // ── Verify the reported entity exists ──
    if (productId) {
      const [rows] = await pool.query(
        `SELECT id, seller_id FROM products WHERE id = ? LIMIT 1`,
        [productId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      // Cannot report your own listing
      if (rows[0].seller_id === req.user.id) {
        return res.status(400).json({
          success: false,
          message: 'You cannot report your own listing.',
        });
      }

      // Check for duplicate product report
      const alreadyReported = await reportModel.hasAlreadyReportedProduct(
        req.user.id, productId
      );
      if (alreadyReported) {
        return res.status(409).json({
          success: false,
          message: 'You have already submitted a report for this listing. Our team is reviewing it.',
        });
      }
    }

    if (userId) {
      const [rows] = await pool.query(
        `SELECT id FROM users WHERE id = ? AND is_active = 1 LIMIT 1`,
        [userId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      // Check for duplicate user report
      const alreadyReported = await reportModel.hasAlreadyReportedUser(
        req.user.id, userId
      );
      if (alreadyReported) {
        return res.status(409).json({
          success: false,
          message: 'You have already submitted a report for this user. Our team is reviewing it.',
        });
      }
    }

    // ── Create the report ──
    const reportId = await reportModel.createReport({
      reporter_id:         req.user.id,
      reported_product_id: productId,
      reported_user_id:    userId,
      reason,
      description: description ? description.trim() : null,
    });

    const report = await reportModel.findById(reportId);

    return res.status(201).json(
      successResponse(
        'Report submitted successfully. Thank you for helping keep our community safe. Our team will review it shortly.',
        { report }
      )
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/reports/my
   Protected — reports submitted by the logged-in user
───────────────────────────────────────────────────────── */
const getMyReports = async (req, res, next) => {
  try {
    const reports = await reportModel.findByReporter(req.user.id);
    return res.status(200).json(
      successResponse('Your reports fetched.', { reports })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { submitReport, getMyReports };