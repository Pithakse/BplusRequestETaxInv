const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

/**
 * GET /api/admin/check
 * Check if an admin user exists in the system
 */
router.get('/check', async (req, res) => {
  try {
    const result = await query(`
      SELECT COUNT(*) as count 
      FROM user_roles 
      WHERE role = 'admin'
    `);

    const adminExists = result.recordset[0].count > 0;

    res.json({ adminExists });
  } catch (error) {
    console.error('Admin check error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to check admin status',
      detail: 'An unexpected error occurred while checking admin status.'
    });
  }
});

/**
 * POST /api/admin/setup
 * Setup the first admin user (only works when no admin exists)
 */
router.post('/setup', validators.adminSetup, async (req, res) => {
  try {
    const { email, password, fullName } = req.body;

    // Check if admin already exists
    const adminCheck = await query(`
      SELECT COUNT(*) as count 
      FROM user_roles 
      WHERE role = 'admin'
    `);

    if (adminCheck.recordset[0].count > 0) {
      return sendProblem(res, {
        req,
        status: 403,
        type: 'https://example.com/errors/admin-exists',
        title: 'Admin already exists',
        detail: 'An admin user has already been set up. Please use the login page.'
      });
    }

    // Check if email already exists
    const emailCheck = await query(
      'SELECT id FROM profiles WHERE email = @email',
      { email }
    );

    if (emailCheck.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 409,
        type: 'https://example.com/errors/email-exists',
        title: 'Email already exists',
        detail: 'This email is already registered in the system.'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    const userId = uuidv4();
    const roleId = uuidv4();

    // Create user profile (admin is auto-verified and approved)
    await query(`
      INSERT INTO profiles (id, email, full_name, password_hash, email_verified, is_approved, approved_at, created_at, updated_at)
      VALUES (@id, @email, @fullName, @passwordHash, 1, 1, GETDATE(), GETDATE(), GETDATE())
    `, {
      id: userId,
      email,
      fullName,
      passwordHash: hashedPassword
    });

    // Assign admin role
    await query(`
      INSERT INTO user_roles (id, user_id, role, pos_tax_id, created_at)
      VALUES (@id, @userId, 'admin', NULL, GETDATE())
    `, {
      id: roleId,
      userId
    });

    console.log(`✅ First admin user created: ${email}`);

    res.status(201).json({
      userId,
      message: 'Admin user created successfully'
    });
  } catch (error) {
    console.error('Admin setup error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to setup admin user',
      detail: 'An unexpected error occurred while setting up the admin user.'
    });
  }
});

/**
 * GET /api/admin/pending-users
 * Get list of users pending approval (admin only)
 */
router.get('/pending-users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Get pending users (verified but not approved, and not admin)
    const result = await query(`
      SELECT 
        p.id,
        p.email,
        p.full_name,
        p.email_verified,
        p.is_approved,
        p.created_at
      FROM profiles p
      WHERE p.email_verified = 1 
        AND p.is_approved = 0
        AND p.id NOT IN (SELECT user_id FROM user_roles WHERE role = 'admin')
      ORDER BY p.created_at DESC
    `);

    // Get roles for each user
    const rolesResult = await query(`
      SELECT user_id, role, pos_tax_id
      FROM user_roles
      WHERE user_id IN (
        SELECT id FROM profiles 
        WHERE email_verified = 1 AND is_approved = 0
        AND id NOT IN (SELECT user_id FROM user_roles WHERE role = 'admin')
      )
    `);

    const users = result.recordset.map(row => {
      const userRoles = rolesResult.recordset
        .filter(r => r.user_id === row.id)
        .map(r => ({ role: r.role, posTaxId: r.pos_tax_id }));
      
      return {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        emailVerified: row.email_verified,
        isApproved: row.is_approved,
        createdAt: row.created_at,
        roles: userRoles
      };
    });

    res.json(users);
  } catch (error) {
    console.error('Get pending users error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch pending users',
      detail: 'An unexpected error occurred while fetching pending users.'
    });
  }
});

/**
 * POST /api/admin/users/:userId/approve
 * Approve a user account (admin only)
 */
router.post('/users/:userId/approve', authenticateToken, requireAdmin, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;
    const adminId = req.user.id;

    // Check if user exists
    const userCheck = await query(
      'SELECT id, email, is_approved FROM profiles WHERE id = @userId',
      { userId }
    );

    if (userCheck.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/user-not-found',
        title: 'User not found',
        detail: 'The requested user could not be found.'
      });
    }

    const user = userCheck.recordset[0];

    if (user.is_approved) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/user-already-approved',
        title: 'User already approved',
        detail: 'This user has already been approved.'
      });
    }

    // Check if user has verified email
    if (!user.email_verified) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/email-not-verified',
        title: 'Email not verified',
        detail: 'User must verify their email before approval.'
      });
    }

    // Approve user
    await query(
      `UPDATE profiles 
       SET is_approved = 1, approved_by = @adminId, approved_at = GETDATE(), updated_at = GETDATE()
       WHERE id = @userId`,
      { userId, adminId }
    );

    res.json({
      message: 'User approved successfully'
    });
  } catch (error) {
    console.error('Approve user error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to approve user',
      detail: 'An unexpected error occurred while approving the user.'
    });
  }
});

/**
 * POST /api/admin/users/:userId/reject
 * Reject a user account (admin only)
 */
router.post('/users/:userId/reject', authenticateToken, requireAdmin, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    const adminId = req.user.id;

    // Check if user exists
    const userCheck = await query(
      'SELECT id, email, is_approved FROM profiles WHERE id = @userId',
      { userId }
    );

    if (userCheck.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/user-not-found',
        title: 'User not found',
        detail: 'The requested user could not be found.'
      });
    }

    const user = userCheck.recordset[0];

    // Reject user (set rejection reason)
    await query(
      `UPDATE profiles 
       SET is_approved = 0, approved_by = @adminId, approved_at = NULL, 
           rejection_reason = @reason, updated_at = GETDATE()
       WHERE id = @userId`,
      { userId, adminId, reason: reason || 'Account rejected by administrator' }
    );

    res.json({
      message: 'User rejected successfully'
    });
  } catch (error) {
    console.error('Reject user error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to reject user',
      detail: 'An unexpected error occurred while rejecting the user.'
    });
  }
});

module.exports = router;
