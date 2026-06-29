require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const { testConnection }         = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const { apiLimiter }             = require('./middleware/rateLimitMiddleware');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Catch unhandled errors ──────────────────────────────────
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);
  process.exit(1);
});

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin:         process.env.NODE_ENV === 'production' ? process.env.FRONTEND_URL : '*',
  methods:        ['GET','POST','PUT','PATCH','DELETE'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// ── Static files ────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ── API Rate Limit ──────────────────────────────────────────
app.use('/api', apiLimiter);

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/authRoutes'));
app.use('/api/users',         require('./routes/userRoutes'));
app.use('/api/products',      require('./routes/productRoutes'));
app.use('/api/search',        require('./routes/searchRoutes'));
app.use('/api/wishlist',      require('./routes/wishlistRoutes'));
app.use('/api/reservations',  require('./routes/reservationRoutes'));
app.use('/api/chat',          require('./routes/chatRoutes'));
app.use('/api/reviews',       require('./routes/reviewRoutes'));
app.use('/api/donations',     require('./routes/donationRoutes'));
app.use('/api/dashboard',     require('./routes/dashboardRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reports',       require('./routes/reportRoutes'));
app.use('/api/transactions',  require('./routes/transactionRoutes'));

// ── Health ──────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Campus Exchange Hub API is running.', environment: process.env.NODE_ENV || 'development', timestamp: new Date().toISOString() });
});

// ── 404 for /api/* ──────────────────────────────────────────
app.use('/api', notFound);

// ── SPA fallback ────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Global error handler ────────────────────────────────────
app.use(errorHandler);

// ── Start ───────────────────────────────────────────────────
const startServer = async () => {
  await testConnection();
  app.listen(PORT, () => {
    console.log('');
    console.log('🚀 Campus Exchange Hub is running');
    console.log(`   Local:       http://localhost:${PORT}`);
    console.log(`   Frontend:    ${path.join(__dirname, '../frontend')}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('');
  });
};

startServer();