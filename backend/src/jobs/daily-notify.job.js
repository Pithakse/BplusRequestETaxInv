/**
 * Daily Notify Job
 * 1. End-of-day LINE Notify: สรุปจำนวนขอแต่ละประเภทของวัน, บริการแล้ว, ค้างบริการ (ผู้จัดการร้าน)
 * 2. Daily Email summary: สรุปรายวันตามร้านในเดือน, ส่งให้ผู้จัดการร้าน
 * 3. System Owner LINE: สรุปสิ้นวันตามเลขผู้เสียภาษีทุกร้าน
 * 4. System Owner Email: สรุปตามวัน ตามร้าน ในเดือน ไปยัง System Owner
 * 5. No-activity LINE Notify: แจ้งเมื่อไม่มีคำขอใบกำกับ/e-VAT เกิน 1 วัน
 */

const { query } = require('../config/database');
const {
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
} = require('../services/notify.service');

let sendEmailFn = null;
function setEmailSender(fn) {
  sendEmailFn = fn;
}

function formatDateThai(d) {
  const x = new Date(d);
  return x.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * 1. Daily LINE summary - ส่งสิ้นวัน ให้ผู้จัดการร้านที่เปิด event daily_summary_line
 */
async function runDailySummaryLine() {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10);
  const managers = await getStoreManagersWithLineNotifyEvent('daily_summary_line');
  const stores = await getStoresWithManagers();

  for (const store of stores) {
    const stats = await getDailyStatsForStore(store.pos_tax_id, store.branch_no, dateStr);
    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    const message = [
      `📊 สรุปประจำวัน ${formatDateThai(dateStr)}`,
      `ร้าน: ${storeName}`,
      '',
      '【ใบกำกับภาษีเต็มรูป】',
      `  - ขอใหม่วันนี้: ${stats.invoiceTotal} รายการ`,
      `  - บริการแล้ว: ${stats.invoiceServed}`,
      `  - ค้างบริการ: ${stats.invoicePending}`,
      '',
      '【e-VAT / Tourist】',
      `  - ขอใหม่วันนี้: ${stats.touristTotal} รายการ`,
      `  - บริการแล้ว: ${stats.touristServed}`,
      `  - ค้างบริการ: ${stats.touristPending}`,
      '',
      `รวมค้างบริการ: ${stats.totalPending} รายการ`
    ].join('\n');

    const recipients = managers.filter((m) => m.pos_tax_id === store.pos_tax_id);
    for (const rec of recipients) {
      if (rec.line_user_id) {
        const result = await sendLineOAPush(rec.line_user_id, message);
        if (!result.ok) console.error(`LINE OA push failed for ${rec.email}:`, result.error);
      }
    }
  }
}

/**
 * 2. Daily Email summary - สรุปรายวันตามร้านในเดือน
 */
async function runDailySummaryEmail() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const managers = await getStoreManagersWithEmailSummaryEvent();
  const stores = await getStoresWithManagers();

  for (const store of stores) {
    const rows = await getMonthlyStatsByDay(store.pos_tax_id, store.branch_no, year, month);
    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;

    let tableRows = rows
      .filter((r) => r.invoiceTotal > 0 || r.touristTotal > 0 || r.invoicePending > 0 || r.touristPending > 0)
      .map(
        (r) =>
          `${r.date} | ใบกำกับ: ${r.invoiceTotal} (บริการแล้ว ${r.invoiceServed} ค้าง ${r.invoicePending}) | e-VAT: ${r.touristTotal} (บริการแล้ว ${r.touristServed} ค้าง ${r.touristPending})`
      );
    if (tableRows.length === 0) tableRows = ['ไม่มีคำขอในเดือนนี้'];

    const body = [
      `สรุปการขอใบกำกับภาษี / e-VAT ประจำเดือน ${month}/${year}`,
      `ร้าน: ${storeName}`,
      '',
      'วันที่ | ใบกำกับภาษีเต็มรูป | e-VAT / Tourist',
      tableRows.join('\n')
    ].join('\n');

    const recipients = managers.filter((m) => m.pos_tax_id === store.pos_tax_id);
    for (const rec of recipients) {
      if (rec.email && sendEmailFn) {
        try {
          await sendEmailFn({
            to: rec.email,
            subject: `สรุปใบกำกับภาษี/ e-VAT ${storeName} - ${year}-${String(month).padStart(2, '0')}`,
            text: body
          });
        } catch (e) {
          console.error(`Email failed for ${rec.email}:`, e.message);
        }
      }
    }
  }
}

/**
 * 4. Daily LINE summary for System Owner (Line OA) - สรุปตามเลขผู้เสียภาษีทุกร้าน สิ้นวัน
 * Requires SYSTEM_OWNER_LINE_USER_ID and LINE_CHANNEL_ACCESS_TOKEN in .env
 */
async function runDailySummaryLineOwner() {
  const lineUserId = process.env.SYSTEM_OWNER_LINE_USER_ID;
  if (!lineUserId || !String(lineUserId).trim()) return;

  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10);
  const stores = await getAllStores();
  const lines = [
    `📊 สรุปประจำวัน (System Owner) ${formatDateThai(dateStr)}`,
    `ทุกร้านค้า ตามเลขผู้เสียภาษี`,
    ''
  ];

  for (const store of stores) {
    const stats = await getDailyStatsForStore(store.pos_tax_id, store.branch_no, dateStr);
    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    lines.push(`【${storeName}】`);
    lines.push(`  ใบกำกับ: ขอ ${stats.invoiceTotal} บริการแล้ว ${stats.invoiceServed} ค้าง ${stats.invoicePending}`);
    lines.push(`  e-VAT: ขอ ${stats.touristTotal} บริการแล้ว ${stats.touristServed} ค้าง ${stats.touristPending}`);
    lines.push('');
  }

  const message = lines.join('\n').slice(0, 5000);
  const result = await sendLineOAPush(lineUserId, message);
  if (!result.ok) console.error('LINE OA (System Owner daily) failed:', result.error);
}

/**
 * 5. Daily Email summary for System Owner - สรุปตามวัน ตามร้าน (ตามเลขผู้เสียภาษี) ในเดือน
 */
async function runDailySummaryEmailOwner() {
  const email = process.env.SYSTEM_OWNER_EMAIL;
  if (!email || !String(email).trim() || !sendEmailFn) return;

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const stores = await getAllStores();
  const bodyParts = [
    `สรุปการขอใบกำกับภาษี / e-VAT ประจำเดือน ${month}/${year} (System Owner)`,
    'ตามเลขผู้เสียภาษีของทุกร้านค้า',
    ''
  ];

  for (const store of stores) {
    const rows = await getMonthlyStatsByDay(store.pos_tax_id, store.branch_no, year, month);
    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    const tableRows = rows
      .filter((r) => r.invoiceTotal > 0 || r.touristTotal > 0 || r.invoicePending > 0 || r.touristPending > 0)
      .map(
        (r) =>
          `${r.date} | ใบกำกับ: ${r.invoiceTotal} (บริการแล้ว ${r.invoiceServed} ค้าง ${r.invoicePending}) | e-VAT: ${r.touristTotal} (บริการแล้ว ${r.touristServed} ค้าง ${r.touristPending})`
      );
    bodyParts.push(`--- ${storeName} ---`);
    if (tableRows.length === 0) bodyParts.push('ไม่มีคำขอในเดือนนี้');
    else bodyParts.push('วันที่ | ใบกำกับภาษีเต็มรูป | e-VAT / Tourist', ...tableRows);
    bodyParts.push('');
  }

  const body = bodyParts.join('\n');
  try {
    await sendEmailFn({
      to: email,
      subject: `สรุปใบกำกับภาษี/ e-VAT ทุกร้าน (System Owner) ${year}-${String(month).padStart(2, '0')}`,
      text: body
    });
  } catch (e) {
    console.error('Email (System Owner) failed:', e.message);
  }
}

/**
 * Daily SMS summary - ส่งสิ้นวัน ให้ผู้จัดการร้านที่เปิด event daily_summary_sms และมีเบอร์โทร
 */
async function runDailySummarySms() {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10);
  const managers = await getStoreManagersWithSmsEvent('daily_summary_sms');
  const stores = await getStoresWithManagers();

  for (const store of stores) {
    const stats = await getDailyStatsForStore(store.pos_tax_id, store.branch_no, dateStr);
    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    const message = [
      `สรุปประจำวัน ${formatDateThai(dateStr)}`,
      `ร้าน: ${storeName}`,
      `ใบกำกับ: ขอ ${stats.invoiceTotal} บริการแล้ว ${stats.invoiceServed} ค้าง ${stats.invoicePending}`,
      `e-VAT: ขอ ${stats.touristTotal} บริการแล้ว ${stats.touristServed} ค้าง ${stats.touristPending}`,
      `รวมค้างบริการ: ${stats.totalPending} รายการ`
    ].join('\n');

    const recipients = managers.filter((m) => m.pos_tax_id === store.pos_tax_id);
    for (const rec of recipients) {
      if (rec.phone) {
        const result = await sendSmsViaWebhook(rec.phone, message);
        if (!result.ok) console.error(`SMS (daily summary) failed for ${rec.email}:`, result.error);
      }
    }
  }
}

/**
 * No-activity SMS alert - แจ้งเมื่อไม่มีคำขอเกิน 1 วัน (ทาง SMS)
 */
async function runNoActivityAlertSms() {
  const managers = await getStoreManagersWithSmsEvent('no_activity_alert_sms');
  const stores = await getStoresWithManagers();
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  for (const store of stores) {
    const lastAt = await getLastActivityAt(store.pos_tax_id, store.branch_no);
    if (lastAt === null) continue;
    if (lastAt >= oneDayAgo) continue;

    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    const message = [
      `แจ้งเตือน: ไม่มีคำขอใบกำกับภาษีหรือ e-VAT เกิน 1 วัน`,
      `ร้าน: ${storeName}`,
      `คำขอล่าสุด: ${formatDateThai(lastAt)}`
    ].join('\n');

    const recipients = managers.filter((m) => m.pos_tax_id === store.pos_tax_id);
    for (const rec of recipients) {
      if (rec.phone) {
        const result = await sendSmsViaWebhook(rec.phone, message);
        if (!result.ok) console.error(`SMS (no-activity) failed for ${rec.email}:`, result.error);
      }
    }
  }
}

/**
 * 3. No-activity LINE alert - แจ้งเมื่อไม่มีคำขอเกิน 1 วัน
 */
async function runNoActivityAlertLine() {
  const managers = await getStoreManagersWithLineNotifyEvent('no_activity_alert_line');
  const stores = await getStoresWithManagers();
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  for (const store of stores) {
    const lastAt = await getLastActivityAt(store.pos_tax_id, store.branch_no);
    if (lastAt === null) continue;
    if (lastAt >= oneDayAgo) continue;

    const storeName = store.store_name || `${store.pos_tax_id} สาขา ${store.branch_no}`;
    const message = [
      `⚠️ แจ้งเตือน: ไม่มีคำขอใบกำกับภาษีหรือ e-VAT เกิน 1 วัน`,
      `ร้าน: ${storeName}`,
      `คำขอล่าสุด: ${formatDateThai(lastAt)}`
    ].join('\n');

    const recipients = managers.filter((m) => m.pos_tax_id === store.pos_tax_id);
    for (const rec of recipients) {
      if (rec.line_user_id) {
        const result = await sendLineOAPush(rec.line_user_id, message);
        if (!result.ok) console.error(`LINE OA (no-activity) failed for ${rec.email}:`, result.error);
      }
    }
  }
}

async function runAll() {
  console.log('[daily-notify] Running daily summary LINE (store managers)...');
  await runDailySummaryLine();
  console.log('[daily-notify] Running daily summary Email (store managers)...');
  await runDailySummaryEmail();
  console.log('[daily-notify] Running daily summary LINE (System Owner)...');
  await runDailySummaryLineOwner();
  console.log('[daily-notify] Running daily summary Email (System Owner)...');
  await runDailySummaryEmailOwner();
  console.log('[daily-notify] Running no-activity LINE alert...');
  await runNoActivityAlertLine();
  console.log('[daily-notify] Running daily summary SMS...');
  await runDailySummarySms();
  console.log('[daily-notify] Running no-activity SMS alert...');
  await runNoActivityAlertSms();
  console.log('[daily-notify] Done.');
}

module.exports = {
  runDailySummaryLine,
  runDailySummaryEmail,
  runDailySummaryLineOwner,
  runDailySummaryEmailOwner,
  runNoActivityAlertLine,
  runDailySummarySms,
  runNoActivityAlertSms,
  runAll,
  setEmailSender
};
