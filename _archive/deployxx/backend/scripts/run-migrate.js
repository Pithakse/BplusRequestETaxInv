/**
 * Standalone migration runner for delivery package (no source).
 * Reads migrations from ../migrations/*.sql (relative to this script).
 * Usage: node scripts/run-migrate.js (from backend root)
 */
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const sql = require('mssql');

const migrationsDir = path.join(__dirname, '..', 'migrations');

async function runMigrations() {
  console.log('🚀 Starting database migrations...\n');

  const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 1433,
    database: process.env.DB_NAME || 'tax_invoice_db',
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
      enableArithAbort: true,
    },
  };

  let pool;
  try {
    pool = await sql.connect(config);
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  }

  try {
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found:', migrationsDir);
      return;
    }
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      console.log('No migration files found.');
      return;
    }

    for (const file of files) {
      console.log(`📄 Running migration: ${file}`);
      const filePath = path.join(migrationsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const batches = content.split(/\bGO\b/i).filter((b) => b.trim());
      for (const batch of batches) {
        if (batch.trim()) {
          await pool.request().query(batch);
        }
      }
      console.log(`✅ Completed: ${file}\n`);
    }
    console.log('🎉 All migrations completed successfully!');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    await pool.close();
  }
}

runMigrations();
