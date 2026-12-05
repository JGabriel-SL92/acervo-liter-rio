# Mapeamento de dados da API

## Livro
- titulo → title
- autor → author
- edicao → edition
- urlCapa → coverUrl
- quantidadeTotal → totalQuantity
- quantidadeDisponivel → availableQuantity
- categoria → category
- criadoEm → createdAt

## Empréstimo
- livroId → bookId
- usuarioId → userId
- dataRetirada → takenAt
- dataDevolucaoPrevista → dueAt
- dataDevolucaoReal → returnedAt
- renovacoes → renewals
- observacoes → notes

Os campos livroTitulo, usuarioNome e usuarioEmail vêm das relações com Book e User.

## Usuário
- nome → name
- tipo → role
- ativo → active
- criadoEm → createdAt

A senha é enviada somente no cadastro/login e armazenada como hash. A API nunca deve retornar senha ou passwordHash.

## Valores de status
- ativo → ACTIVE
- atrasado → OVERDUE
- devolvido → RETURNED

## Valores de perfil
- normal → NORMAL
- admin → ADMIN
- super_admin → SUPER_ADMIN
## Permissões

- Público: `GET /api/health`, `GET /api/books`, cadastro e login.
- Usuário autenticado: consultar próprio perfil, consultar próprios empréstimos e solicitar empréstimos.
- Admin e Super Admin: gerenciar livros, consultar empréstimos de todos os usuários e registrar devoluções.
- Super Admin: gerenciar usuários e consultar estatísticas administrativas.
- Usuário comum: não pode acessar dados de outros usuários nem funções administrativas.

## Erros HTTP

- `400 Bad Request`: dados de entrada inválidos ou campos obrigatórios ausentes.
- `401 Unauthorized`: token ausente, inválido ou expirado.
- `403 Forbidden`: usuário autenticado sem permissão para a operação.
- `404 Not Found`: registro não encontrado ou inacessível ao usuário.
- `409 Conflict`: conflito com uma regra de negócio, como email/ISBN duplicado, livro indisponível ou empréstimo já devolvido.
- `500 Internal Server Error`: erro inesperado, sem expor detalhes internos.

## Rotas e cobertura

| Método | Rota | Acesso | Situação |
|---|---|---|---|
| GET | `/api/health` | Público | Implementada |
| POST | `/api/auth/register` | Público | Implementada |
| POST | `/api/auth/login` | Público | Implementada |
| GET | `/api/auth/me` | Autenticado | Implementada |
| GET | `/api/books` | Público | Implementada |
| POST | `/api/books` | Admin/Super Admin | Implementada |
| PATCH | `/api/books/:id` | Admin/Super Admin | Pendente |
| DELETE | `/api/books/:id` | Admin/Super Admin | Pendente |
| GET | `/api/loans` | Usuário: próprios; Admin: todos | Implementada |
| POST | `/api/loans` | Usuário autenticado | Implementada |
| PATCH | `/api/loans/:id/renew` | Dono do empréstimo | Pendente |
| PATCH | `/api/loans/:id/return` | Admin/Super Admin | Implementada; permissão atual precisa ser ajustada |
| GET | `/api/users` | Super Admin | Pendente |
| POST | `/api/users` | Super Admin | Pendente |
| PATCH | `/api/users/:id` | Super Admin | Pendente |
| DELETE | `/api/users/:id` | Super Admin | Pendente |
| GET | `/api/dashboard/stats` | Admin/Super Admin | Pendente |