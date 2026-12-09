require('dotenv').config({ path: 'server/.env' });

const { PrismaClient } = require('@prisma/client');
const { createApp } = require('./app');
const { getJwtSecret } = require('./lib/auth');

getJwtSecret();

const prisma = new PrismaClient();
const app = createApp(prisma);
const port = Number(process.env.PORT || 3001);

const server = app.listen(port, () => {
  console.log(`API BiblioLab disponível em http://localhost:${port}`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
