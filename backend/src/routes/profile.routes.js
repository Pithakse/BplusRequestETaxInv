const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { sendProblem } = require('../utils/problem');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/profile/notify-settings
 * Get current user's notification settings (Line OA via line_user_id; notify events only)
 * Line Notify has been removed; Line OA uses LINE_CHANNEL_ACCESS_TOKEN + user's line_user_id.
 */
router.get('/notify-settings', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT line_user_id, notify_events, phone FROM profiles WHERE id = @userId',
      { userId: req.user.id }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Profile not found',
        detail: 'User profile not found.'
      });
    }

    const row = result.recordset[0];
    let notifyEvents = [];
    if (row.notify_events) {
      try {
        notifyEvents = JSON.parse(row.notify_events);
      } catch (_) {
        notifyEvents = [];
      }
    }

    res.json({
      lineEnabled: Boolean(row.line_user_id && row.line_user_id.trim().length > 0),
      notifyEvents,
      phone: row.phone != null ? String(row.phone).trim() : ''
    });
  } catch (error) {
    console.error('GET notify-settings error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to get notification settings',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

/**
 * PATCH /api/profile/notify-settings
 * Update current user's notification settings (notify events; optional phone for SMS Web Hook)
 * Body: { notifyEvents?: string[], phone?: string }
 */
router.patch('/notify-settings', authenticateToken, async (req, res) => {
  try {
    const { notifyEvents, phone } = req.body || {};

    const notifyEventsJson = notifyEvents !== undefined
      ? JSON.stringify(Array.isArray(notifyEvents) ? notifyEvents : [])
      : undefined;

    if (notifyEventsJson === undefined) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid request',
        detail: 'Provide notifyEvents (array of event keys).'
      });
    }

    const phoneVal = phone !== undefined ? (phone == null ? null : String(phone).trim() || null) : undefined;
    if (phoneVal !== undefined) {
      await query(
        'UPDATE profiles SET notify_events = @notifyEvents, phone = @phone, updated_at = GETDATE() WHERE id = @userId',
        { userId: req.user.id, notifyEvents: notifyEventsJson, phone: phoneVal }
      );
    } else {
      await query(
        'UPDATE profiles SET notify_events = @notifyEvents, updated_at = GETDATE() WHERE id = @userId',
        { userId: req.user.id, notifyEvents: notifyEventsJson }
      );
    }

    const result = await query(
      'SELECT line_user_id, notify_events, phone FROM profiles WHERE id = @userId',
      { userId: req.user.id }
    );
    const row = result.recordset[0];
    let events = [];
    if (row.notify_events) {
      try {
        events = JSON.parse(row.notify_events);
      } catch (_) {}
    }

    res.json({
      lineEnabled: Boolean(row.line_user_id && row.line_user_id.trim().length > 0),
      notifyEvents: events,
      phone: row.phone != null ? String(row.phone).trim() : ''
    });
  } catch (error) {
    console.error('PATCH notify-settings error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update notification settings',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

/**
 * PATCH /api/profile/password
 * Change password for current user. Body: { currentPassword, newPassword }
 */
router.patch('/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || typeof currentPassword !== 'string') {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Invalid request',
        detail: 'Current password is required.'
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
      'SELECT password_hash FROM profiles WHERE id = @userId',
      { userId: req.user.id }
    );
    if (result.recordset.length === 0) {
      return sendProblem(res, { req, status: 404, title: 'Profile not found', detail: 'User profile not found.' });
    }
    const valid = await bcrypt.compare(currentPassword, result.recordset[0].password_hash);
    if (!valid) {
      return sendProblem(res, {
        req,
        status: 401,
        type: 'https://example.com/errors/invalid-password',
        title: 'Invalid password',
        detail: 'Current password is incorrect.'
      });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await query(
      'UPDATE profiles SET password_hash = @hash, updated_at = GETDATE() WHERE id = @userId',
      { userId: req.user.id, hash: hashedPassword }
    );
    return res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    console.error('PATCH password error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to change password',
      detail: error instanceof Error ? error.message : 'An unexpected error occurred.'
    });
  }
});

module.exports = router;
