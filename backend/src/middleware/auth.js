const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Verify user still exists and email is verified
    const result = await query(
      'SELECT id, email, full_name, email_verified FROM profiles WHERE id = @userId',
      { userId: decoded.userId }
    );

    if (result.recordset.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (!result.recordset[0].email_verified) {
      return res.status(403).json({ error: 'Email not verified' });
    }

    req.user = {
      id: decoded.userId,
      email: result.recordset[0].email,
      fullName: result.recordset[0].full_name
    };
    
    next();
  } catch (error) {
    console.error('Auth error:', error.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// Middleware to check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT role FROM user_roles WHERE user_id = @userId AND role = @role',
      { userId: req.user.id, role: 'admin' }
    );

    if (result.recordset.length === 0) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    req.user.role = 'admin';
    next();
  } catch (error) {
    console.error('Admin check error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// Middleware to check if user is admin or store owner
const requireAdminOrStoreOwner = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT role, pos_tax_id FROM user_roles WHERE user_id = @userId',
      { userId: req.user.id }
    );

    if (result.recordset.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const userRole = result.recordset[0];
    req.user.role = userRole.role;
    req.user.posTaxId = userRole.pos_tax_id;
    
    next();
  } catch (error) {
    console.error('Role check error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// Generate JWT access token (short-lived: 1 hour)
const generateToken = (userId) => {
  return jwt.sign(
    { userId, type: 'access' },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
};

// Generate JWT refresh token (long-lived: 7 days)
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
};

// Decode token without verification (for refresh flow)
const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
};

// Verify refresh token
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'refresh') {
      return null;
    }
    return decoded;
  } catch (error) {
    return null;
  }
};

// Get token expiry timestamp
const getTokenExpiry = (expiresIn = '1h') => {
  const now = Math.floor(Date.now() / 1000);
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) return now + 3600; // default 1 hour
  
  const value = parseInt(match[1]);
  const unit = match[2];
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  
  return now + (value * multipliers[unit]);
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireAdminOrStoreOwner,
  generateToken,
  generateRefreshToken,
  decodeToken,
  verifyRefreshToken,
  getTokenExpiry
};
