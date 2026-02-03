const express = require('express');
const { query } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

// Helper function to map user record to camelCase response
function mapUserToResponse(profile, roles = []) {
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    emailVerified: Boolean(profile.email_verified),
    isApproved: Boolean(profile.is_approved),
    roles: roles.map(r => ({
      role: r.role,
      posTaxId: r.pos_tax_id
    }))
  };
}

/**
 * GET /api/users
 * Get all users with their roles (admin only)
 */
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const profilesResult = await query(`
      SELECT id, email, full_name, email_verified, is_approved 
      FROM profiles 
      ORDER BY email
    `);

    const rolesResult = await query(`
      SELECT user_id, role, pos_tax_id 
      FROM user_roles
    `);

    const users = profilesResult.recordset.map(profile => {
      const userRoles = rolesResult.recordset.filter(r => r.user_id === profile.id);
      return mapUserToResponse(profile, userRoles);
    });

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch users',
      detail: 'An unexpected error occurred while fetching users.'
    });
  }
});

/**
 * GET /api/users/:userId
 * Get user by ID
 */
router.get('/:userId', authenticateToken, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await query(
      'SELECT id, email, full_name FROM profiles WHERE id = @userId',
      { userId }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/user-not-found',
        title: 'User not found',
        detail: 'The requested user could not be found.'
      });
    }

    const profile = result.recordset[0];
    res.json({
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name
    });
  } catch (error) {
    console.error('Get user error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch user',
      detail: 'An unexpected error occurred while fetching the user.'
    });
  }
});

/**
 * GET /api/users/:userId/role
 * Get user role
 */
router.get('/:userId/role', authenticateToken, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await query(
      'SELECT role FROM user_roles WHERE user_id = @userId',
      { userId }
    );

    res.json({
      role: result.recordset.length > 0 ? result.recordset[0].role : null
    });
  } catch (error) {
    console.error('Get user role error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch user role',
      detail: 'An unexpected error occurred while fetching the user role.'
    });
  }
});

/**
 * POST /api/users/:userId/roles
 * Add role to user (admin only)
 * Request body uses camelCase: { role, posTaxId }
 */
router.post('/:userId/roles', authenticateToken, requireAdmin, validators.addRole, async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, posTaxId } = req.body;

    // Check if user exists
    const userCheck = await query(
      'SELECT id FROM profiles WHERE id = @userId',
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

    // Check if role already exists
    const roleCheck = await query(
      'SELECT id FROM user_roles WHERE user_id = @userId AND role = @role',
      { userId, role }
    );

    if (roleCheck.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 409,
        type: 'https://example.com/errors/role-exists',
        title: 'Role already assigned',
        detail: 'The specified role has already been assigned to this user.'
      });
    }

    // If store_owner role, validate posTaxId
    if (role === 'store_owner' && !posTaxId) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'POS tax ID required',
        detail: 'POS tax ID is required when assigning the store_owner role.',
        errors: {
          posTaxId: ['POS tax ID is required when assigning the store_owner role']
        }
      });
    }

    const { v4: uuidv4 } = require('uuid');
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

    res.status(201).json({ message: 'Role added successfully' });
  } catch (error) {
    console.error('Add role error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to add role',
      detail: 'An unexpected error occurred while adding the user role.'
    });
  }
});

/**
 * DELETE /api/users/:userId/roles
 * Remove role from user (admin only)
 */
router.delete('/:userId/roles', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'Role is required',
        detail: 'Role is required to remove a user role.',
        errors: {
          role: ['Role is required']
        }
      });
    }

    const result = await query(
      'DELETE FROM user_roles WHERE user_id = @userId AND role = @role',
      { userId, role }
    );

    if (result.rowsAffected[0] === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/role-not-found',
        title: 'Role not found',
        detail: 'The specified role could not be found for this user.'
      });
    }

    res.json({ message: 'Role removed successfully' });
  } catch (error) {
    console.error('Remove role error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to remove role',
      detail: 'An unexpected error occurred while removing the user role.'
    });
  }
});

module.exports = router;
