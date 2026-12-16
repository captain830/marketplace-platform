import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import authRoutes from './routes/auth';
import categoriesRoutes from './routes/categories';
import productsRoutes from './routes/products';
import storesRoutes from './routes/stores';
import wishlistRoutes from './routes/wishlist';
import vendorRoutes from './routes/vendor';
import vendorProductsRoutes from './routes/vendorProducts';
import vendorOrdersRoutes from './routes/vendorOrders';
import adminRoutes from './routes/admin';
import uploadsRoutes from './routes/uploads';
import cartRoutes from './routes/cart';
import checkoutRoutes from './routes/checkout';
import ordersRoutes from './routes/orders';
import paymentsRoutes from './routes/payments';
import webhooksRoutes from './routes/webhooks';
import revenueRoutes from './routes/revenue';
import walletRoutes from './routes/wallet';
import reviewsRoutes from './routes/reviews';
import notificationsRoutes from './routes/notifications';
import supportRoutes from './routes/support';
import profileRoutes from './routes/profile';
import analyticsRoutes from './routes/analytics';
import settingsRoutes from './routes/settings';
import refundsRoutes from './routes/refunds';
import disputesRoutes from './routes/disputes';

export function createApp() {
  const app = express();

  // ── Middleware FIRST
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));         // ← MUST be here
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  // ── Routes AFTER middleware
  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'marketplace-backend', env: env.NODE_ENV });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/products', productsRoutes);
  app.use('/api/stores', storesRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/vendor', vendorRoutes);
  app.use('/api/vendor/products', vendorProductsRoutes);
  app.use('/api/vendor/orders', vendorOrdersRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/uploads', uploadsRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/checkout', checkoutRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/webhooks', webhooksRoutes);
  app.use('/api/revenue', revenueRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/reviews', reviewsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/refunds', refundsRoutes);
  app.use('/api/disputes', disputesRoutes);
  
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  );

  return app;
}