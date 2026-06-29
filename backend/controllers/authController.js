const bcrypt      = require('bcryptjs');
const userModel   = require('../models/userModel');
const { signToken } = require('../config/jwt');
const { sendEmail } = require('../config/nodemailer');
const { forgotPasswordTemplate } = require('../utils/emailTemplates');
const { successResponse }        = require('../utils/helpers');
const { isValidEmail, isValidPassword } = require('../utils/validators');

const register = async (req, res, next) => {
  try {
    const { name, email, password, student_id, college, phone } = req.body;

    if (!name || !email || !password || !student_id || !college) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const userId = await userModel.createUser({ name: name.trim(), email: email.toLowerCase().trim(), password, student_id: student_id.trim(), college: college.trim(), phone: phone || null });

    const user  = await userModel.findById(userId);
    const token = signToken({ id: userId });

    return res.status(201).json(
      successResponse('Account created successfully!', {
        token,
        user: { id: user.id, name: user.name, email: user.email, college: user.college, avatar_url: user.avatar_url },
      })
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await userModel.findByEmail(email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken({ id: user.id });

    return res.status(200).json(
      successResponse('Logged in successfully!', {
        token,
        user: { id: user.id, name: user.name, email: user.email, college: user.college, avatar_url: user.avatar_url },
      })
    );
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await userModel.findByEmail(email.toLowerCase().trim());

    // Always return success (don't reveal if email exists)
    if (!user) {
      return res.status(200).json(successResponse('If that email exists, you will receive an OTP.', {}));
    }

    const otp = await userModel.createPasswordReset(user.id);

    try {
      await sendEmail({
        to:      user.email,
        subject: 'Your Campus Exchange Hub Password Reset OTP',
        html:    forgotPasswordTemplate({ name: user.name, otp }),
      });
    } catch (emailErr) {
      console.error('OTP email failed:', emailErr.message);
    }

    return res.status(200).json(
      successResponse('OTP sent to your email address.', {
        userId: user.id,
        ...(process.env.NODE_ENV === 'development' && { otp }),
      })
    );
  } catch (error) {
    next(error);
  }
};

const verifyOTP = async (req, res, next) => {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp) return res.status(400).json({ success: false, message: 'User ID and OTP are required.' });

    const record = await userModel.findValidOTP(parseInt(userId), otp);
    if (!record) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    await userModel.markOTPUsed(record.id);

    return res.status(200).json(
      successResponse('OTP verified.', { userId, verified: true })
    );
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ success: false, message: 'User ID and new password are required.' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    await userModel.updatePassword(parseInt(userId), newPassword);

    return res.status(200).json(successResponse('Password updated successfully.', {}));
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.status(200).json(successResponse('User fetched.', { user }));
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Both passwords are required.' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
    }

    const { pool } = require('../config/db');
    const [rows]   = await pool.query(
      `SELECT password_hash FROM users WHERE id=? LIMIT 1`,
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });

    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) return res.status(401).json({ success: false, message: 'Current password is incorrect.' });

    await userModel.updatePassword(req.user.id, newPassword);
    return res.status(200).json(successResponse('Password changed successfully.', {}));
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, forgotPassword, verifyOTP, resetPassword, getMe, changePassword };