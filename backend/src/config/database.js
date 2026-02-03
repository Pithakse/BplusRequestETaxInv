const sql = require('mssql');
require('dotenv').config();

const config = {
  server: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 1433,
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tax_invoice_db',
  options: {
    encrypt: true,
    trustServerCertificate: true, // Set to false in production with valid cert
    enableArithAbort: true
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool = null;

const getPool = async () => {
  if (!pool) {
    pool = await sql.connect(config);
    console.log('✅ Connected to MSSQL database');
  }
  return pool;
};

const query = async (queryString, params = {}) => {
  const pool = await getPool();
  const request = pool.request();
  
  // Add parameters
  Object.entries(params).forEach(([key, value]) => {
    request.input(key, value);
  });
  
  return await request.query(queryString);
};

const closePool = async () => {
  if (pool) {
    await pool.close();
    pool = null;
    console.log('❌ Disconnected from MSSQL database');
  }
};

module.exports = {
  sql,
  getPool,
  query,
  closePool,
  config
};
