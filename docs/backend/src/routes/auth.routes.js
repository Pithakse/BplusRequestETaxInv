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

const router = express.Router();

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

    // Email verification URL generation
    // Note: In production, integrate with email service (e.g., SendGrid, AWS SES, Nodemailer)
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
    const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${verificationToken}`;
    // TODO: Send actual email via email service integration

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

module.exports = router;
