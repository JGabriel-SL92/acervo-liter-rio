const express = require('express');
const { HttpError, asyncRoute } = require('../lib/errors');
const {
  LOAN_DURATION_DAYS,
  MAX_RENEWALS,
  loanInclude,
  requirePlainObject,
  requireNonEmptyString,
  optionalNullableString,
  syncOverdueLoans,
} = require('../lib/validation');

const DAY_IN_MS = 86400000;

/**
 * Creates loan listing, borrowing, renewal and return routes.
 */
function createLoansRouter(prisma, authenticate, requireRoles) {
  const router = express.Router();
  const requireAdmin = requireRoles('ADMIN', 'SUPER_ADMIN');

  router.get(
    '/',
    authenticate,
    asyncRoute(async (req, res) => {
      await syncOverdueLoans(prisma);

      const where = ['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)
        ? {}
        : { userId: req.user.id };

      const loans = await prisma.loan.findMany({
        where,
        include: loanInclude,
        orderBy: { takenAt: 'desc' },
      });

      return res.json({ loans });
    })
  );

  router.post(
    '/',
    authenticate,
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const bookId = requireNonEmptyString(body.bookId, 'Livro');
      const notes = optionalNullableString(body.notes, 'Observações') ?? null;

      const loan = await prisma.$transaction(async (tx) => {
        // Serialize concurrent loan attempts by the same user to avoid duplicate active loans
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${req.user.id} FOR UPDATE`;

        const book = await tx.book.findUnique({ where: { id: bookId } });
        if (!book || !book.active) {
          throw new HttpError(404, 'Livro não encontrado.');
        }

        const existingLoan = await tx.loan.findFirst({
          where: {
            bookId,
            userId: req.user.id,
            status: { in: ['ACTIVE', 'OVERDUE'] },
          },
        });
        if (existingLoan) {
          throw new HttpError(409, 'Você já possui um empréstimo ativo deste livro.');
        }

        // Conditional atomic update guards against concurrent overselling of the last copy
        const decremented = await tx.book.updateMany({
          where: {
            id: bookId,
            active: true,
            availableQuantity: { gt: 0 },
          },
          data: {
            availableQuantity: { decrement: 1 },
          },
        });
        if (decremented.count === 0) {
          throw new HttpError(409, 'Livro não disponível para empréstimo.');
        }

        return tx.loan.create({
          data: {
            bookId,
            userId: req.user.id,
            dueAt: new Date(Date.now() + LOAN_DURATION_DAYS * DAY_IN_MS),
            renewals: 0,
            maxRenewals: MAX_RENEWALS,
            status: 'ACTIVE',
            notes,
          },
          include: loanInclude,
        });
      });

      return res.status(201).json({ loan });
    })
  );

  router.patch(
    '/:id/renew',
    authenticate,
    asyncRoute(async (req, res) => {
      await syncOverdueLoans(prisma);

      const updatedLoan = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Loan" WHERE id = ${req.params.id} FOR UPDATE`;

        const loan = await tx.loan.findUnique({ where: { id: req.params.id } });
        if (!loan) {
          throw new HttpError(404, 'Empréstimo não encontrado.');
        }

        if (loan.userId !== req.user.id) {
          throw new HttpError(403, 'Apenas o titular do empréstimo pode renová-lo.');
        }

        if (loan.status === 'RETURNED') {
          throw new HttpError(409, 'Empréstimo já devolvido.');
        }

        if (loan.status === 'OVERDUE' || loan.dueAt < new Date()) {
          throw new HttpError(409, 'Empréstimos atrasados não podem ser renovados.');
        }

        if (loan.renewals >= loan.maxRenewals) {
          throw new HttpError(409, 'Limite máximo de 3 renovações atingido.');
        }

        const nextDueAt = new Date(loan.dueAt.getTime() + LOAN_DURATION_DAYS * DAY_IN_MS);
        const renewed = await tx.loan.updateMany({
          where: {
            id: loan.id,
            userId: req.user.id,
            status: 'ACTIVE',
            renewals: { lt: loan.maxRenewals },
          },
          data: {
            renewals: { increment: 1 },
            dueAt: nextDueAt,
          },
        });

        if (renewed.count === 0) {
          throw new HttpError(409, 'Não foi possível renovar este empréstimo.');
        }

        return tx.loan.findUnique({
          where: { id: loan.id },
          include: loanInclude,
        });
      });

      return res.json({ loan: updatedLoan });
    })
  );

  router.patch(
    '/:id/return',
    authenticate,
    requireAdmin,
    asyncRoute(async (req, res) => {
      const updatedLoan = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Loan" WHERE id = ${req.params.id} FOR UPDATE`;

        const loan = await tx.loan.findUnique({ where: { id: req.params.id } });
        if (!loan) {
          throw new HttpError(404, 'Empréstimo não encontrado.');
        }

        if (loan.status === 'RETURNED') {
          throw new HttpError(409, 'Empréstimo já devolvido.');
        }

        const returned = await tx.loan.updateMany({
          where: {
            id: loan.id,
            status: { in: ['ACTIVE', 'OVERDUE'] },
          },
          data: {
            status: 'RETURNED',
            returnedAt: new Date(),
          },
        });

        if (returned.count === 0) {
          throw new HttpError(409, 'Empréstimo já devolvido.');
        }

        await tx.$executeRaw`
          UPDATE "Book"
          SET "availableQuantity" = LEAST("totalQuantity", "availableQuantity" + 1)
          WHERE id = ${loan.bookId}
        `;

        return tx.loan.findUnique({
          where: { id: loan.id },
          include: loanInclude,
        });
      });

      return res.json({ loan: updatedLoan });
    })
  );

  return router;
}

module.exports = { createLoansRouter };
