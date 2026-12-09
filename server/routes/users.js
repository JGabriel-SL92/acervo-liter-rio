const express = require('express');
const bcrypt = require('bcryptjs');
const { HttpError, asyncRoute } = require('../lib/errors');
const {
  userPublicSelect,
  requirePlainObject,
  requireNonEmptyString,
  requireValidEmail,
  requirePassword,
  requireValidRole,
  syncOverdueLoans,
} = require('../lib/validation');

const USER_PATCH_FIELDS = ['name', 'email', 'password', 'role', 'active'];

/**
 * Creates Super Admin user management routes.
 */
function createUsersRouter(prisma, authenticate, requireRoles) {
  const router = express.Router();
  router.use(authenticate, requireRoles('SUPER_ADMIN'));

  router.get(
    '/',
    asyncRoute(async (_req, res) => {
      const users = await prisma.user.findMany({
        select: userPublicSelect,
        orderBy: { createdAt: 'desc' },
      });
      return res.json({ users });
    })
  );

  router.post(
    '/',
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const name = requireNonEmptyString(body.name, 'Nome');
      const email = requireValidEmail(body.email);
      const password = requirePassword(body.password);
      const role = body.role !== undefined ? requireValidRole(body.role) : 'NORMAL';

      if (body.active !== undefined && typeof body.active !== 'boolean') {
        throw new HttpError(400, 'Status ativo deve ser verdadeiro ou falso.');
      }
      const active = body.active !== undefined ? body.active : true;

      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) {
        throw new HttpError(409, 'Email já cadastrado.');
      }

      const user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash: await bcrypt.hash(password, 12),
          role,
          active,
        },
        select: userPublicSelect,
      });

      return res.status(201).json({ user });
    })
  );

  router.patch(
    '/:id',
    asyncRoute(async (req, res) => {
      const body = requirePlainObject(req.body);
      const hasKnownField = USER_PATCH_FIELDS.some((field) => body[field] !== undefined);
      if (!hasKnownField) {
        throw new HttpError(400, 'Nenhum campo válido informado para atualização.');
      }

      const data = {};
      if (body.name !== undefined) data.name = requireNonEmptyString(body.name, 'Nome');
      if (body.email !== undefined) data.email = requireValidEmail(body.email);
      if (body.role !== undefined) data.role = requireValidRole(body.role);
      if (body.active !== undefined) {
        if (typeof body.active !== 'boolean') {
          throw new HttpError(400, 'Status ativo deve ser verdadeiro ou falso.');
        }
        data.active = body.active;
      }

      if (body.password !== undefined) {
        if (typeof body.password !== 'string') {
          throw new HttpError(400, 'Senha deve ser um texto válido.');
        }
        // Empty string leaves current password unchanged on edit forms
        if (body.password.length > 0) {
          requirePassword(body.password);
          data.passwordHash = await bcrypt.hash(body.password, 12);
        }
      }

      await syncOverdueLoans(prisma);

      const updatedUser = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${req.params.id} FOR UPDATE`;

        const existing = await tx.user.findUnique({ where: { id: req.params.id } });
        if (!existing) {
          throw new HttpError(404, 'Usuário não encontrado.');
        }

        const isSelf = existing.id === req.user.id;
        if (isSelf && ((data.role && data.role !== req.user.role) || data.active === false)) {
          throw new HttpError(
            409,
            'Você não pode alterar seu próprio perfil ou desativar sua própria conta.'
          );
        }

        if (data.email && data.email !== existing.email) {
          const emailOwner = await tx.user.findUnique({ where: { email: data.email } });
          if (emailOwner && emailOwner.id !== existing.id) {
            throw new HttpError(409, 'Email já cadastrado.');
          }
        }

        if (data.active === false && existing.active) {
          const openLoans = await tx.loan.count({
            where: {
              userId: existing.id,
              status: { in: ['ACTIVE', 'OVERDUE'] },
            },
          });
          if (openLoans > 0) {
            throw new HttpError(
              409,
              'Não é possível desativar usuário com empréstimos ativos ou atrasados.'
            );
          }
        }

        return tx.user.update({
          where: { id: existing.id },
          data,
          select: userPublicSelect,
        });
      });

      return res.json({ user: updatedUser });
    })
  );

  router.delete(
    '/:id',
    asyncRoute(async (req, res) => {
      await syncOverdueLoans(prisma);

      const deactivated = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${req.params.id} FOR UPDATE`;

        const existing = await tx.user.findUnique({ where: { id: req.params.id } });
        if (!existing) {
          throw new HttpError(404, 'Usuário não encontrado.');
        }

        if (existing.id === req.user.id) {
          throw new HttpError(409, 'Você não pode desativar sua própria conta.');
        }

        if (!existing.active) {
          throw new HttpError(409, 'Usuário já está inativo.');
        }

        const openLoans = await tx.loan.count({
          where: {
            userId: existing.id,
            status: { in: ['ACTIVE', 'OVERDUE'] },
          },
        });
        if (openLoans > 0) {
          throw new HttpError(
            409,
            'Não é possível desativar usuário com empréstimos ativos ou atrasados.'
          );
        }

        return tx.user.update({
          where: { id: existing.id },
          data: { active: false },
          select: userPublicSelect,
        });
      });

      return res.json({ user: deactivated });
    })
  );

  return router;
}

module.exports = { createUsersRouter };
