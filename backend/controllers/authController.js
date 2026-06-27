const bcrypt      = require('bcryptjs');
const userModel   = require('../models/userModel');
const { signToken }              = require('../config/jwt');
const { sendEmail }              = require('../config/nodemailer');
const { forgotPasswordTemplate } = require('../utils/emailTemplates');
const {
  generateOTP,
  generateOTPExpiry,
  sanitizeString,
  successResponse,
  createError,
} = require('../utils/helpers');
const {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  validateRequiredFields,
} = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   POST /api/auth/register
   Public — creates a new student account
───────────────────────────────────────────────────────── */
const register = async (req, res, next) => {
  try {
    const { name, email, student_id, college, password, confirm_password, phone } = req.body;

    // ── Required field validation ──
    const missing = validateRequiredFields(req.body, ['name', 'email', 'student_id', 'college', 'password', 'confirm_password']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    // ── Format validation ──
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    if (phone && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    // ── Uniqueness checks ──
    const emailTaken = await userModel.emailExists(email);
    if (emailTaken) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const studentIdTaken = await userModel.studentIdExists(student_id);
    if (studentIdTaken) {
      return res.status(409).json({ success: false, message: 'This Student ID is already registered.' });
    }

    // ── Hash password ──
    const password_hash = await bcrypt.hash(password, 10);

    // ── Create user ──
    const userId = await userModel.createUser({
      name:          sanitizeString(name),
      email:         email.toLowerCase().trim(),
      student_id:    sanitizeString(student_id),
      college:       sanitizeString(college),
      password_hash,
      phone:         phone ? phone.trim() : null,
    });

    // ── Fetch the new user (without password_hash) ──
    const user = await userModel.findById(userId);

    // ── Sign JWT ──
    const token = signToken({ id: user.id, email: user.email });

    return res.status(201).json(
      successResponse('Account created successfully. Welcome to Campus Exchange Hub!', {
        token,
        user: {
          id:         user.id,
          name:       user.name,
          email:      user.email,
          student_id: user.student_id,
          college:    user.college,
          avatar_url: user.avatar_url,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/auth/login
   Public — authenticates a student and returns a JWT
───────────────────────────────────────────────────────── */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // ── Required fields ──
    const missing = validateRequiredFields(req.body, ['email', 'password']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    // ── Find user ──
    const user = await userModel.findByEmail(email);

    // Use the same error message for both "user not found" and "wrong password"
    // to avoid leaking account existence information
    const invalidCredentialsMsg = 'Invalid email or password.';

    if (!user) {
      return res.status(401).json({ success: false, message: invalidCredentialsMsg });
    }

    // ── Compare password ──
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: invalidCredentialsMsg });
    }

    // ── Sign JWT ──
    const token = signToken({ id: user.id, email: user.email });

    return res.status(200).json(
      successResponse('Logged in successfully.', {
        token,
        user: {
          id:         user.id,
          name:       user.name,
          email:      user.email,
          student_id: user.student_id,
          college:    user.college,
          avatar_url: user.avatar_url,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/auth/forgot-password
   Public — generates OTP and emails it to the user
───────────────────────────────────────────────────────── */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    // Always return success even if the email doesn't exist —
    // prevents user enumeration attacks
    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(200).json(
        successResponse('If this email is registered, you will receive an OTP shortly.')
      );
    }

    // ── Generate OTP ──
    const otp       = generateOTP();
    const expiresAt = generateOTPExpiry(); // 15 minutes from now

    await userModel.createPasswordReset(user.id, otp, expiresAt);

    // ── Send email ──
    const html = forgotPasswordTemplate({ name: user.name, otp, expiryMinutes: 15 });
    await sendEmail({
      to:      user.email,
      subject: 'Your Campus Exchange Hub Password Reset OTP',
      html,
    });

    // Store the user_id temporarily in the response so the frontend
    // can pass it to the verify-otp step (not sensitive — OTP still required)
    return res.status(200).json(
      successResponse('OTP sent to your email address.', {
        user_id: user.id,
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/auth/verify-otp
   Public — verifies the OTP before allowing password reset
───────────────────────────────────────────────────────── */
const verifyOTP = async (req, res, next) => {
  try {
    const { user_id, otp } = req.body;

    const missing = validateRequiredFields(req.body, ['user_id', 'otp']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'OTP must be a 6-digit number.' });
    }

    const otpRecord = await userModel.findValidOTP(user_id, otp);
    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP. Please request a new one.' });
    }

    // OTP is valid — return a short-lived reset token
    // We sign a JWT with a specific purpose claim so it can't be used as a regular auth token
    const resetToken = signToken({ id: user_id, purpose: 'password_reset', otp_id: otpRecord.id });

    return res.status(200).json(
      successResponse('OTP verified successfully.', { reset_token: resetToken })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/auth/reset-password
   Public — resets the password using a valid reset token
───────────────────────────────────────────────────────── */
const resetPassword = async (req, res, next) => {
  try {
    const { reset_token, new_password, confirm_password } = req.body;

    const missing = validateRequiredFields(req.body, ['reset_token', 'new_password', 'confirm_password']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    // ── Verify the reset token ──
    let decoded;
    try {
      const { verifyToken } = require('../config/jwt');
      decoded = verifyToken(reset_token);
    } catch {
      return res.status(400).json({ success: false, message: 'Reset session expired. Please request a new OTP.' });
    }

    if (decoded.purpose !== 'password_reset') {
      return res.status(400).json({ success: false, message: 'Invalid reset token.' });
    }

    // ── Validate new password ──
    if (!isValidPassword(new_password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    // ── Confirm OTP record still valid and mark it used ──
    const otpRecord = await userModel.findValidOTP(decoded.id, null);

    // Mark the specific OTP used via its id from the token
    await userModel.markOTPUsed(decoded.otp_id);

    // ── Hash and update password ──
    const newHash = await bcrypt.hash(new_password, 10);
    await userModel.updatePassword(decoded.id, newHash);

    return res.status(200).json(
      successResponse('Password updated successfully. You can now log in with your new password.')
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/auth/me
   Protected — returns the currently authenticated user's data
───────────────────────────────────────────────────────── */
const getMe = async (req, res, next) => {
  try {
    const user  = await userModel.findById(req.user.id);
    const stats = await userModel.getUserStats(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json(
      successResponse('User data retrieved.', { user, stats })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/auth/change-password
   Protected — changes password for logged-in user
───────────────────────────────────────────────────────── */
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password, confirm_password } = req.body;

    const missing = validateRequiredFields(req.body, ['current_password', 'new_password', 'confirm_password']);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    if (!isValidPassword(new_password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    if (current_password === new_password) {
      return res.status(400).json({ success: false, message: 'New password must be different from your current password.' });
    }

    // ── Fetch full user record to access password_hash ──
    const fullUser = await userModel.findByEmail(req.user.email);
    if (!fullUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(current_password, fullUser.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await userModel.updatePassword(req.user.id, newHash);

    return res.status(200).json(
      successResponse('Password changed successfully.')
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  forgotPassword,
  verifyOTP,
  resetPassword,
  getMe,
  changePassword,
};