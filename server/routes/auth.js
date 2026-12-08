const express = require('express');
const bcrypt = require('bcryptjs');
const { asyncRoute } = require('../lib/errors');
const { signToken } = require('../lib/auth');
const {
  userPublicSelect,
  requirePlainObject,
  requireNonEmptyString,
  requireValidEmail,
  requirePassword,
  publicUser,
} = require('../lib/validation');

/**
 * Creates authentication routes (register, login, me).
 */
function createAuthRouter(prisma, authenticate) {
  const router = express.Router();

  router.post(
    '/register',
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const name = requireNonEmptyString(body.name, 'Nome');
      const email = requireValidEmail(body.email);
      const password = requirePassword(body.password, 6);

      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) {
        return res.status(409).json({ message: 'Email já cadastrado.' });
      }

      const user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash: await bcrypt.hash(password, 12),
          // Force NORMAL role and active status regardless of client payload
          role: 'NORMAL',
          active: true,
        },
        select: userPublicSelect,
      });

      return res.status(201).json({ user, token: signToken(user) });
    })
  );

  router.post(
    '/login',
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const email = requireValidEmail(body.email);
      if (typeof body.password !== 'string' || body.password.length === 0) {
        return res.status(400).json({ message: 'Email e senha são obrigatórios.' });
      }

      const user = await prisma.user.findUnique({ where: { email } });
      const passwordMatches = user
        ? await bcrypt.compare(body.password, user.passwordHash)
        : false;

      if (!user || !user.active || !passwordMatches) {
        return res.status(401).json({ message: 'Email ou senha incorretos.' });
      }

      return res.json({ user: publicUser(user), token: signToken(user) });
    })
  );

  router.get('/me', authenticate, (req, res) => {
    return res.json({ user: req.user });
  });

  return router;
}

module.exports = { createAuthRouter };
