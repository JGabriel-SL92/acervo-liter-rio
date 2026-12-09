const express = require('express');
const { asyncRoute } = require('../lib/errors');
const { syncOverdueLoans } = require('../lib/validation');

/**
 * Creates administrative dashboard statistics routes.
 */
function createDashboardRouter(prisma, authenticate, requireRoles) {
  const router = express.Router();

  router.get(
    '/stats',
    authenticate,
    requireRoles('ADMIN', 'SUPER_ADMIN'),
    asyncRoute(async (_req, res) => {
      await syncOverdueLoans(prisma);

      const [bookAgg, activeLoans, overdueLoans, activeUsers] = await Promise.all([
        prisma.book.aggregate({
          where: { active: true },
          _count: { id: true },
          _sum: {
            totalQuantity: true,
            availableQuantity: true,
          },
        }),
        prisma.loan.count({
          where: { status: { in: ['ACTIVE', 'OVERDUE'] } },
        }),
        prisma.loan.count({
          where: { status: 'OVERDUE' },
        }),
        prisma.user.count({
          where: { active: true },
        }),
      ]);

      return res.json({
        stats: {
          totalBooks: bookAgg._count.id,
          totalCopies: bookAgg._sum.totalQuantity || 0,
          availableCopies: bookAgg._sum.availableQuantity || 0,
          activeLoans,
          overdueLoans,
          activeUsers,
        },
      });
    })
  );

  return router;
}

module.exports = { createDashboardRouter };
