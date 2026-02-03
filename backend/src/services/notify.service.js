/**
 * Notify Service - Line OA, Email, SMS (Web Hook) for store managers
 * Events: daily_summary_line, daily_summary_email, daily_summary_sms, no_activity_alert_line, no_activity_alert_sms
 * Line Notify has been removed; only LINE_CHANNEL_ACCESS_TOKEN (Line OA) is used.
 * SMS: send via Web Hook to SMS Provider (SMS_WEBHOOK_URL, optional SMS_API_KEY in .env).
 */

const { query } = require('../config/database');

const LINE_MESSAGING_PUSH_API = 'https://api.line.me/v2/bot/message/push';

/**
 * Send message via LINE Messaging API (Line OA) - push to user by line_user_id
 * Requires LINE_CHANNEL_ACCESS_TOKEN in .env
 */
async function sendLineOAPush(lineUserId, message) {
  if (!lineUserId || !message) return { ok: false, error: 'Missing line_user_id or message' };
  const channelToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!channelToken || !String(channelToken).trim()) return { ok: false, error: 'LINE_CHANNEL_ACCESS_TOKEN not set' };
  try {
    const res = await fetch(LINE_MESSAGING_PUSH_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${channelToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: String(lineUserId),
        messages: [{ type: 'text', text: String(message).slice(0, 5000) }]
      })
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: text || res.status };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * Get store owners (store_owner role) with pos_tax_id who have notify_events containing eventType
 * and have line_user_id (Line OA only; Line Notify removed)
 */
async function getStoreManagersWithLineNotifyEvent(eventType) {
  const sql = `
    SELECT p.id, p.email, p.full_name, p.line_user_id, ur.pos_tax_id
    FROM profiles p
    INNER JOIN user_roles ur ON ur.user_id = p.id AND ur.role = 'store_owner' AND ur.pos_tax_id IS NOT NULL
    WHERE p.line_user_id IS NOT NULL AND LEN(RTRIM(p.line_user_id)) > 0
      AND (p.notify_events IS NULL OR p.notify_events LIKE @eventPattern)
  `;
  const eventPattern = `%"${eventType}"%`;
  const result = await query(sql, { eventPattern });
  return result.recordset;
}

/**
 * Get store owners who have daily_summary_email and email (for sending email summary)
 */
async function getStoreManagersWithEmailSummaryEvent() {
  const sql = `
    SELECT p.id, p.email, p.full_name, ur.pos_tax_id
    FROM profiles p
    INNER JOIN user_roles ur ON ur.user_id = p.id AND ur.role = 'store_owner' AND ur.pos_tax_id IS NOT NULL
    WHERE p.email IS NOT NULL AND LEN(RTRIM(p.email)) > 0
      AND (p.notify_events IS NULL OR p.notify_events LIKE '%"daily_summary_email"%')
  `;
  const result = await query(sql);
  return result.recordset;
}

/**
 * Send SMS via Web Hook to SMS Provider.
 * Env: SMS_WEBHOOK_URL (required), SMS_API_KEY (optional), SMS_AUTH_HEADER (optional: Authorization | Apikey, default Apikey).
 * Body: JSON { phone, message }. Phone should be E.164 or national format as required by provider.
 */
async function sendSmsViaWebhook(phone, message) {
  if (!phone || !message) return { ok: false, error: 'Missing phone or message' };
  const url = process.env.SMS_WEBHOOK_URL;
  if (!url || !String(url).trim()) return { ok: false, error: 'SMS_WEBHOOK_URL not set' };
  const apiKey = process.env.SMS_API_KEY;
  const authHeader = (process.env.SMS_AUTH_HEADER || 'Apikey').trim();
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey && String(apiKey).trim()) {
      if (authHeader === 'Authorization') {
        headers['Authorization'] = `Bearer ${String(apiKey).trim()}`;
      } else {
        headers['Apikey'] = String(apiKey).trim();
      }
    }
    const body = JSON.stringify({
      phone: String(phone).trim(),
      message: String(message).slice(0, 1600)
    });
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: text || res.status };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * Get store owners (store_owner role) with pos_tax_id who have notify_events containing eventType
 * and have phone (for SMS)
 */
async function getStoreManagersWithSmsEvent(eventType) {
  const sql = `
    SELECT p.id, p.email, p.full_name, p.phone, ur.pos_tax_id
    FROM profiles p
    INNER JOIN user_roles ur ON ur.user_id = p.id AND ur.role = 'store_owner' AND ur.pos_tax_id IS NOT NULL
    WHERE p.phone IS NOT NULL AND LEN(RTRIM(p.phone)) > 0
      AND (p.notify_events IS NULL OR p.notify_events LIKE @eventPattern)
  `;
  const eventPattern = `%"${eventType}"%`;
  const result = await query(sql, { eventPattern });
  return result.recordset;
}

/**
 * Get daily stats for a store (pos_tax_id + branch_no): invoice_requests and tourist_vat_refunds by type, served, pending
 * dateStr = YYYY-MM-DD
 */
async function getDailyStatsForStore(posTaxId, branchNo, dateStr) {
  const startOfDay = `${dateStr}T00:00:00`;
  const endOfDay = `${dateStr}T23:59:59`;

  const invoiceRes = await query(
    `SELECT status, COUNT(*) AS cnt FROM invoice_requests 
     WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo 
       AND created_at >= @start AND created_at <= @end
     GROUP BY status`,
    { posTaxId, branchNo, start: startOfDay, end: endOfDay }
  );
  const touristRes = await query(
    `SELECT status, COUNT(*) AS cnt FROM tourist_vat_refunds 
     WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo 
       AND created_at >= @start AND created_at <= @end
     GROUP BY status`,
    { posTaxId, branchNo, start: startOfDay, end: endOfDay }
  );

  const invoiceByStatus = Object.fromEntries((invoiceRes.recordset || []).map((r) => [r.status, Number(r.cnt)]));
  const touristByStatus = Object.fromEntries((touristRes.recordset || []).map((r) => [r.status, Number(r.cnt)]));

  const invoiceTotal = (invoiceRes.recordset || []).reduce((sum, r) => sum + Number(r.cnt), 0);
  const touristTotal = (touristRes.recordset || []).reduce((sum, r) => sum + Number(r.cnt), 0);

  const invoiceServed = (invoiceByStatus.approved || 0);
  const invoicePending = (invoiceByStatus.pending || 0);
  const touristServed = (touristByStatus.approved || 0) + (touristByStatus.submitted || 0);
  const touristPending = (touristByStatus.pending || 0);

  return {
    date: dateStr,
    posTaxId,
    branchNo,
    invoiceTotal,
    touristTotal,
    invoiceServed,
    invoicePending,
    touristServed,
    touristPending,
    totalServed: invoiceServed + touristServed,
    totalPending: invoicePending + touristPending
  };
}

/**
 * Get last activity (max of last invoice_requests and last tourist_vat_refunds created_at) for a store
 */
async function getLastActivityAt(posTaxId, branchNo) {
  const invRes = await query(
    `SELECT MAX(created_at) AS last_at FROM invoice_requests WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo`,
    { posTaxId, branchNo }
  );
  const tourRes = await query(
    `SELECT MAX(created_at) AS last_at FROM tourist_vat_refunds WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo`,
    { posTaxId, branchNo }
  );
  const invLast = invRes.recordset?.[0]?.last_at ? new Date(invRes.recordset[0].last_at) : null;
  const tourLast = tourRes.recordset?.[0]?.last_at ? new Date(tourRes.recordset[0].last_at) : null;
  if (!invLast && !tourLast) return null;
  if (!invLast) return tourLast;
  if (!tourLast) return invLast;
  return invLast > tourLast ? invLast : tourLast;
}

/**
 * Get all pos_stores (pos_tax_id, branch_no) for stores that have at least one store_owner
 * pos_stores uses branch_number; invoice_requests/tourist_vat_refunds use branch_no (same value)
 */
async function getStoresWithManagers() {
  const result = await query(`
    SELECT DISTINCT ps.pos_tax_id, ps.branch_number AS branch_no, ps.store_name
    FROM pos_stores ps
    INNER JOIN user_roles ur ON ur.pos_tax_id = ps.pos_tax_id AND ur.role = 'store_owner' AND ur.pos_tax_id IS NOT NULL
    WHERE ps.is_active = 1
  `);
  return result.recordset || [];
}

/**
 * Get all active pos_stores (for System Owner summary - ทุกร้านค้า ตามเลขผู้เสียภาษี)
 */
async function getAllStores() {
  const result = await query(`
    SELECT pos_tax_id, branch_number AS branch_no, store_name
    FROM pos_stores
    WHERE is_active = 1
    ORDER BY pos_tax_id, branch_no
  `);
  return result.recordset || [];
}

/**
 * Get monthly stats by day for a store (for email summary)
 * Returns array of { date, invoiceTotal, touristTotal, invoiceServed, touristServed, invoicePending, touristPending }
 */
async function getMonthlyStatsByDay(posTaxId, branchNo, year, month) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const invoiceRes = await query(
    `SELECT CAST(created_at AS DATE) AS d, status, COUNT(*) AS cnt
     FROM invoice_requests 
     WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo 
       AND created_at >= @start AND created_at <= @end
     GROUP BY CAST(created_at AS DATE), status`,
    { posTaxId, branchNo, start: start + 'T00:00:00', end: end + 'T23:59:59' }
  );
  const touristRes = await query(
    `SELECT CAST(created_at AS DATE) AS d, status, COUNT(*) AS cnt
     FROM tourist_vat_refunds 
     WHERE pos_tax_id = @posTaxId AND branch_no = @branchNo 
       AND created_at >= @start AND created_at <= @end
     GROUP BY CAST(created_at AS DATE), status`,
    { posTaxId, branchNo, start: start + 'T00:00:00', end: end + 'T23:59:59' }
  );

  const byDay = {};
  for (let d = 1; d <= lastDay; d++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    byDay[dateStr] = {
      date: dateStr,
      invoiceTotal: 0,
      touristTotal: 0,
      invoiceServed: 0,
      touristServed: 0,
      invoicePending: 0,
      touristPending: 0
    };
  }

  for (const r of invoiceRes.recordset || []) {
    const d = r.d ? (typeof r.d === 'string' ? r.d.slice(0, 10) : r.d.toISOString().slice(0, 10)) : null;
    if (!d || !byDay[d]) continue;
    byDay[d].invoiceTotal += Number(r.cnt);
    if (r.status === 'approved') byDay[d].invoiceServed += Number(r.cnt);
    if (r.status === 'pending') byDay[d].invoicePending += Number(r.cnt);
  }
  for (const r of touristRes.recordset || []) {
    const d = r.d ? (typeof r.d === 'string' ? r.d.slice(0, 10) : r.d.toISOString().slice(0, 10)) : null;
    if (!d || !byDay[d]) continue;
    byDay[d].touristTotal += Number(r.cnt);
    if (r.status === 'approved' || r.status === 'submitted') byDay[d].touristServed += Number(r.cnt);
    if (r.status === 'pending') byDay[d].touristPending += Number(r.cnt);
  }

  return Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
}

module.exports = {
  sendLineOAPush,
  sendSmsViaWebhook,
  getStoreManagersWithLineNotifyEvent,
  getStoreManagersWithEmailSummaryEvent,
  getStoreManagersWithSmsEvent,
  getDailyStatsForStore,
  getLastActivityAt,
  getStoresWithManagers,
  getAllStores,
  getMonthlyStatsByDay
};
