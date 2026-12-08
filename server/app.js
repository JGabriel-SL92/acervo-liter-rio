const express = require('express');
const cors = require('cors');
const { errorHandler, HttpError } = require('./lib/errors');
const { createAuthMiddleware } = require('./lib/auth');
const { createAuthRouter } = require('./routes/auth');
const { createBooksRouter } = require('./routes/books');
const { createLoansRouter } = require('./routes/loans');
const { createUsersRouter } = require('./routes/users');
const { createDashboardRouter } = require('./routes/dashboard');

/**
 * Builds and configures the Express application bound to the given Prisma instance.
 */
function createApp(prisma) {
  const app = express();
  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

  app.use(cors({ origin: allowedOrigin }));
  app.use(express.json({ limit: '1mb' }));

  const { authenticate, requireRoles } = createAuthMiddleware(prisma);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter(prisma, authenticate));
  app.use('/api/books', createBooksRouter(prisma, authenticate, requireRoles));
  app.use('/api/loans', createLoansRouter(prisma, authenticate, requireRoles));
  app.use('/api/users', createUsersRouter(prisma, authenticate, requireRoles));
  app.use('/api/dashboard', createDashboardRouter(prisma, authenticate, requireRoles));

  app.use('/api', (_req, _res, next) => {
    next(new HttpError(404, 'Rota não encontrada.'));
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
