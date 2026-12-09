
# BiblioLab

## Requisitos

- Node.js 20 ou superior e npm
- PostgreSQL local

## Configuração local

1. Instale e inicie o PostgreSQL. Crie um banco chamado `bibliolab` e um usuário com acesso a ele.
2. Copie `server/.env.example` para `server/.env` e ajuste `DATABASE_URL`, `JWT_SECRET` e as variáveis `ADMIN_*`. Não compartilhe nem versione `server/.env`.
3. Instale as dependências:

   ```bash
   npm install
   ```

4. Gere o cliente Prisma e aplique as migrações:

   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

5. Crie o super administrador inicial:

   ```bash
   npm run prisma:seed
   ```

6. Inicie a API e o frontend em terminais separados:

   ```bash
   npm run server
   npm run dev
   ```

O seed pode ser executado novamente sem redefinir a senha de um super administrador já existente. Use somente credenciais locais fortes e mantenha o arquivo `.env` fora do Git.

## Validação e produção

Execute os testes automatizados com `npm test`. Para implantação, backups e recomendações de segurança, consulte [docs/producao.md](docs/producao.md).
  