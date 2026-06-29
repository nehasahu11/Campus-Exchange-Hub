const { pool }             = require('../config/db');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { successResponse }  = require('../utils/helpers');
const bcrypt               = require('bcryptjs');

const getProfile = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.student_id, u.college, u.avatar_url, u.phone, u.bio, u.created_at,
             (SELECT COUNT(*) FROM products   WHERE seller_id=u.id AND is_available=1) AS active_listings,
             (SELECT COUNT(*) FROM transactions WHERE buyer_id=u.id OR seller_id=u.id) AS completed_trades,
             (SELECT COUNT(*) FROM wishlist   WHERE user_id=u.id)  AS wishlist_count,
             (SELECT COUNT(*) FROM reviews    WHERE seller_id=u.id) AS review_count,
             (SELECT ROUND(AVG(rating),1) FROM reviews WHERE seller_id=u.id) AS avg_rating
      FROM users u WHERE u.id=? AND u.is_active=1 LIMIT 1
    `, [req.user.id]);

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.status(200).json(successResponse('Profile fetched.', { user: rows[0] }));
  } catch (error) { next(error); }
};

const getPublicProfile = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.college, u.avatar_url, u.bio, u.created_at,
             (SELECT COUNT(*) FROM products WHERE seller_id=u.id AND is_available=1) AS active_listings,
             (SELECT COUNT(*) FROM reviews  WHERE seller_id=u.id) AS review_count,
             (SELECT ROUND(AVG(rating),1) FROM reviews WHERE seller_id=u.id) AS avg_rating
      FROM users u WHERE u.id=? AND u.is_active=1 LIMIT 1
    `, [parseInt(req.params.id)]);

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.status(200).json(successResponse('Public profile fetched.', { user: rows[0] }));
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, college, phone, bio } = req.body;
    if (!name || !name.trim())    return res.status(400).json({ success: false, message: 'Name is required.' });
    if (!college || !college.trim()) return res.status(400).json({ success: false, message: 'College is required.' });

    await pool.query(
      `UPDATE users SET name=?, college=?, phone=?, bio=? WHERE id=?`,
      [name.trim(), college.trim(), phone ? phone.trim() : null, bio ? bio.trim() : null, req.user.id]
    );

    const [rows] = await pool.query(
      `SELECT id, name, email, college, phone, bio, avatar_url, student_id FROM users WHERE id=? LIMIT 1`,
      [req.user.id]
    );
    return res.status(200).json(successResponse('Profile updated.', { user: rows[0] }));
  } catch (error) { next(error); }
};

const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No image provided.' });

    const [current] = await pool.query(`SELECT avatar_url FROM users WHERE id=? LIMIT 1`, [req.user.id]);
    if (current[0]?.avatar_url) {
      try {
        const parts = current[0].avatar_url.split('/');
        const file  = parts[parts.length - 1];
        await deleteFromCloudinary(`campus-exchange/avatars/${file.split('.')[0]}`);
      } catch {}
    }

    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'campus-exchange/avatars',
      transformation: [{ width: 300, height: 300, crop: 'fill', gravity: 'face' }],
    });

    await pool.query(`UPDATE users SET avatar_url=? WHERE id=?`, [result.secure_url, req.user.id]);
    return res.status(200).json(successResponse('Avatar updated.', { avatar_url: result.secure_url }));
  } catch (error) { next(error); }
};

const removeAvatar = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT avatar_url FROM users WHERE id=? LIMIT 1`, [req.user.id]);
    if (rows[0]?.avatar_url) {
      try {
        const parts = rows[0].avatar_url.split('/');
        const file  = parts[parts.length - 1];
        await deleteFromCloudinary(`campus-exchange/avatars/${file.split('.')[0]}`);
      } catch {}
    }
    await pool.query(`UPDATE users SET avatar_url=NULL WHERE id=?`, [req.user.id]);
    return res.status(200).json(successResponse('Avatar removed.', {}));
  } catch (error) { next(error); }
};

const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ success: false, message: 'Password is required.' });

    const [rows] = await pool.query(`SELECT password_hash FROM users WHERE id=? LIMIT 1`, [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });

    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) return res.status(401).json({ success: false, message: 'Incorrect password.' });

    await pool.query(`UPDATE users SET is_active=0 WHERE id=?`, [req.user.id]);
    return res.status(200).json(successResponse('Account deleted.', {}));
  } catch (error) { next(error); }
};

const getWishlistIds = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT product_id FROM wishlist WHERE user_id=?`, [req.user.id]);
    return res.status(200).json(successResponse('Wishlist IDs.', { ids: rows.map(r => r.product_id) }));
  } catch (error) { next(error); }
};

module.exports = { getProfile, getPublicProfile, updateProfile, updateAvatar, removeAvatar, deleteAccount, getWishlistIds };