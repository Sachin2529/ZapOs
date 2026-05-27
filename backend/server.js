const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { initializeDatabase } = require('./config/database');
const logger = require('./middleware/logger.middleware');
const { errorHandler, notFoundHandler } = require('./middleware/error.middleware');
const { authenticate } = require('./middleware/auth.middleware');

// Import routes
const stockRoutes = require('./routes/stock.routes');
const salesRoutes = require('./routes/sales.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const aiRoutes = require('./routes/ai.routes');
const searchRoutes = require('./routes/search.routes');
const whatsappRoutes = require('./routes/whatsapp.routes');
const settingsRoutes = require('./routes/settings.routes');
const stockItemsRoutes = require('./routes/stockItems.routes');
const authRoutes = require('./routes/auth.routes');
const superadminRoutes = require('./routes/superadmin.routes');
const ownerRoutes = require('./routes/owner.routes');

const app = express();

// Middleware
app.use(cors({
  origin: config.allowedOrigins,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(logger);

// Health check (no auth needed)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Public routes (no auth)
app.use('/api/auth', authRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/receipts', express.static(require('path').join(__dirname, 'receipts')));

// Protected routes (auth required)
app.use('/api/stock', authenticate, stockRoutes);
app.use('/api/sales', authenticate, salesRoutes);
app.use('/api/reports', authenticate, analyticsRoutes);
app.use('/api/ai', authenticate, aiRoutes);
app.use('/api/search', authenticate, searchRoutes);
app.use('/api/settings', authenticate, settingsRoutes);
app.use('/api/stock-items', authenticate, stockItemsRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/owner', ownerRoutes);

// Legacy checkout endpoint (auth required)
app.post('/api/checkout', authenticate, async (req, res, next) => {
  try {
    const SalesController = require('./controllers/sales.controller');
    await SalesController.checkout(req, res);
  } catch (error) {
    next(error);
  }
});

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Initialize database and start server
const startServer = async () => {
  try {
    await initializeDatabase();

    const baileysWhatsApp = require('./services/baileys-whatsapp.service');
    console.log('📱 Initializing WhatsApp Baileys...');
    baileysWhatsApp.initialize().catch(error => {
      console.error('⚠️  WhatsApp initialization failed:', error.message);
      console.log('💡 WhatsApp will use fallback mode (wa.me links)');
    });

    const port = config.port;
    app.listen(port, () => {
      console.log('\n🚀 ZapOs Backend Server');
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`✅ Server running on port ${port}`);
      console.log(`🌐 http://localhost:${port}`);
      console.log(`🗄️  Database: Supabase cloud`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
      console.log(`💡 ZapOs - Ask your business, it answers`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

startServer();

module.exports = app;