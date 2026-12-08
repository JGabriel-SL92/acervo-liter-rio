const jwt = require('jsonwebtoken');
const { asyncRoute } = require('./errors');
const { userPublicSelect } = require('./validation');

/**
 * Resolves JWT_SECRET from environment or throws a configuration error.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET não configurado. Crie server/.env a partir de server/.env.example.');
  }
  return secret;
}

/**
 * Signs an 8-hour JWT containing the user ID and role.
 */
function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, getJwtSecret(), { expiresIn: '8h' });
}

/**
 * Builds authentication and role-based authorization middlewares bound to Prisma.
 */
function createAuthMiddleware(prisma) {
  const authenticate = asyncRoute(async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Autenticação necessária.' });
    }

    try {
      const payload = jwt.verify(authorization.slice(7), getJwtSecret());
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: userPublicSelect,
      });

      if (!user || !user.active) {
        return res.status(401).json({ message: 'Sessão inválida ou usuário inativo.' });
      }

      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ message: 'Token inválido ou expirado.' });
    }
  });

  const requireRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Você não tem permissão para esta ação.' });
    }
    return next();
  };

  return { authenticate, requireRoles };
}

module.exports = {
  getJwtSecret,
  signToken,
  createAuthMiddleware,
};
