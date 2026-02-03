/**
 * Run daily notify job (for cron).
 * Usage: from backend folder: npm run daily-notify
 *        or: node scripts/run-daily-notify.js
 * Schedule example (cron): 59 23 * * * (23:59 daily)
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { getPool, closePool } = require(path.join(__dirname, '..', 'src', 'config', 'database'));
const { runAll, setEmailSender } = require(path.join(__dirname, '..', 'src', 'jobs', 'daily-notify.job'));
const { sendEmail } = require(path.join(__dirname, '..', 'src', 'utils', 'mail'));

async function main() {
  try {
    await getPool();
    setEmailSender(sendEmail);
    await runAll();
  } catch (e) {
    console.error('daily-notify job failed:', e);
    process.exit(1);
  } finally {
    await closePool();
    process.exit(0);
  }
}

main();
