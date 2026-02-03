require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { getPool, closePool } = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const usersRoutes = require('./routes/users.routes');
const buyersRoutes = require('./routes/buyers.routes');
const posStoresRoutes = require('./routes/pos-stores.routes');
const invoiceRequestsRoutes = require('./routes/invoice-requests.routes');
const invoiceItemsRoutes = require('./routes/invoice-items.routes');
const invoiceSummariesRoutes = require('./routes/invoice-summaries.routes');
const shortInvoicesRoutes = require('./routes/short-invoices.routes');
const publicRoutes = require('./routes/public.routes');
const registryRoutes = require('./routes/registry.routes');
const touristVatRefundsRoutes = require('./routes/tourist-vat-refunds.routes');
const profileRoutes = require('./routes/profile.routes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging (development only)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// Root - แสดงข้อมูล server พื้นฐาน
app.get('/', (req, res) => {
  res.json({
    name: 'Tax Invoice API',
    status: 'running',
    health: '/health',
    apiDocs: '/api-docs',
    timestamp: new Date().toISOString()
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/buyers', buyersRoutes);
app.use('/api/pos-stores', posStoresRoutes);
app.use('/api/invoice-requests', invoiceRequestsRoutes);
app.use('/api/invoice-items', invoiceItemsRoutes);
app.use('/api/invoice-summaries', invoiceSummariesRoutes);
app.use('/api/short-invoices', shortInvoicesRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/registry', registryRoutes);
app.use('/api/tourist-vat-refunds', touristVatRefundsRoutes);
app.use('/api/profile', profileRoutes);

// Also mount invoice items and summaries under invoice-requests for nested routes
app.use('/api/invoice-requests', invoiceItemsRoutes);
app.use('/api/invoice-requests', invoiceSummariesRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await getPool();
    console.log('✅ Database connection established');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, shutting down...');
  await closePool();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Received SIGINT, shutting down...');
  await closePool();
  process.exit(0);
});

startServer();
