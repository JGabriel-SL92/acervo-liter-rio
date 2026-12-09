# Contrato da API — BiblioLab

## Mapeamento de dados da API

### Livro (`Book`)
- `titulo` → `title`
- `autor` → `author`
- `edicao` → `edition`
- `urlCapa` → `coverUrl` (`string | null`)
- `quantidadeTotal` → `totalQuantity` (`number`, inteiro `>= 1`)
- `quantidadeDisponivel` → `availableQuantity` (`number`, inteiro `>= 0`)
- `categoria` → `category`
- `isbn` → `isbn` (`string | null`, único)
- `descricao` → `description` (`string | null`)
- `ativo` → `active` (`boolean`, padrão `true`)
- `criadoEm` → `createdAt` (ISO 8601)

### Empréstimo (`Loan`)
- `livroId` → `bookId`
- `usuarioId` → `userId`
- `dataRetirada` → `takenAt` (ISO 8601)
- `dataDevolucaoPrevista` → `dueAt` (ISO 8601)
- `dataDevolucaoReal` → `returnedAt` (`string | null`, ISO 8601)
- `renovacoes` → `renewals` (`number`, padrão `0`)
- `maxRenovacoes` → `maxRenewals` (`number`, padrão `3`)
- `observacoes` → `notes` (`string | null`)

Os objetos de empréstimo retornam as relações `book` (dados do livro, inclusive `title` e `coverUrl`) e `user` (`{ id, name, email }`), de onde o frontend obtém `livroTitulo`, `usuarioNome` e `usuarioEmail`.

### Usuário (`User`)
- `nome` → `name`
- `email` → `email`
- `tipo` → `role`
- `ativo` → `active`
- `criadoEm` → `createdAt` (ISO 8601)

A senha (`password`) é enviada somente no cadastro, login ou criação/edição de usuário pelo Super Admin, sendo armazenada exclusivamente como hash bcrypt (`passwordHash`). **A API nunca retorna `password` nem `passwordHash`.**

### Valores de `Loan.status`
- `ativo` → `ACTIVE`
- `atrasado` → `OVERDUE`
- `devolvido` → `RETURNED`

### Valores de `User.role`
- `normal` → `NORMAL`
- `admin` → `ADMIN`
- `super_admin` → `SUPER_ADMIN`

---

## Políticas de Negócio e Preservação de Histórico

1. **Livros (`DELETE /api/books/:id`) — Desativação lógica (Soft Delete)**:
   - Livros nunca são removidos fisicamente da tabela para preservar o histórico de empréstimos (`Loan.bookId`).
   - `DELETE /api/books/:id` define `active = false`.
   - Se o livro possuir qualquer empréstimo `ACTIVE` ou `OVERDUE`, a operação é bloqueada com `409 Conflict`.
   - Livros inativos não aparecem em `GET /api/books` nem aceitam novos empréstimos (`POST /api/loans` retorna `404`), mas continuam vinculados aos empréstimos históricos retornados em `GET /api/loans`.
   - Observação: `isbn` permanece único no banco; ao cadastrar ou editar um livro, ISBN duplicado retorna `409 Conflict`.

2. **Usuários (`DELETE /api/users/:id`) — Desativação lógica (Soft Delete)**:
   - Usuários nunca são removidos fisicamente para preservar o histórico de empréstimos (`Loan.userId`).
   - `DELETE /api/users/:id` define `active = false`.
   - Não é permitido desativar o próprio usuário autenticado (`409 Conflict`) nem desativar usuários com empréstimos `ACTIVE` ou `OVERDUE` (`409 Conflict`).
   - Usuários inativos não conseguem fazer login (`401`) nem usar tokens existentes (`401`).

3. **Empréstimos — Histórico imutável**:
   - Não existe rota `DELETE /api/loans/:id` nem cancelamento destrutivo. Empréstimos permanecem registrados com status `ACTIVE`, `OVERDUE` ou `RETURNED`.
   - A ação de exclusão de empréstimos existente na tela administrativa legada deve ser removida na integração do frontend.
   - Empréstimos `ACTIVE` cujo `dueAt` já passou são sincronizados automaticamente para `OVERDUE` antes de consultas, renovações, devoluções, desativações e estatísticas.

---

## Permissões

- **Público**: `GET /api/health`, `GET /api/books`, `POST /api/auth/register` e `POST /api/auth/login`.
- **Usuário autenticado (`NORMAL`, `ADMIN`, `SUPER_ADMIN`)**: `GET /api/auth/me`, `GET /api/loans` (apenas os próprios quando `NORMAL`), `POST /api/loans` e `PATCH /api/loans/:id/renew` (apenas o titular do empréstimo).
- **Admin e Super Admin**: gerenciar livros (`POST`, `PATCH`, `DELETE /api/books`), consultar empréstimos de todos os usuários (`GET /api/loans`), registrar devoluções (`PATCH /api/loans/:id/return`) e consultar estatísticas (`GET /api/dashboard/stats`).
- **Super Admin**: gerenciar usuários (`GET`, `POST`, `PATCH`, `DELETE /api/users`).
- **Usuário comum (`NORMAL`)**: não pode definir perfil no cadastro (sempre `NORMAL`), não acessa empréstimos de terceiros nem funções administrativas.

---

## Erros HTTP Padrão

Todas as respostas de erro seguem o formato JSON `{ "message": "Descrição clara do erro." }`:

- `400 Bad Request`: JSON inválido, dados de entrada inválidos, tipos incorretos ou campos obrigatórios ausentes.
- `401 Unauthorized`: token ausente, inválido, expirado, ou conta inativa/inexistente.
- `403 Forbidden`: usuário autenticado sem permissão para a operação (ex.: perfil insuficiente ou tentativa de renovar empréstimo de outro usuário).
- `404 Not Found`: registro não encontrado (ou livro inativo ao consultar/editar/emprestar).
- `409 Conflict`: violação de regra de negócio (email/ISBN duplicado, livro sem exemplares disponíveis, empréstimo duplicado do mesmo livro, redução de estoque abaixo dos empréstimos em aberto, renovação de empréstimo atrasado/devolvido ou no limite de 3, devolução duplicada, desativação de livro/usuário com empréstimos em aberto, autodesativação ou autoalteração de perfil).
- `500 Internal Server Error`: erro inesperado, sem expor detalhes internos.

---

## Mapa de Rotas

| Método | Rota | Acesso | Situação |
|---|---|---|---|
| `GET` | `/api/health` | Público | Implementada |
| `POST` | `/api/auth/register` | Público | Implementada |
| `POST` | `/api/auth/login` | Público | Implementada |
| `GET` | `/api/auth/me` | Autenticado | Implementada |
| `GET` | `/api/books` | Público | Implementada |
| `POST` | `/api/books` | Admin / Super Admin | Implementada |
| `PATCH` | `/api/books/:id` | Admin / Super Admin | Implementada |
| `DELETE` | `/api/books/:id` | Admin / Super Admin | Implementada |
| `GET` | `/api/loans` | Usuário: próprios; Admin/Super Admin: todos | Implementada |
| `POST` | `/api/loans` | Usuário autenticado | Implementada |
| `PATCH` | `/api/loans/:id/renew` | Dono do empréstimo | Implementada |
| `PATCH` | `/api/loans/:id/return` | Admin / Super Admin | Implementada |
| `GET` | `/api/users` | Super Admin | Implementada |
| `POST` | `/api/users` | Super Admin | Implementada |
| `PATCH` | `/api/users/:id` | Super Admin | Implementada |
| `DELETE` | `/api/users/:id` | Super Admin | Implementada |
| `GET` | `/api/dashboard/stats` | Admin / Super Admin | Implementada |

---

## Especificação Detalhada das Rotas

### `GET /api/health`
- **Acesso**: Público.
- **Resposta `200 OK`**: `{ "status": "ok" }`.

### `POST /api/auth/register`
- **Acesso**: Público.
- **Entrada**:
  - Obrigatórios: `name` (`string` não vazia), `email` (`string` em formato válido), `password` (`string`, mínimo 12 caracteres).
  - Campos como `role` ou `active` enviados pelo cliente são ignorados (perfil sempre `NORMAL`, `active: true`).
- **Resposta `201 Created`**: `{ "user": { id, name, email, role, active, createdAt }, "token": "<jwt>" }`.
- **Erros**: `400`, `409` (email já cadastrado).

### `POST /api/auth/login`
- **Acesso**: Público.
- **Entrada**:
  - Obrigatórios: `email` (`string`), `password` (`string`).
- **Resposta `200 OK`**: `{ "user": { id, name, email, role, active, createdAt }, "token": "<jwt>" }`.
- **Erros**: `400` (campos ausentes/inválidos), `401` (credenciais inválidas ou usuário inativo).

### `GET /api/auth/me`
- **Acesso**: Autenticado.
- **Resposta `200 OK`**: `{ "user": { id, name, email, role, active, createdAt } }`.
- **Erros**: `401`.

### `GET /api/books`
- **Acesso**: Público.
- **Comportamento**: Retorna todos os livros ativos (`active = true`), ordenados por `title` ascendente.
- **Resposta `200 OK`**: `{ "books": [ { id, title, author, edition, coverUrl, totalQuantity, availableQuantity, category, isbn, description, active, createdAt } ] }`.

### `POST /api/books`
- **Acesso**: Admin ou Super Admin.
- **Entrada**:
  - Obrigatórios: `title`, `author`, `edition`, `totalQuantity` (inteiro `>= 1`), `category`.
  - Opcionais: `coverUrl` (`string | null`), `isbn` (`string | null`), `description` (`string | null`).
- **Resposta `201 Created`**: `{ "book": { ... } }` com `availableQuantity = totalQuantity` e `active = true`.
- **Erros**: `400`, `401`, `403`, `409` (ISBN já cadastrado).

### `PATCH /api/books/:id`
- **Acesso**: Admin ou Super Admin.
- **Entrada** (parcial — ao menos um campo permitido):
  - Opcionais: `title`, `author`, `edition`, `category` (se enviados, não podem ser vazios), `totalQuantity` (se enviado, inteiro `>= 1`), `coverUrl`, `isbn`, `description` (strings ou `null`; string vazia é normalizada para `null`).
- **Regras de estoque**:
  - Em transação, conta empréstimos em aberto (`ACTIVE` ou `OVERDUE`) do livro.
  - Se `totalQuantity < empréstimosEmAberto`, retorna `409 Conflict`.
  - Recalcula `availableQuantity = totalQuantity - empréstimosEmAberto`.
- **Resposta `200 OK`**: `{ "book": { ... } }`.
- **Erros**: `400`, `401`, `403`, `404` (livro inexistente ou inativo), `409` (ISBN duplicado ou estoque menor que empréstimos ativos).

### `DELETE /api/books/:id`
- **Acesso**: Admin ou Super Admin.
- **Comportamento**: Realiza desativação lógica (`active = false`) dentro de transação.
- **Resposta `200 OK`**: `{ "book": { ... } }`.
- **Erros**: `401`, `403`, `404` (livro inexistente ou já inativo), `409` (livro possui empréstimos ativos ou atrasados).

### `GET /api/loans`
- **Acesso**: Autenticado (`NORMAL` vê apenas os próprios; `ADMIN` e `SUPER_ADMIN` veem todos).
- **Comportamento**: Sincroniza empréstimos `ACTIVE` vencidos para `OVERDUE` e retorna ordenados por `takenAt` descendente.
- **Resposta `200 OK`**:
  ```json
  {
    "loans": [
      {
        "id": "...",
        "bookId": "...",
        "userId": "...",
        "takenAt": "...",
        "dueAt": "...",
        "returnedAt": null,
        "renewals": 0,
        "maxRenewals": 3,
        "status": "ACTIVE",
        "notes": null,
        "book": { "id": "...", "title": "...", "author": "...", "coverUrl": "..." },
        "user": { "id": "...", "name": "...", "email": "..." }
      }
    ]
  }
  ```
- **Erros**: `401`.

### `POST /api/loans`
- **Acesso**: Autenticado.
- **Entrada**:
  - Obrigatório: `bookId` (`string` não vazia).
  - Opcional: `notes` (`string | null`).
- **Regras**:
  - Prazo padrão: 10 dias a partir de `takenAt`, `maxRenewals = 3`.
  - Livro deve existir e estar `active = true`.
  - Usuário não pode ter outro empréstimo `ACTIVE` ou `OVERDUE` do mesmo livro.
  - Decremento atômico condicional de `availableQuantity` (`> 0`) para segurança sob concorrência.
- **Resposta `201 Created`**: `{ "loan": { ..., "book": { ... }, "user": { id, name, email } } }`.
- **Erros**: `400`, `401`, `404` (livro inexistente/inativo), `409` (livro indisponível ou usuário já possui empréstimo ativo deste livro).

### `PATCH /api/loans/:id/renew`
- **Acesso**: Somente o titular do empréstimo (`loan.userId === req.user.id`).
- **Entrada**: corpo vazio ou omitido.
- **Regras**:
  - Sincroniza atrasos antes da verificação.
  - Apenas empréstimos com status `ACTIVE` (não `RETURNED` nem `OVERDUE`) e `renewals < maxRenewals` (limite de 3) podem ser renovados.
  - Soma 10 dias ao `dueAt` atual e incrementa `renewals` em 1 atomicamente.
- **Resposta `200 OK`**: `{ "loan": { ..., "book": { ... }, "user": { id, name, email } } }`.
- **Erros**: `401`, `403` (usuário não é o dono do empréstimo), `404` (empréstimo não encontrado), `409` (já devolvido, atrasado ou limite de 3 renovações atingido).

### `PATCH /api/loans/:id/return`
- **Acesso**: Somente `ADMIN` ou `SUPER_ADMIN`.
- **Entrada**: corpo vazio ou omitido.
- **Regras**:
  - Empréstimo não pode estar `RETURNED`.
  - Atualização condicional atômica para `status = 'RETURNED'` e `returnedAt = now()`, incrementando `availableQuantity` do livro em 1 (respeitando o teto `totalQuantity`).
- **Resposta `200 OK`**: `{ "loan": { ..., "book": { ... }, "user": { id, name, email } } }`.
- **Erros**: `401`, `403`, `404`, `409` (empréstimo já devolvido).

### `GET /api/users`
- **Acesso**: Somente `SUPER_ADMIN`.
- **Resposta `200 OK`**: `{ "users": [ { id, name, email, role, active, createdAt } ] }`.
- **Erros**: `401`, `403`.

### `POST /api/users`
- **Acesso**: Somente `SUPER_ADMIN`.
- **Entrada**:
  - Obrigatórios: `name`, `email`, `password` (mínimo 12 caracteres).
  - Opcionais: `role` (`NORMAL` | `ADMIN` | `SUPER_ADMIN`, padrão `NORMAL`), `active` (`boolean`, padrão `true`).
- **Resposta `201 Created`**: `{ "user": { id, name, email, role, active, createdAt } }`.
- **Erros**: `400`, `401`, `403`, `409` (email já cadastrado).

### `PATCH /api/users/:id`
- **Acesso**: Somente `SUPER_ADMIN`.
- **Entrada** (parcial — ao menos um campo permitido):
  - Opcionais: `name`, `email`, `password` (se enviada e não vazia, mínimo 12 caracteres; vazia/omitida mantém a atual), `role` (`NORMAL` | `ADMIN` | `SUPER_ADMIN`), `active` (`boolean`).
- **Regras**:
  - Impede alterar o próprio `role` ou desativar a própria conta.
  - Impede desativar (`active = false`) usuário com empréstimos `ACTIVE` ou `OVERDUE`.
- **Resposta `200 OK`**: `{ "user": { id, name, email, role, active, createdAt } }`.
- **Erros**: `400`, `401`, `403`, `404`, `409` (email duplicado, autoproteção ou empréstimos em aberto).

### `DELETE /api/users/:id`
- **Acesso**: Somente `SUPER_ADMIN`.
- **Comportamento**: Realiza desativação lógica (`active = false`) para preservar histórico.
- **Regras**:
  - Impede desativar a própria conta.
  - Impede desativar usuário já inativo ou com empréstimos `ACTIVE` ou `OVERDUE`.
- **Resposta `200 OK`**: `{ "user": { id, name, email, role, active, createdAt } }`.
- **Erros**: `401`, `403`, `404`, `409`.

### `GET /api/dashboard/stats`
- **Acesso**: `ADMIN` ou `SUPER_ADMIN`.
- **Comportamento**: Sincroniza empréstimos atrasados e calcula as contagens agregadas (considerando apenas livros ativos para o acervo e usuários ativos para `activeUsers`).
- **Resposta `200 OK`**:
  ```json
  {
    "stats": {
      "totalBooks": 5,
      "totalCopies": 22,
      "availableCopies": 17,
      "activeLoans": 5,
      "overdueLoans": 1,
      "activeUsers": 10
    }
  }
  ```
- **Erros**: `401`, `403`.
