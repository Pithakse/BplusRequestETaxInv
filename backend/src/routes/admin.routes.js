const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');
const { sendEmail, getTransporter } = require('../utils/mail');
const { sendLineOAPush } = require('../services/notify.service');

const router = express.Router();

const DBD_OPEN_API_URL = process.env.DBD_OPEN_API_URL || 'https://openapi.dbd.go.th/api/v1/juristic_person';
const DBD_API_KEY = process.env.DBD_API_KEY || '';
const RD_VAT_SERVICE_URL = process.env.RD_VAT_SERVICE_URL || 'https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx';
const RD_USERNAME = process.env.RD_USERNAME || 'anonymous';
const RD_PASSWORD = process.env.RD_PASSWORD || 'anonymous';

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

    // Approve user and set email_verified so they can login with email/password
    await query(
      `UPDATE profiles 
       SET is_approved = 1, email_verified = 1, approved_by = @adminId, approved_at = GETDATE(), 
           verification_token = NULL, verification_expires_at = NULL, updated_at = GETDATE()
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

/**
 * POST /api/admin/settings/test
 * Test .env settings: email, LINE OA, DBD, RD (admin only)
 * Body: { test: 'email' | 'line' | 'dbd' | 'rd', email?: string } — for email test, optional email to send to (default: current user)
 */
router.post('/settings/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { test, email: testEmail } = req.body || {};
    if (!test || !['email', 'line', 'dbd', 'rd'].includes(test)) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid test type',
        detail: 'test must be one of: email, line, dbd, rd'
      });
    }

    if (test === 'email') {
      const trans = getTransporter();
      if (!trans) {
        return res.json({ ok: false, message: 'SMTP not configured (SMTP_HOST, SMTP_USER, SMTP_PASS)' });
      }
      const to = (testEmail && String(testEmail).trim()) || req.user.email;
      try {
        await sendEmail({
          to,
          subject: 'ทดสอบการส่งอีเมล – ระบบใบกำกับภาษี',
          text: 'นี่คืออีเมลทดสอบจากระบบ หากคุณได้รับอีเมลนี้ แสดงว่าการตั้งค่า SMTP ทำงานได้ถูกต้อง'
        });
      } catch (mailErr) {
        return res.json({ ok: false, message: mailErr?.message || 'ส่งอีเมลไม่สำเร็จ' });
      }
      return res.json({ ok: true, message: `ส่งอีเมลทดสอบไปที่ ${to} เรียบร้อยแล้ว` });
    }

    if (test === 'line') {
      const result = await query(
        'SELECT line_user_id FROM profiles WHERE id = @userId',
        { userId: req.user.id }
      );
      const lineUserId = result.recordset[0]?.line_user_id;
      if (!lineUserId || !String(lineUserId).trim()) {
        return res.json({ ok: false, message: 'ยังไม่ได้ผูกบัญชี LINE (LINE_CHANNEL_ACCESS_TOKEN ต้องตั้งค่า และผู้ใช้ต้องผูก LINE ที่ Dashboard)' });
      }
      const pushResult = await sendLineOAPush(lineUserId, 'ทดสอบการส่งข้อความจากระบบ – หากคุณได้รับข้อความนี้ แสดงว่า Line OA ทำงานได้ถูกต้อง');
      if (!pushResult.ok) {
        return res.json({ ok: false, message: pushResult.error || 'ส่ง Line OA ไม่สำเร็จ' });
      }
      return res.json({ ok: true, message: 'ส่งข้อความทดสอบทาง Line OA เรียบร้อยแล้ว' });
    }

    if (test === 'dbd') {
      const testJuristicId = '0105538077911';
      const headers = { Accept: 'application/json' };
      if (DBD_API_KEY && String(DBD_API_KEY).trim()) headers['Apikey'] = String(DBD_API_KEY).trim();
      const response = await fetch(`${DBD_OPEN_API_URL}/${testJuristicId}`, { method: 'GET', headers });
      if (response.status === 404) {
        return res.json({ ok: true, message: 'เชื่อมต่อ DBD API ได้ (ไม่พบข้อมูลทดสอบ – ปกติ)' });
      }
      if (!response.ok) {
        const text = await response.text();
        return res.json({ ok: false, message: `DBD API ตอบกลับ: ${response.status} ${text}` });
      }
      return res.json({ ok: true, message: 'เชื่อมต่อ DBD Open API ได้ถูกต้อง' });
    }

    if (test === 'rd') {
      const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <Service xmlns="http://rdws.rd.go.th/">
      <username>${RD_USERNAME}</username>
      <password>${RD_PASSWORD}</password>
      <TIN>0105538077911</TIN>
      <Name></Name>
      <ProvinceCode>0</ProvinceCode>
      <BranchNumber>0</BranchNumber>
      <AmphurCode>0</AmphurCode>
    </Service>
  </soap:Body>
</soap:Envelope>`;
      const response = await fetch(RD_VAT_SERVICE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: 'http://rdws.rd.go.th/Service' },
        body: soapEnvelope
      });
      if (!response.ok) {
        return res.json({ ok: false, message: `RD VAT Service ตอบกลับ: ${response.status}` });
      }
      const xmlText = await response.text();
      if (xmlText.includes('soap:Fault')) {
        return res.json({ ok: false, message: 'RD VAT Service คืน SOAP Fault' });
      }
      return res.json({ ok: true, message: 'เชื่อมต่อ RD VAT Service ได้ถูกต้อง' });
    }

    return sendProblem(res, { req, status: 400, title: 'Invalid test', detail: 'Unknown test type' });
  } catch (error) {
    console.error('Settings test error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Test failed',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

/**
 * POST /api/admin/users/:userId/resend-verification
 * Resend verification email to user (admin only)
 */
router.post('/users/:userId/resend-verification', authenticateToken, requireAdmin, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await query(
      'SELECT id, email, email_verified FROM profiles WHERE id = @userId',
      { userId }
    );
    if (result.recordset.length === 0) {
      return sendProblem(res, { req, status: 404, title: 'User not found', detail: 'The requested user could not be found.' });
    }
    const user = result.recordset[0];
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await query(
      `UPDATE profiles SET verification_token = @token, verification_expires_at = @expiresAt, updated_at = GETDATE() WHERE id = @userId`,
      { userId, token: verificationToken, expiresAt }
    );
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
    const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${verificationToken}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'ยืนยันอีเมล (ส่งซ้ำ) – ระบบใบกำกับภาษี',
        text: `สวัสดีครับ/ค่ะ\n\nกรุณาคลิกลิงก์ด้านล่างเพื่อยืนยันอีเมล:\n${verifyUrl}\n\nลิงก์หมดอายุใน 24 ชั่วโมง`
      });
    } catch (mailErr) {
      console.warn('Resend verification email failed:', mailErr?.message);
      return res.json({ ok: false, message: 'ส่งอีเมลไม่สำเร็จ (ตรวจสอบ SMTP ใน .env)' });
    }
    return res.json({ ok: true, message: `ส่งลิงก์ยืนยันอีเมลไปที่ ${user.email} เรียบร้อยแล้ว` });
  } catch (error) {
    console.error('Resend verification error:', error);
    sendProblem(res, { req, status: 500, title: 'Failed', detail: error instanceof Error ? error.message : 'An unexpected error occurred.' });
  }
});

/**
 * DELETE /api/admin/users/:userId
 * Delete user so they can re-register (admin only). Cannot delete self.
 */
router.delete('/users/:userId', authenticateToken, requireAdmin, validators.uuidParam('userId'), async (req, res) => {
  try {
    const { userId } = req.params;
    if (userId === req.user.id) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Cannot delete self',
        detail: 'You cannot delete your own account.'
      });
    }
    const result = await query('SELECT id FROM profiles WHERE id = @userId', { userId });
    if (result.recordset.length === 0) {
      return sendProblem(res, { req, status: 404, title: 'User not found', detail: 'The requested user could not be found.' });
    }
    await query('DELETE FROM user_roles WHERE user_id = @userId', { userId });
    await query('DELETE FROM profiles WHERE id = @userId', { userId });
    return res.json({ message: 'User deleted. They can register again with the same email.' });
  } catch (error) {
    console.error('Delete user error:', error);
    sendProblem(res, { req, status: 500, title: 'Failed', detail: error instanceof Error ? error.message : 'An unexpected error occurred.' });
  }
});

module.exports = router;
