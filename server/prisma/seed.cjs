require('dotenv').config({ path: 'server/.env' });

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD devem estar definidos em server/.env.');
  }

  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD deve ter pelo menos 12 caracteres.');
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    if (existingUser.role !== 'SUPER_ADMIN' || !existingUser.active) {
      throw new Error('O email configurado já pertence a um usuário que não é um super administrador ativo.');
    }

    console.log('O super administrador inicial já está provisionado.');
    return;
  }

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'SUPER_ADMIN',
      active: true,
    },
  });

  console.log('Super administrador inicial criado.');
}

main()
  .catch((error) => {
    console.error('Falha ao provisionar o super administrador:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
