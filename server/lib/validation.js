const { HttpError } = require('./errors');

const USER_ROLES = ['NORMAL', 'ADMIN', 'SUPER_ADMIN'];
const LOAN_DURATION_DAYS = 10;
const MAX_RENEWALS = 3;
const MIN_PASSWORD_LENGTH = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
};

const loanInclude = {
  book: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
};

/**
 * Ensures the request body is a non-null plain JSON object.
 */
function requirePlainObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Corpo da requisição inválido.');
  }
  return body;
}

/**
 * Validates and trims a required non-empty string field.
 */
function requireNonEmptyString(value, fieldLabel) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, `${fieldLabel} é obrigatório.`);
  }
  return value.trim();
}

/**
 * Validates an optional nullable string; empty strings normalize to null.
 */
function optionalNullableString(value, fieldLabel) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') {
    throw new HttpError(400, `${fieldLabel} deve ser um texto válido.`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Validates and normalizes an email address.
 */
function requireValidEmail(value) {
  const email = requireNonEmptyString(value, 'Email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new HttpError(400, 'Email inválido.');
  }
  return email;
}

/**
 * Validates a password string with minimum length requirement.
 */
function requirePassword(value, minLength = MIN_PASSWORD_LENGTH) {
  if (typeof value !== 'string' || value.length < minLength) {
    throw new HttpError(400, `A senha deve ter pelo menos ${minLength} caracteres.`);
  }
  return value;
}

/**
 * Validates a positive integer quantity.
 */
function requirePositiveInt(value, fieldLabel) {
  if (!Number.isInteger(value) || value < 1) {
    throw new HttpError(400, `${fieldLabel} deve ser um número inteiro maior ou igual a 1.`);
  }
  return value;
}

/**
 * Validates an optional cover URL allowing http(s) URLs or relative paths.
 */
function optionalCoverUrl(value) {
  const normalized = optionalNullableString(value, 'URL da capa');
  if (normalized === undefined || normalized === null) {
    return normalized;
  }

  const isRelativePath = normalized.startsWith('/');
  if (isRelativePath) {
    return normalized;
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return normalized;
    }
  } catch {
    // Handled below
  }

  throw new HttpError(400, 'URL da capa inválida. Use http://, https:// ou caminho relativo.');
}

/**
 * Validates a user role against allowed enum values.
 */
function requireValidRole(value) {
  if (typeof value !== 'string' || !USER_ROLES.includes(value)) {
    throw new HttpError(400, 'Perfil de usuário inválido.');
  }
  return value;
}

/**
 * Removes sensitive passwordHash before serializing a user object.
 */
function publicUser(user) {
  const { passwordHash: _ignored, ...safeUser } = user;
  return safeUser;
}

/**
 * Marks overdue ACTIVE loans whose due date has already elapsed.
 */
async function syncOverdueLoans(db) {
  await db.loan.updateMany({
    where: {
      status: 'ACTIVE',
      dueAt: { lt: new Date() },
    },
    data: { status: 'OVERDUE' },
  });
}

module.exports = {
  USER_ROLES,
  LOAN_DURATION_DAYS,
  MAX_RENEWALS,
  MIN_PASSWORD_LENGTH,
  userPublicSelect,
  loanInclude,
  requirePlainObject,
  requireNonEmptyString,
  optionalNullableString,
  requireValidEmail,
  requirePassword,
  requirePositiveInt,
  optionalCoverUrl,
  requireValidRole,
  publicUser,
  syncOverdueLoans,
};
