/**
 * Migration Runner
 * Runs SQL migration files against the MSSQL database
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getPool, closePool } = require('../config/database');

const migrationsDir = path.join(__dirname);

async function runMigrations() {
  console.log('🚀 Starting database migrations...\n');
  
  try {
    const pool = await getPool();
    
    // Get all SQL files in migrations directory
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();
    
    if (files.length === 0) {
      console.log('No migration files found.');
      return;
    }
    
    for (const file of files) {
      console.log(`📄 Running migration: ${file}`);
      
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      
      // Split by GO statements for MSSQL batch execution
      const batches = sql.split(/\bGO\b/i).filter(batch => batch.trim());
      
      for (const batch of batches) {
        if (batch.trim()) {
          await pool.request().query(batch);
        }
      }
      
      console.log(`✅ Completed: ${file}\n`);
    }
    
    console.log('🎉 All migrations completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await closePool();
  }
}

runMigrations();
