require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

// Middleware & Routes Imports
const { globalLimiter } = require('./middlewares/rateLimiter');
const { errorHandler } = require('./middlewares/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const accountRoutes = require('./routes/accountRoutes');
const postRoutes = require('./routes/postRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Services
const { initScheduler } = require('./services/postScheduler');

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure public directories exist
const uploadsDir = path.join(__dirname, 'public/uploads');
const reportsDir = path.join(__dirname, 'public/reports');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

// 1. Security Headers (Helmet configuration allowing cross-origin resource requests for images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// 2. CORS setup
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// 3. Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 4. Rate Limiter
app.use('/api', globalLimiter);

// 5. Expose Static Asset Routes
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/reports', express.static(path.join(__dirname, 'public/reports')));

// 6. Register API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Fallback Route for non-matching URLs
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}. Route not registered.`
  });
});

// 7. Global Error Handler
app.use(errorHandler);

// 8. Start server and launch scheduler
app.listen(PORT, async () => {
  console.log(`========================================================`);
  console.log(`🚀 Social Analytics Dashboard Server Running!`);
  console.log(`💻 Mode:        ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 Port:        ${PORT}`);
  console.log(`🌐 API Endpoint: http://localhost:${PORT}/api`);
  console.log(`========================================================`);

  // Test Database Connection
  const prisma = require('./config/db');
  try {
    await prisma.$connect();
    console.log(`📡 Database connection verified successfully!`);
  } catch (error) {
    console.log(`⚠️  Database Connection Failed!`);
    console.log(`   Please verify that your PostgreSQL server is online and the connection`);
    console.log(`   string in server/.env (DATABASE_URL) is correctly set.`);
    console.log(`   Prisma Client will reconnect automatically once the database is online.`);
  }

  // Initialize Post Scheduling Cron check
  initScheduler();
});

module.exports = app; // For testing
