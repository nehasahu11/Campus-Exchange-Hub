const { pool } = require('../config/db');

/**
 * Create a new user record.
 * @returns {number} insertId of the new user
 */
const createUser = async ({ name, email, student_id, college, password_hash, phone }) => {
  const [result] = await pool.query(
    `INSERT INTO users (name, email, student_id, college, password_hash, phone)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, email.toLowerCase().trim(), student_id.trim(), college.trim(), password_hash, phone || null]
  );
  return result.insertId;
};

/**
 * Find a user by email (case-insensitive).
 * Returns full row including password_hash for auth comparison.
 */
const findByEmail = async (email) => {
  const [rows] = await pool.query(
    `SELECT id, name, email, student_id, college, password_hash,
            avatar_url, phone, bio, is_active, created_at
     FROM users
     WHERE email = ? AND is_active = 1
     LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
};

/**
 * Find a user by primary key.
 * Does NOT return password_hash — safe for sending to frontend.
 */
const findById = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, name, email, student_id, college,
            avatar_url, phone, bio, is_active, created_at, updated_at
     FROM users
     WHERE id = ? AND is_active = 1
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

/**
 * Check whether an email already exists (used during registration).
 * @returns {boolean}
 */
const emailExists = async (email) => {
  const [rows] = await pool.query(
    `SELECT id FROM users WHERE email = ? LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  return rows.length > 0;
};

/**
 * Check whether a student ID already exists.
 * @returns {boolean}
 */
const studentIdExists = async (student_id) => {
  const [rows] = await pool.query(
    `SELECT id FROM users WHERE student_id = ? LIMIT 1`,
    [student_id.trim()]
  );
  return rows.length > 0;
};

/**
 * Update a user's profile fields.
 * Only updates fields that are explicitly provided.
 */
const updateProfile = async (userId, { name, college, phone, bio }) => {
  const [result] = await pool.query(
    `UPDATE users
     SET name    = COALESCE(?, name),
         college = COALESCE(?, college),
         phone   = COALESCE(?, phone),
         bio     = COALESCE(?, bio)
     WHERE id = ?`,
    [name || null, college || null, phone || null, bio || null, userId]
  );
  return result.affectedRows > 0;
};

/**
 * Update a user's avatar URL and Cloudinary public_id.
 */
const updateAvatar = async (userId, avatarUrl) => {
  const [result] = await pool.query(
    `UPDATE users SET avatar_url = ? WHERE id = ?`,
    [avatarUrl, userId]
  );
  return result.affectedRows > 0;
};

/**
 * Update a user's password hash (after successful OTP reset).
 */
const updatePassword = async (userId, newPasswordHash) => {
  const [result] = await pool.query(
    `UPDATE users SET password_hash = ? WHERE id = ?`,
    [newPasswordHash, userId]
  );
  return result.affectedRows > 0;
};

/**
 * Soft-delete a user account by setting is_active = 0.
 */
const deactivateUser = async (userId) => {
  const [result] = await pool.query(
    `UPDATE users SET is_active = 0 WHERE id = ?`,
    [userId]
  );
  return result.affectedRows > 0;
};

/**
 * Store a password reset OTP record.
 * Invalidates all previous unused OTPs for this user first.
 */
const createPasswordReset = async (userId, otpCode, expiresAt) => {
  // Mark any existing unused OTPs as used so only the latest is valid
  await pool.query(
    `UPDATE password_resets SET is_used = 1
     WHERE user_id = ? AND is_used = 0`,
    [userId]
  );

  const [result] = await pool.query(
    `INSERT INTO password_resets (user_id, otp_code, expires_at)
     VALUES (?, ?, ?)`,
    [userId, otpCode, expiresAt]
  );
  return result.insertId;
};

/**
 * Find a valid (unused, unexpired) OTP record for a user.
 * @returns {Object|null}
 */
const findValidOTP = async (userId, otpCode) => {
  const [rows] = await pool.query(
    `SELECT id, user_id, otp_code, expires_at, is_used
     FROM password_resets
     WHERE user_id   = ?
       AND otp_code  = ?
       AND is_used   = 0
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId, otpCode]
  );
  return rows[0] || null;
};

/**
 * Mark an OTP record as used after a successful password reset.
 */
const markOTPUsed = async (otpId) => {
  await pool.query(
    `UPDATE password_resets SET is_used = 1 WHERE id = ?`,
    [otpId]
  );
};

/**
 * Get listing count, transaction count, and wishlist count for a user.
 * Used to display profile stats.
 */
const getUserStats = async (userId) => {
  const [rows] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM products     WHERE seller_id = ? AND is_available = 1) AS active_listings,
       (SELECT COUNT(*) FROM transactions WHERE seller_id = ? OR buyer_id = ?)      AS total_transactions,
       (SELECT COUNT(*) FROM wishlist     WHERE user_id   = ?)                      AS wishlist_count`,
    [userId, userId, userId, userId]
  );
  return rows[0];
};

module.exports = {
  createUser,
  findByEmail,
  findById,
  emailExists,
  studentIdExists,
  updateProfile,
  updateAvatar,
  updatePassword,
  deactivateUser,
  createPasswordReset,
  findValidOTP,
  markOTPUsed,
  getUserStats,
};