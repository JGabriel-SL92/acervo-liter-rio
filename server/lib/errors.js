/**
 * HTTP error carrying a status code for API error responses.
 */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/**
 * Wraps an async Express route handler and forwards rejections to next().
 */
const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

/**
 * Translates known Prisma client errors into domain-appropriate HttpErrors.
 */
function mapPrismaError(error) {
  if (!error || typeof error !== 'object') {
    return null;
  }

  if (error.code === 'P2002') {
    const target = Array.isArray(error.meta?.target)
      ? error.meta.target.join(',')
      : String(error.meta?.target || '');

    if (target.includes('email')) {
      return new HttpError(409, 'Email já cadastrado.');
    }
    if (target.includes('isbn')) {
      return new HttpError(409, 'ISBN já cadastrado.');
    }
    return new HttpError(409, 'Registro duplicado.');
  }

  if (error.code === 'P2025') {
    return new HttpError(404, 'Registro não encontrado.');
  }

  if (error.code === 'P2034') {
    return new HttpError(409, 'Conflito de concorrência. Tente novamente.');
  }

  return null;
}

/**
 * Central Express error handler that hides internal details on unexpected errors.
 */
function errorHandler(error, _req, res, _next) {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'JSON inválido no corpo da requisição.' });
  }

  const mapped = error instanceof HttpError ? error : mapPrismaError(error);
  if (mapped) {
    return res.status(mapped.status).json({ message: mapped.message });
  }

  console.error(error);
  return res.status(500).json({ message: 'Erro interno do servidor.' });
}

module.exports = {
  HttpError,
  asyncRoute,
  mapPrismaError,
  errorHandler,
};
