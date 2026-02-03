const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { sendProblem } = require('../utils/problem');
const { 
  generateToken, 
  generateRefreshToken, 
  verifyRefreshToken, 
  getTokenExpiry,
  authenticateToken 
} = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendEmail } = require('../utils/mail');

const router = express.Router();

// Auth providers from env: comma-separated e.g. "email,line"
const AUTH_PROVIDERS = (process.env.AUTH_PROVIDERS || 'email').split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
const LIFF_CHANNEL_ID = process.env.LIFF_CHANNEL_ID || '';

/**
 * GET /api/auth/config
 * Returns enabled auth providers and optional LIFF id for frontend
 */
router.get('/config', (req, res) => {
  res.json({
    providers: AUTH_PROVIDERS,
    liffId: LIFF_CHANNEL_ID
  });
});

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', validators.register, async (req, res) => {
  try {
    const { email, password, fullName, role, posTaxId } = req.body;

    // Check if email already exists
    const existing = await query(
      'SELECT id FROM profiles WHERE email = @email',
      { email }
    );

    if (existing.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 409,
        type: 'https://example.com/errors/email-exists',
        title: 'Email already registered',
        detail: 'This email address is already in use. Please use a different email.'
      });
    }

    // Validate role if provided
    if (role && !['admin', 'store_owner'].includes(role)) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'Invalid role',
        detail: 'Role must be either "admin" or "store_owner".',
        errors: {
          role: ['Invalid role. Must be "admin" or "store_owner"']
        }
      });
    }

    // If store_owner role, validate posTaxId
    if (role === 'store_owner' && !posTaxId) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'POS tax ID required',
        detail: 'POS tax ID is required when requesting store_owner role.',
        errors: {
          posTaxId: ['POS tax ID is required when requesting store_owner role']
        }
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    const userId = uuidv4();
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create user profile (email_verified = 0, is_approved = 0 by default)
    await query(`
      INSERT INTO profiles (id, email, full_name, password_hash, email_verified, is_approved, verification_token, verification_expires_at, created_at, updated_at)
      VALUES (@id, @email, @fullName, @passwordHash, 0, 0, @verificationToken, @verificationExpiresAt, GETDATE(), GETDATE())
    `, {
      id: userId,
      email,
      fullName,
      passwordHash: hashedPassword,
      verificationToken,
      verificationExpiresAt: expiresAt
    });

    // If role is provided, create pending role request (will be activated after approval)
    if (role) {
      const roleId = uuidv4();
      await query(`
        INSERT INTO user_roles (id, user_id, role, pos_tax_id, created_at)
        VALUES (@id, @userId, @role, @posTaxId, GETDATE())
      `, {
        id: roleId,
        userId,
        role,
        posTaxId: posTaxId || null
      });
    }

    // Email verification URL – send email if SMTP is configured
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
    const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${verificationToken}`;
    try {
      await sendEmail({
        to: email,
        subject: role
          ? 'ยืนยันอีเมล – ระบบใบกำกับภาษี (รอการอนุมัติจากผู้ดูแลระบบ)'
          : 'ยืนยันอีเมล – ระบบใบกำกับภาษี',
        text: role
          ? `สวัสดีครับ/ค่ะ\n\nกรุณาคลิกลิงก์ด้านล่างเพื่อยืนยันอีเมล:\n${verifyUrl}\n\nหลังยืนยันแล้ว บัญชีจะรอการอนุมัติจากผู้ดูแลระบบ\n\nลิงก์หมดอายุใน 24 ชั่วโมง`
          : `สวัสดีครับ/ค่ะ\n\nกรุณาคลิกลิงก์ด้านล่างเพื่อยืนยันอีเมล:\n${verifyUrl}\n\nลิงก์หมดอายุใน 24 ชั่วโมง`
      });
    } catch (mailErr) {
      console.warn('Verification email send failed (SMTP may not be set):', mailErr?.message);
    }

    res.status(201).json({
      message: role 
        ? 'Registration successful. Please check your email to verify your account. After verification, your account will be pending admin approval.'
        : 'Registration successful. Please check your email to verify your account.',
      userId
    });
  } catch (error) {
    console.error('Registration error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Registration failed',
      detail: 'An unexpected error occurred while registering the user.'
    });
  }
});

/**
 * POST /api/auth/login
 * User login - returns accessToken, refreshToken, and expiresAt (camelCase)
 */
router.post('/login', validators.login, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await query(
      'SELECT id, email, full_name, password_hash, email_verified, is_approved FROM profiles WHERE email = @email',
      { email }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/invalid-credentials',
        title: 'Invalid credentials',
        detail: 'Invalid email or password.',
        errors: {
          email: ['Invalid email or password'],
          password: ['Invalid email or password']
        }
      });
    }

    const user = result.recordset[0];

    if (!user.email_verified) {
      return sendProblem(res, {
        req,
        status: 403,
        type: 'https://example.com/errors/email-not-verified',
        title: 'Email not verified',
        detail: 'Please verify your email address before logging in.'
      });
    }

    // Check if user is approved (admin users are auto-approved, others need admin approval)
    const roleCheck = await query(
      'SELECT role FROM user_roles WHERE user_id = @userId',
      { userId: user.id }
    );
    
    const isAdmin = roleCheck.recordset.some(r => r.role === 'admin');
    
    // Admin users are auto-approved, but regular users need approval
    if (!isAdmin && !user.is_approved) {
      return sendProblem(res, {
        req,
        status: 403,
        type: 'https://example.com/errors/account-not-approved',
        title: 'Account not approved',
        detail: 'Your account is pending admin approval. Please wait for an administrator to approve your account.'
      });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/invalid-credentials',
        title: 'Invalid credentials',
        detail: 'Invalid email or password.',
        errors: {
          email: ['Invalid email or password'],
          password: ['Invalid email or password']
        }
      });
    }

    // Generate tokens
    const accessToken = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    const expiresAt = getTokenExpiry(process.env.JWT_EXPIRES_IN || '1h');

    res.json({
      session: {
        user: {
          id: user.id,
          email: user.email
        },
        accessToken: accessToken,
        refreshToken: refreshToken,
        expiresAt: expiresAt
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Login failed',
      detail: 'An unexpected error occurred while logging in.'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'Invalid parameter',
        detail: 'Refresh token is required.',
        errors: {
          refreshToken: ['Refresh token is required']
        }
      });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/token-expired',
        title: 'Invalid or expired refresh token',
        detail: 'The provided refresh token is invalid or has expired.'
      });
    }

    // Verify user still exists
    const result = await query(
      'SELECT id, email, full_name FROM profiles WHERE id = @userId',
      { userId: decoded.userId }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/user-not-found',
        title: 'User not found',
        detail: 'The user associated with this token could not be found.'
      });
    }

    const user = result.recordset[0];

    // Generate new tokens
    const newAccessToken = generateToken(user.id);
    const newRefreshToken = generateRefreshToken(user.id);
    const expiresAt = getTokenExpiry(process.env.JWT_EXPIRES_IN || '1h');

    res.json({
      session: {
        user: {
          id: user.id,
          email: user.email
        },
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresAt: expiresAt
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Token refresh failed',
      detail: 'An unexpected error occurred while refreshing the token.'
    });
  }
});

/**
 * POST /api/auth/login/line
 * Login with LINE id_token (from LIFF). Profile must have line_user_id linked first.
 */
router.post('/login/line', async (req, res) => {
  const { idToken } = req.body || {};

  if (!idToken || typeof idToken !== 'string') {
    return sendProblem(res, {
      req,
      status: 400,
      type: 'https://example.com/errors/invalid-parameter',
      title: 'Invalid parameter',
      detail: 'idToken is required.'
    });
  }

  if (!LIFF_CHANNEL_ID) {
    return sendProblem(res, {
      req,
      status: 503,
      type: 'https://example.com/errors/provider-not-configured',
      title: 'LINE login not configured',
      detail: 'LIFF_CHANNEL_ID is not set on server.'
    });
  }

  try {
    const verifyRes = await fetch('https://api.line.me/oauth2/v2.1/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id_token: idToken, client_id: LIFF_CHANNEL_ID })
    });

    if (!verifyRes.ok) {
      const errText = await verifyRes.text();
      console.error('LINE verify error:', verifyRes.status, errText);
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/invalid-credentials',
        title: 'Invalid LINE token',
        detail: 'LINE verification failed. Please try again.'
      });
    }

    const lineProfile = await verifyRes.json();
    const lineUserId = lineProfile.sub;

    const result = await query(
      'SELECT id, email, full_name, email_verified, is_approved FROM profiles WHERE line_user_id = @lineUserId',
      { lineUserId }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/line-not-linked',
        title: 'LINE account not linked',
        detail: 'กรุณาเข้าสู่ระบบด้วยอีเมลก่อน แล้วไปที่ตั้งค่าหน้าบัญชีเพื่อผูก LINE'
      });
    }

    const user = result.recordset[0];

    if (!user.email_verified) {
      return sendProblem(res, {
        req,
        status: 403,
        type: 'https://example.com/errors/email-not-verified',
        title: 'Email not verified',
        detail: 'Please verify your email address first.'
      });
    }

    const roleCheck = await query(
      'SELECT role FROM user_roles WHERE user_id = @userId',
      { userId: user.id }
    );
    const isAdmin = roleCheck.recordset.some(r => r.role === 'admin');
    if (!isAdmin && !user.is_approved) {
      return sendProblem(res, {
        req,
        status: 403,
        type: 'https://example.com/errors/account-not-approved',
        title: 'Account not approved',
        detail: 'Your account is pending admin approval.'
      });
    }

    const accessToken = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    const expiresAt = getTokenExpiry(process.env.JWT_EXPIRES_IN || '1h');

    res.json({
      session: {
        user: { id: user.id, email: user.email },
        accessToken,
        refreshToken,
        expiresAt
      }
    });
  } catch (error) {
    console.error('LINE login error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'LINE login failed',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

/**
 * POST /api/auth/link-line
 * Link LINE account to current user (requires auth). Call after logging in with email.
 */
router.post('/link-line', authenticateToken, async (req, res) => {
  const { idToken } = req.body || {};

  if (!idToken || typeof idToken !== 'string') {
    return sendProblem(res, {
      req,
      status: 400,
      type: 'https://example.com/errors/invalid-parameter',
      title: 'Invalid parameter',
      detail: 'idToken is required.'
    });
  }

  if (!LIFF_CHANNEL_ID) {
    return sendProblem(res, {
      req,
      status: 503,
      type: 'https://example.com/errors/provider-not-configured',
      title: 'LINE not configured',
      detail: 'LIFF_CHANNEL_ID is not set on server.'
    });
  }

  try {
    const verifyRes = await fetch('https://api.line.me/oauth2/v2.1/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id_token: idToken, client_id: LIFF_CHANNEL_ID })
    });

    if (!verifyRes.ok) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/invalid-credentials',
        title: 'Invalid LINE token',
        detail: 'LINE verification failed.'
      });
    }

    const lineProfile = await verifyRes.json();
    const lineUserId = lineProfile.sub;

    const existing = await query(
      'SELECT id FROM profiles WHERE line_user_id = @lineUserId AND id != @userId',
      { lineUserId, userId: req.user.id }
    );
    if (existing.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 409,
        type: 'https://example.com/errors/line-already-linked',
        title: 'LINE already linked',
        detail: 'LINE account นี้ถูกผูกกับบัญชีอื่นแล้ว'
      });
    }

    await query(
      'UPDATE profiles SET line_user_id = @lineUserId, updated_at = GETDATE() WHERE id = @userId',
      { lineUserId, userId: req.user.id }
    );

    res.json({ message: 'LINE account linked successfully.' });
  } catch (error) {
    console.error('Link LINE error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Link LINE failed',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

/**
 * POST /api/auth/logout
 * User logout
 */
router.post('/logout', authenticateToken, async (req, res) => {
  // In a stateless JWT system, logout is handled client-side
  // For enhanced security, you could implement token blacklisting here
  res.json({ message: 'Logout successful' });
});

/**
 * GET /api/auth/session
 * Get current session
 */
router.get('/session', authenticateToken, async (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email
    },
    valid: true
  });
});

/**
 * GET /api/auth/verify-email
 * Verify email address using verification token
 */
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;

  if (!token || typeof token !== 'string') {
    return sendProblem(res, {
      req,
      status: 400,
      type: 'https://example.com/errors/invalid-parameter',
      title: 'Invalid verification token',
      detail: 'Verification token is required.'
    });
  }

  try {
    const now = new Date();
    const result = await query(
      `SELECT id, email, email_verified, verification_expires_at 
       FROM profiles 
       WHERE verification_token = @token`,
      { token }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-verification-token',
        title: 'Invalid verification token',
        detail: 'The verification token is invalid or has already been used.'
      });
    }

    const user = result.recordset[0];

    if (user.email_verified) {
      return res.json({
        message: 'Email already verified'
      });
    }

    if (user.verification_expires_at && user.verification_expires_at < now) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/verification-token-expired',
        title: 'Verification token expired',
        detail: 'The verification link has expired. Please register again.'
      });
    }

    // Check if user is admin (admin users are auto-approved)
    const roleCheck = await query(
      'SELECT role FROM user_roles WHERE user_id = @userId',
      { userId: user.id }
    );
    
    const isAdmin = roleCheck.recordset.some(r => r.role === 'admin');
    
    // Update email verification
    // Admin users are auto-approved, regular users need admin approval
    if (isAdmin) {
      await query(
        `UPDATE profiles 
         SET email_verified = 1, is_approved = 1, approved_at = GETDATE(), 
             verification_token = NULL, verification_expires_at = NULL, updated_at = GETDATE()
         WHERE id = @id`,
        { id: user.id }
      );
    } else {
      await query(
        `UPDATE profiles 
         SET email_verified = 1, verification_token = NULL, verification_expires_at = NULL, updated_at = GETDATE()
         WHERE id = @id`,
        { id: user.id }
      );
    }

    res.json({
      message: isAdmin 
        ? 'Email verified successfully. Your admin account is now active.'
        : 'Email verified successfully. Your account is pending admin approval.',
      requiresApproval: !isAdmin
    });
  } catch (error) {
    console.error('Email verification error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Email verification failed',
      detail: 'An unexpected error occurred while verifying the email address.'
    });
  }
});

/**
 * POST /api/auth/forgot-password
 * Request password reset - send email with reset link (if SMTP configured)
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid request',
        detail: 'Email is required.'
      });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const result = await query(
      'SELECT id, email FROM profiles WHERE LOWER(LTRIM(RTRIM(email))) = @email',
      { email: normalizedEmail }
    );
    if (result.recordset.length === 0) {
      // Do not reveal whether email exists
      return res.json({ message: 'If this email is registered, you will receive a password reset link.' });
    }
    const user = result.recordset[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await query(
      `UPDATE profiles SET reset_password_token = @token, reset_password_expires_at = @expiresAt, updated_at = GETDATE() WHERE id = @id`,
      { id: user.id, token, expiresAt }
    );
    const frontendUrl = process.env.FRONTEND_BASE_URL || process.env.API_BASE_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${token}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'รีเซ็ตรหัสผ่าน – ระบบใบกำกับภาษี',
        text: `สวัสดีครับ/ค่ะ\n\nคุณได้ขอรีเซ็ตรหัสผ่าน กรุณาคลิกลิงก์ด้านล่างเพื่อตั้งรหัสผ่านใหม่:\n${resetUrl}\n\nลิงก์หมดอายุใน 1 ชั่วโมง\n\nถ้าคุณไม่ได้ขอรีเซ็ตรหัสผ่าน กรุณาข้ามอีเมลนี้`
      });
    } catch (mailErr) {
      console.warn('Reset password email send failed:', mailErr?.message);
    }
    return res.json({ message: 'If this email is registered, you will receive a password reset link.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Request failed',
      detail: 'An unexpected error occurred.'
    });
  }
});

/**
 * POST /api/auth/reset-password
 * Set new password using token from email
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || typeof token !== 'string') {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid request',
        detail: 'Token is required.'
      });
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid request',
        detail: 'New password must be at least 8 characters.'
      });
    }
    const result = await query(
      `SELECT id FROM profiles WHERE reset_password_token = @token AND reset_password_expires_at > GETDATE()`,
      { token }
    );
    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid or expired token',
        detail: 'The reset link is invalid or has expired. Please request a new one.'
      });
    }
    const user = result.recordset[0];
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await query(
      `UPDATE profiles SET password_hash = @hash, reset_password_token = NULL, reset_password_expires_at = NULL, updated_at = GETDATE() WHERE id = @id`,
      { id: user.id, hash: hashedPassword }
    );
    return res.json({ message: 'Password has been reset. You can now log in with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Reset failed',
      detail: 'An unexpected error occurred.'
    });
  }
});

module.exports = router;
