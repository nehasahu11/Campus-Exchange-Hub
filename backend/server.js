require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const { testConnection } = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');

// ─── Route Imports ────────────────────────────────────────────────────────────
const authRoutes         = require('./routes/authRoutes');
const userRoutes         = require('./routes/userRoutes');
const productRoutes      = require('./routes/productRoutes');
const searchRoutes       = require('./routes/searchRoutes');
const wishlistRoutes     = require('./routes/wishlistRoutes');
const reservationRoutes  = require('./routes/reservationRoutes');
const chatRoutes         = require('./routes/chatRoutes');
const reviewRoutes       = require('./routes/reviewRoutes');
const donationRoutes     = require('./routes/donationRoutes');
const dashboardRoutes    = require('./routes/dashboardRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const transactionRoutes  = require('./routes/transactionRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Global Middleware ────────────────────────────────────────────────────────
app.use(cors({
  origin:         process.env.NODE_ENV === 'production'
                    ? process.env.FRONTEND_URL
                    : '*',
  methods:        ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Serve Frontend Static Files ──────────────────────────────────────────────
// express.static handles all .html, .css, .js, and image file requests
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/products',      productRoutes);
app.use('/api/search',        searchRoutes);
app.use('/api/wishlist',      wishlistRoutes);
app.use('/api/reservations',  reservationRoutes);
app.use('/api/chat',          chatRoutes);
app.use('/api/reviews',       reviewRoutes);
app.use('/api/donations',     donationRoutes);
app.use('/api/dashboard',     dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/transactions',  transactionRoutes);

// ─── API Health Check ─────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Campus Exchange Hub API is running.',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ─── API 404 Handler ──────────────────────────────────────────────────────────
// Fires only for /api/* routes that don't match anything above
app.use('/api', notFound);

// ─── SPA Fallback ─────────────────────────────────────────────────────────────
// For any non-API URL that wasn't served as a static file, serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// Must be last — handles all errors passed via next(err)
app.use(errorHandler);

// ─── Server Startup ───────────────────────────────────────────────────────────
const startServer = async () => {
  await testConnection(); // Will exit process if DB is unreachable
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