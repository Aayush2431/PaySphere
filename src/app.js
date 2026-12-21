import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { ApiResponse } from './utils/ApiResponse.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import transferRoutes from './routes/transfer.routes.js';
import qrRoutes from './routes/qr.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

// Trust proxy (required for Render / Vercel rate limiting & secure cookies)
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet());

// CORS configuration allowing HttpOnly cookies
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  })
);

// Global API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', apiLimiter);

// Request body parsing (rawBody preserved for Razorpay webhook signature verification)
app.use(
  express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith('/api/payments/webhook')) {
        req.rawBody = buf.toString();
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Prevent NoSQL injection
app.use((req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  if (req.query) mongoSanitize.sanitize(req.query);
  next();
});

// HTTP request logging in development
if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      {
        service: 'PaySphere API',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
      },
      'PaySphere backend is operational'
    )
  );
});

// Phase 3 API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);


app.use('/api/wallet', walletRoutes);
app.use('/api/transfers', transferRoutes);

app.use('/api/qr', qrRoutes);

app.use('/api/payments', paymentRoutes);

app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// 404 and Global Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;