const express = require('express');
const { HttpError, asyncRoute } = require('../lib/errors');
const {
  requirePlainObject,
  requireNonEmptyString,
  optionalNullableString,
  optionalCoverUrl,
  requirePositiveInt,
} = require('../lib/validation');

const BOOK_PATCH_FIELDS = [
  'title',
  'author',
  'edition',
  'coverUrl',
  'totalQuantity',
  'category',
  'isbn',
  'description',
];

/**
 * Creates book catalog and management routes.
 */
function createBooksRouter(prisma, authenticate, requireRoles) {
  const router = express.Router();
  const requireAdmin = requireRoles('ADMIN', 'SUPER_ADMIN');

  router.get(
    '/',
    asyncRoute(async (_req, res) => {
      const books = await prisma.book.findMany({
        where: { active: true },
        orderBy: { title: 'asc' },
      });
      return res.json({ books });
    })
  );

  router.post(
    '/',
    authenticate,
    requireAdmin,
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const title = requireNonEmptyString(body.title, 'Título');
      const author = requireNonEmptyString(body.author, 'Autor');
      const edition = requireNonEmptyString(body.edition, 'Edição');
      const category = requireNonEmptyString(body.category, 'Categoria');
      const totalQuantity = requirePositiveInt(body.totalQuantity, 'Quantidade total');
      const coverUrl = optionalCoverUrl(body.coverUrl) ?? null;
      const isbn = optionalNullableString(body.isbn, 'ISBN') ?? null;
      const description = optionalNullableString(body.description, 'Descrição') ?? null;

      if (isbn) {
        const duplicate = await prisma.book.findUnique({ where: { isbn } });
        if (duplicate) {
          throw new HttpError(409, 'ISBN já cadastrado.');
        }
      }

      const book = await prisma.book.create({
        data: {
          title,
          author,
          edition,
          coverUrl,
          totalQuantity,
          availableQuantity: totalQuantity,
          category,
          isbn,
          description,
          active: true,
        },
      });

      return res.status(201).json({ book });
    })
  );

  router.patch(
    '/:id',
    authenticate,
    requireAdmin,
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const hasKnownField = BOOK_PATCH_FIELDS.some((field) => body[field] !== undefined);
      if (!hasKnownField) {
        throw new HttpError(400, 'Nenhum campo válido informado para atualização.');
      }

      const data = {};
      if (body.title !== undefined) data.title = requireNonEmptyString(body.title, 'Título');
      if (body.author !== undefined) data.author = requireNonEmptyString(body.author, 'Autor');
      if (body.edition !== undefined) data.edition = requireNonEmptyString(body.edition, 'Edição');
      if (body.category !== undefined) data.category = requireNonEmptyString(body.category, 'Categoria');
      if (body.coverUrl !== undefined) data.coverUrl = optionalCoverUrl(body.coverUrl);
      if (body.isbn !== undefined) data.isbn = optionalNullableString(body.isbn, 'ISBN');
      if (body.description !== undefined) {
        data.description = optionalNullableString(body.description, 'Descrição');
      }
      if (body.totalQuantity !== undefined) {
        data.totalQuantity = requirePositiveInt(body.totalQuantity, 'Quantidade total');
      }

      const book = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Book" WHERE id = ${req.params.id} FOR UPDATE`;

        const existing = await tx.book.findUnique({ where: { id: req.params.id } });
        if (!existing || !existing.active) {
          throw new HttpError(404, 'Livro não encontrado.');
        }

        if (data.isbn) {
          const isbnOwner = await tx.book.findUnique({ where: { isbn: data.isbn } });
          if (isbnOwner && isbnOwner.id !== existing.id) {
            throw new HttpError(409, 'ISBN já cadastrado.');
          }
        }

        if (data.totalQuantity !== undefined) {
          const openLoans = await tx.loan.count({
            where: {
              bookId: existing.id,
              status: { in: ['ACTIVE', 'OVERDUE'] },
            },
          });

          if (data.totalQuantity < openLoans) {
            throw new HttpError(
              409,
              'A quantidade total não pode ser menor que os exemplares atualmente emprestados.'
            );
          }

          data.availableQuantity = data.totalQuantity - openLoans;
        }

        return tx.book.update({
          where: { id: existing.id },
          data,
        });
      });

      return res.json({ book });
    })
  );

  router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    asyncRoute(async (req, res) => {
      const book = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Book" WHERE id = ${req.params.id} FOR UPDATE`;

        const existing = await tx.book.findUnique({ where: { id: req.params.id } });
        if (!existing || !existing.active) {
          throw new HttpError(404, 'Livro não encontrado.');
        }

        const openLoans = await tx.loan.count({
          where: {
            bookId: existing.id,
            status: { in: ['ACTIVE', 'OVERDUE'] },
          },
        });

        if (openLoans > 0) {
          throw new HttpError(409, 'Não é possível remover livro com empréstimos ativos ou atrasados.');
        }

        return tx.book.update({
          where: { id: existing.id },
          data: { active: false },
        });
      });

      return res.json({ book });
    })
  );

  return router;
}

module.exports = { createBooksRouter };
