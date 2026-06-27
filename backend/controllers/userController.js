const userModel    = require('../models/userModel');
const { pool }     = require('../config/db');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { successResponse, createError, sanitizeString } = require('../utils/helpers');
const { isValidPhone } = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   GET /api/users/profile
   Protected — returns the authenticated user's full profile
   with stats and their active listings
───────────────────────────────────────────────────────── */
const getProfile = async (req, res, next) => {
  try {
    const user  = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const stats = await userModel.getUserStats(req.user.id);

    // Fetch this user's active listings with primary image
    const [listings] = await pool.query(
      `SELECT
         p.id, p.title, p.price, p.listing_type, p.condition_type,
         p.is_available, p.views, p.created_at,
         c.name  AS category_name,
         pi.image_url AS primary_image,
         ROUND(AVG(r.rating), 1) AS avg_rating,
         COUNT(DISTINCT r.id)   AS review_count
       FROM products p
       LEFT JOIN categories    c  ON p.category_id  = c.id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       LEFT JOIN reviews        r  ON r.product_id  = p.id
       WHERE p.seller_id = ?
       GROUP BY p.id, c.name, pi.image_url
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );

    // Seller rating aggregated across all their products
    const [ratingRows] = await pool.query(
      `SELECT ROUND(AVG(r.rating), 1) AS seller_rating,
              COUNT(r.id)             AS total_reviews
       FROM reviews r
       WHERE r.seller_id = ?`,
      [req.user.id]
    );

    return res.status(200).json(
      successResponse('Profile fetched successfully.', {
        user,
        stats,
        listings,
        seller_rating:  ratingRows[0]?.seller_rating  || null,
        total_reviews:  ratingRows[0]?.total_reviews   || 0,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/users/:id/public
   Public — returns another user's public profile
   (name, college, listings, rating — no private fields)
───────────────────────────────────────────────────────── */
const getPublicProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [userRows] = await pool.query(
      `SELECT id, name, college, avatar_url, bio, created_at
       FROM users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = userRows[0];

    // Active listings
    const [listings] = await pool.query(
      `SELECT
         p.id, p.title, p.price, p.listing_type, p.condition_type,
         p.is_available, p.created_at,
         c.name AS category_name,
         pi.image_url AS primary_image
       FROM products p
       LEFT JOIN categories     c  ON p.category_id = c.id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE p.seller_id = ? AND p.is_available = 1
       ORDER BY p.created_at DESC
       LIMIT 20`,
      [id]
    );

    // Seller rating
    const [ratingRows] = await pool.query(
      `SELECT ROUND(AVG(r.rating), 1) AS seller_rating,
              COUNT(r.id)             AS total_reviews
       FROM reviews r
       WHERE r.seller_id = ?`,
      [id]
    );

    const stats = await userModel.getUserStats(id);

    return res.status(200).json(
      successResponse('Public profile fetched.', {
        user,
        stats,
        listings,
        seller_rating: ratingRows[0]?.seller_rating || null,
        total_reviews: ratingRows[0]?.total_reviews  || 0,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PUT /api/users/profile
   Protected — updates name, college, phone, bio
───────────────────────────────────────────────────────── */
const updateProfile = async (req, res, next) => {
  try {
    const { name, college, phone, bio } = req.body;

    // At least one field must be provided
    if (!name && !college && !phone && bio === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one field to update.',
      });
    }

    if (name && name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }

    if (name && name.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'Name must not exceed 100 characters.' });
    }

    if (phone && !isValidPhone(phone.trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    if (bio && bio.length > 500) {
      return res.status(400).json({ success: false, message: 'Bio must not exceed 500 characters.' });
    }

    const updated = await userModel.updateProfile(req.user.id, {
      name:    name    ? sanitizeString(name)    : null,
      college: college ? sanitizeString(college) : null,
      phone:   phone   ? phone.trim()            : null,
      bio:     bio !== undefined ? bio.trim()    : null,
    });

    if (!updated) {
      return res.status(400).json({ success: false, message: 'No changes were saved.' });
    }

    const user  = await userModel.findById(req.user.id);
    const stats = await userModel.getUserStats(req.user.id);

    return res.status(200).json(
      successResponse('Profile updated successfully.', { user, stats })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/users/avatar
   Protected — uploads a new avatar to Cloudinary
   Replaces old avatar if one already exists
───────────────────────────────────────────────────────── */
const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image to upload.' });
    }

    // Delete old avatar from Cloudinary if it exists
    const currentUser = await userModel.findById(req.user.id);
    if (currentUser?.avatar_url) {
      // Extract public_id from the old Cloudinary URL
      // URL format: https://res.cloudinary.com/<cloud>/image/upload/v<ver>/<folder>/<public_id>.<ext>
      try {
        const urlParts = currentUser.avatar_url.split('/');
        const fileWithExt = urlParts[urlParts.length - 1];
        const folderSegment = urlParts[urlParts.length - 2];
        const parentSegment = urlParts[urlParts.length - 3];
        const publicId = `${parentSegment}/${folderSegment}/${fileWithExt.split('.')[0]}`;
        await deleteFromCloudinary(publicId);
      } catch {
        // Non-fatal — continue even if old image deletion fails
      }
    }

    // Upload new avatar to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, 'avatars');

    // Save the new URL to the database
    await userModel.updateAvatar(req.user.id, result.secure_url);

    const user = await userModel.findById(req.user.id);

    return res.status(200).json(
      successResponse('Avatar updated successfully.', {
        avatar_url: result.secure_url,
        user,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/users/avatar
   Protected — removes avatar and resets to null
───────────────────────────────────────────────────────── */
const removeAvatar = async (req, res, next) => {
  try {
    const currentUser = await userModel.findById(req.user.id);

    if (!currentUser?.avatar_url) {
      return res.status(400).json({ success: false, message: 'No avatar to remove.' });
    }

    // Delete from Cloudinary
    try {
      const urlParts      = currentUser.avatar_url.split('/');
      const fileWithExt   = urlParts[urlParts.length - 1];
      const folderSegment = urlParts[urlParts.length - 2];
      const parentSegment = urlParts[urlParts.length - 3];
      const publicId      = `${parentSegment}/${folderSegment}/${fileWithExt.split('.')[0]}`;
      await deleteFromCloudinary(publicId);
    } catch {
      // Non-fatal
    }

    await userModel.updateAvatar(req.user.id, null);

    return res.status(200).json(
      successResponse('Avatar removed successfully.', { avatar_url: null })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/users/account
   Protected — soft-deletes the authenticated user's account
   Requires password confirmation for security
───────────────────────────────────────────────────────── */
const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, message: 'Please provide your password to confirm account deletion.' });
    }

    const bcrypt   = require('bcryptjs');
    const fullUser = await userModel.findByEmail(req.user.email);
    if (!fullUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(password, fullUser.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password. Account was not deleted.' });
    }

    await userModel.deactivateUser(req.user.id);

    return res.status(200).json(
      successResponse('Your account has been deactivated. We are sorry to see you go.')
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/users/wishlist-ids
   Protected — returns just the product IDs in the user's
   wishlist so the frontend can mark cards as wishlisted
───────────────────────────────────────────────────────── */
const getWishlistIds = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT product_id FROM wishlist WHERE user_id = ?`,
      [req.user.id]
    );
    const ids = rows.map(r => r.product_id);
    return res.status(200).json(successResponse('Wishlist IDs fetched.', { ids }));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  getPublicProfile,
  updateProfile,
  updateAvatar,
  removeAvatar,
  deleteAccount,
  getWishlistIds,
};