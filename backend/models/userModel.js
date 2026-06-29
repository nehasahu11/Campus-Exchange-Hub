const { pool }   = require('../config/db');
const bcrypt     = require('bcryptjs');
const { generateOTP } = require('../utils/helpers');

const createUser = async ({ name, email, password, student_id, college, phone }) => {
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, student_id, college, phone)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, email, hash, student_id, college, phone || null]
  );
  return result.insertId;
};

const findByEmail = async (email) => {
  const [rows] = await pool.query(
    `SELECT * FROM users WHERE email = ? AND is_active = 1 LIMIT 1`,
    [email]
  );
  return rows[0] || null;
};

const findById = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, name, email, student_id, college, phone, avatar_url, bio, is_active, created_at
     FROM users WHERE id = ? AND is_active = 1 LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

const updatePassword = async (userId, newPassword) => {
  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query(
    `UPDATE users SET password_hash = ? WHERE id = ?`,
    [hash, userId]
  );
};

const createPasswordReset = async (userId) => {
  const otp       = generateOTP();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await pool.query(
    `INSERT INTO password_resets (user_id, otp, expires_at) VALUES (?, ?, ?)`,
    [userId, otp, expiresAt]
  );
  return otp;
};

const findValidOTP = async (userId, otp) => {
  const [rows] = await pool.query(
    `SELECT id FROM password_resets
     WHERE user_id = ? AND otp = ? AND is_used = 0 AND expires_at > NOW()
     LIMIT 1`,
    [userId, otp]
  );
  return rows[0] || null;
};

const markOTPUsed = async (id) => {
  await pool.query(
    `UPDATE password_resets SET is_used = 1 WHERE id = ?`,
    [id]
  );
};

module.exports = {
  createUser, findByEmail, findById, updatePassword,
  createPasswordReset, findValidOTP, markOTPUsed,
};