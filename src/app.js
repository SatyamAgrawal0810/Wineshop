  import express from 'express';
  import dotenv from 'dotenv';
  dotenv.config();

  import connectDb from './shared/db.js';
  import cors from 'cors';
  import cookieParser from 'cookie-parser';
  import morgan from 'morgan';
  import helmet from 'helmet';
  import rateLimit from 'express-rate-limit';
  import { env } from './config/env.js';
  import { logger } from './shared/logger.js'; 
import { errorHandler } from './shared/utils/errorHandler.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// router imports
import authRoutes from './modules/auth/authRoutes.js';
import wineRoutes from './modules/products/wineRoutes.js';
import categoryRoutes from './modules/categories/categoryRoutes.js';
import orderRoutes from './modules/orders/orderRoutes.js';
import paymentRoutes from './modules/payments/paymentRoutes.js';
import blogRoutes from './modules/blogs/blogRoutes.js';
import uploadRoutes from './modules/uploads/uploadRoutes.js';

  // routers
  const app = express();
  const port = env.PORT || 3000;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],

        // Allow fonts and images
        imgSrc: [
          "'self'",
          "data:",
          "https:",
          "https://unsplash.com",
          "https://images.unsplash.com",
        ],
        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
          "data:",
        ],

        // ⚡ Allow inline styles (needed for many UI libs)
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],

        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdnjs.cloudflare.com"
        ],

        connectSrc: [
          "'self'",
          "https://wine-shop-server.onrender.com",
          "https://checkout.paystack.com",
        ],
        frameSrc: ["'self'", "https://checkout.paystack.com/"],
      },
    },
  })
);

  
  // CORS configuration with better production support
  const corsOptions = {
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      
      const allowedOrigins = [
        env.CLIENT_URL || 'http://localhost:5173',
        'http://localhost:5173',
        'http://localhost:3000',
        'https://localhost:5173', // For local HTTPS testing
        'https://wine-shop-kiz6.onrender.com',
      ];

      // In production, also allow same-origin requests (when frontend is served by backend)
      if (env.NODE_ENV === 'production') {
        return callback(null, true);
      }
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        console.log('CORS blocked origin:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['Set-Cookie'],
  };
  
  app.use(cors(corsOptions));
  
  // Trust proxy for proper cookie handling behind proxies (Render, Heroku, etc.)
  app.set('trust proxy', 1);

 app.use(express.json({
  verify: (req, res, buf) => {
    if (buf && buf.length) {
      req.rawBody = buf.toString("utf8");
    }
  },
  limit: "1mb"
}));

 app.use(express.urlencoded({ extended: true, verify: (req, res, buf) => { req.rawBody = buf.toString("utf8"); } }));
  app.use(cookieParser());
  
  // Add session configuration for better cookie handling
  app.use((req, res, next) => {
    // Set security headers for cookies
    res.header('Access-Control-Allow-Credentials', 'true');
    
    // Handle preflight requests 
    if (req.method === 'OPTIONS') {
      res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With');
      res.sendStatus(200);
    } else {
      next();
    }
  }); 
  app.use((req, res, next) => {
    // Set security headers for cookies
    res.header('Access-Control-Allow-Credentials', 'true');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With');
      res.sendStatus(200);
    } else {
      next();
    }
  });
  

  if (env.NODE_ENV === 'production') {
    app.use(morgan('combined'));
  } else {
    app.use(morgan('dev'));
  }

  // General API rate limiter - more generous for normal usage
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Increased for development and normal usage
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: '15 minutes'
    }
  });

  // More generous limiter for auth endpoints during development
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes  
    max: env.NODE_ENV === 'production' ? 100 : 500, // More generous in development
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication requests, please try again later.',
      retryAfter: '15 minutes'
    },
    // Skip rate limiting for specific OAuth endpoints in development
    skip: (req) => {
      if (env.NODE_ENV !== 'production') {
        // Skip rate limiting for Google OAuth in development
        return req.path.includes('/google');
      }
      return false;
    }
  });

  app.use('/api', generalLimiter);
  app.use('/api/auth', authLimiter);

  app.get('/healthz', (_, res) =>
    res.json({
      status: 'ok',
      uptime: process.uptime(),
    })
  );

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/wines', wineRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/blogs', blogRoutes);

  // Serve static files from React app in production
  if (env.NODE_ENV === 'production') {
    const publicPath = path.join(__dirname, '../public');
    app.use(express.static(publicPath));

    // Catch-all route to serve React app for any non-API routes (Express 5 compatible)
    // Use a regex to exclude API routes and avoid path-to-regexp '*' error
    app.get(/^\/(?!api).*$/, (req, res) => {
      res.sendFile(path.join(publicPath, 'index.html'));
    });
  }

  // global error handler
  app.use(errorHandler);

  const start = async () => {
    try {
      await connectDb();
      app.listen(port, () => {
        logger.info(`Server running on http://localhost:${env.PORT}`);
      });
    } catch (err) {
      logger.error('server failed to start', err);
      process.exit(1);
    }
  }; 

  // graceful shutdown
  process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down gracefully...');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down gracefully...');
    process.exit(0);
  }); 

  start();    