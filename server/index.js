require('dotenv').config({ path: 'server/.env' });

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
const port = Number(process.env.PORT || 3001);
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error('JWT_SECRET não configurado. Crie server/.env a partir de server/.env.example.');
}

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: '8h' });

const publicUser = ({ passwordHash, ...user }) => user;

const authenticate = asyncRoute(async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Autenticação necessária.' });
  }

  try {
    const payload = jwt.verify(authorization.slice(7), jwtSecret);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) {
      return res.status(401).json({ message: 'Sessão inválida ou usuário inativo.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
});

const requireRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Você não tem permissão para esta ação.' });
  }
  next();
};

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ message: 'Nome, email e senha de 6 caracteres são obrigatórios.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (exists) return res.status(409).json({ message: 'Email já cadastrado.' });

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  res.status(201).json({ user: publicUser(user), token: signToken(user) });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email: String(email || '').trim().toLowerCase() } });
  if (!user || !user.active || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ message: 'Email ou senha incorretos.' });
  }
  res.json({ user: publicUser(user), token: signToken(user) });
}));

app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: publicUser(req.user) }));

app.get('/api/books', asyncRoute(async (_req, res) => {
  const books = await prisma.book.findMany({ orderBy: { title: 'asc' } });
  res.json({ books });
}));

app.post('/api/books', authenticate, requireRoles('ADMIN', 'SUPER_ADMIN'), asyncRoute(async (req, res) => {
  const { title, author, edition, coverUrl, totalQuantity, category, isbn, description } = req.body;
  if (!title || !author || !edition || !category || !Number.isInteger(totalQuantity) || totalQuantity < 1) {
    return res.status(400).json({ message: 'Título, autor, edição, categoria e quantidade válida são obrigatórios.' });
  }
  const book = await prisma.book.create({
    data: {
      title: title.trim(), author: author.trim(), edition: edition.trim(),
      coverUrl: coverUrl || null, totalQuantity, availableQuantity: totalQuantity,
      category: category.trim(), isbn: isbn || null, description: description || null,
    },
  });
  res.status(201).json({ book });
}));

app.get('/api/loans', authenticate, asyncRoute(async (req, res) => {
  const where = ['ADMIN', 'SUPER_ADMIN'].includes(req.user.role) ? {} : { userId: req.user.id };
  const loans = await prisma.loan.findMany({
    where,
    include: { book: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { takenAt: 'desc' },
  });
  res.json({ loans });
}));

app.post('/api/loans', authenticate, asyncRoute(async (req, res) => {
  const { bookId, notes } = req.body;
  const loan = await prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book || book.availableQuantity < 1) {
      const error = new Error('Livro não disponível para empréstimo.');
      error.status = 409;
      throw error;
    }
    const activeLoan = await tx.loan.findFirst({
      where: { bookId, userId: req.user.id, status: { in: ['ACTIVE', 'OVERDUE'] } },
    });
    if (activeLoan) {
      const error = new Error('Você já possui um empréstimo ativo deste livro.');
      error.status = 409;
      throw error;
    }
    await tx.book.update({ where: { id: bookId }, data: { availableQuantity: { decrement: 1 } } });
    return tx.loan.create({
      data: { bookId, userId: req.user.id, dueAt: new Date(Date.now() + 10 * 86400000), notes: notes || null },
      include: { book: true },
    });
  });
  res.status(201).json({ loan });
}));

app.patch('/api/loans/:id/return', authenticate, asyncRoute(async (req, res) => {
  const loan = await prisma.loan.findUnique({ where: { id: req.params.id } });
  if (!loan || (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role) && loan.userId !== req.user.id)) {
    return res.status(404).json({ message: 'Empréstimo não encontrado.' });
  }
  if (loan.status === 'RETURNED') return res.status(409).json({ message: 'Empréstimo já devolvido.' });
  const updated = await prisma.$transaction(async (tx) => {
    await tx.book.update({ where: { id: loan.bookId }, data: { availableQuantity: { increment: 1 } } });
    return tx.loan.update({ where: { id: loan.id }, data: { status: 'RETURNED', returnedAt: new Date() } });
  });
  res.json({ loan: updated });
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.status ? error.message : 'Erro interno do servidor.' });
});

const server = app.listen(port, () => console.log(`API BiblioLab disponível em http://localhost:${port}`));
const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
