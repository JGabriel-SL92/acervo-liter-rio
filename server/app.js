const express = require('express');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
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
  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({ message: 'Muitas tentativas. Aguarde antes de tentar novamente.' }),
  });
  const trustProxyHops = process.env.TRUST_PROXY_HOPS;

  if (trustProxyHops !== undefined && trustProxyHops !== '') {
    const hopCount = Number(trustProxyHops);
    if (!Number.isInteger(hopCount) || hopCount < 0) {
      throw new Error('TRUST_PROXY_HOPS deve ser um inteiro maior ou igual a zero.');
    }
    app.set('trust proxy', hopCount);
  }

  app.use(cors({ origin: allowedOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/auth/login', authRateLimit);
  app.use('/api/auth/register', authRateLimit);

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
