# Preparação do PostgreSQL local

## Pré-requisitos

- PostgreSQL instalado e em execução na porta `5432`.
- Banco `bibliolab` criado.
- Um usuário com permissão para criar e alterar tabelas nesse banco.
- Node.js e dependências do projeto instaladas.

## Configurar variáveis

Copie `server/.env.example` para `server/.env` e substitua os valores de exemplo:

- `DATABASE_URL`: conexão PostgreSQL local com o banco `bibliolab`.
- `JWT_SECRET`: segredo aleatório forte, com pelo menos 32 caracteres.
- `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`: dados do super administrador inicial. A senha deve ter pelo menos 12 caracteres.

Não versione nem compartilhe `server/.env`.

## Aplicar esquema e criar administrador

Execute na raiz do repositório:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

O seed cria um usuário `SUPER_ADMIN` ativo usando hash bcrypt. Se o email já pertencer a um super administrador ativo, o seed não altera a conta nem redefine a senha. Se pertencer a outro tipo de usuário ou estiver inativo, o seed falha para evitar alteração silenciosa de permissões.

## Executar a aplicação

Inicie a API e o frontend em terminais separados:

```bash
npm run server
npm run dev
```
