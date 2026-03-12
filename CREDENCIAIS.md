# BiblioLab - Sistema de Gerenciamento de Biblioteca

## 🔑 Credenciais de Acesso

### Super Administrador
- **Email:** admin@biblioteca.edu
- **Senha:** admin123
- **Permissões:** Acesso total (usuários, livros, empréstimos)

### Administrador
- **Email:** joao@biblioteca.edu  
- **Senha:** admin123
- **Permissões:** Gerenciar livros e empréstimos

### Usuário Normal
- **Email:** maria@universidade.edu
- **Senha:** user123
- **Permissões:** Visualizar catálogo e gerenciar seus empréstimos

## 📚 Funcionalidades

### Para Todos os Usuários
- ✅ Visualizar catálogo completo de livros
- ✅ Buscar livros por título, autor ou ISBN
- ✅ Filtrar por categoria
- ✅ Interface responsiva (mobile e desktop)

### Para Usuários Autenticados
- ✅ Solicitar empréstimos de livros disponíveis
- ✅ Renovar empréstimos (até 3 vezes)
- ✅ Visualizar meus empréstimos ativos e histórico
- ✅ Prazo de devolução: 10 dias corridos
- ✅ Prazo máximo com renovações: 40 dias

### Para Administradores
- ✅ Dashboard com estatísticas
- ✅ Gerenciar acervo de livros (CRUD completo)
- ✅ Gerenciar todos os empréstimos
- ✅ Registrar devoluções
- ✅ Visualizar empréstimos atrasados

### Para Super Administradores
- ✅ Todas as funcionalidades de Admin
- ✅ Gerenciar usuários do sistema
- ✅ Definir níveis de acesso (Normal, Admin, Super Admin)
- ✅ Ativar/desativar usuários

## 📖 Estrutura de Dados

### Livro
- Título
- Autor
- Edição
- URL da Capa
- Quantidade Total
- Quantidade Disponível
- Categoria
- ISBN (opcional)
- Descrição (opcional)

### Empréstimo
- Livro emprestado
- Usuário
- Data de retirada
- Data de devolução prevista (automática: +10 dias)
- Renovações realizadas (máx: 3)
- Status (ativo, atrasado, devolvido)

### Usuário
- Nome completo
- Email
- Senha
- Tipo (normal, admin, super_admin)
- Status (ativo/inativo)

## 🎯 Regras de Negócio

1. **Empréstimos:**
   - Duração inicial: 10 dias corridos
   - Renovações permitidas: até 3 vezes (10 dias cada)
   - Prazo máximo total: 40 dias
   - Após 3 renovações, é necessário devolver fisicamente

2. **Disponibilidade:**
   - Livro só pode ser emprestado se houver exemplares disponíveis
   - Ao emprestar, quantidade disponível é decrementada
   - Ao devolver, quantidade disponível é incrementada

3. **Controle de Atraso:**
   - Sistema detecta automaticamente empréstimos atrasados
   - Status é atualizado automaticamente

4. **Exclusões:**
   - Livros com empréstimos ativos não podem ser excluídos
   - Usuários com empréstimos ativos não podem ser excluídos

## 🛠️ Tecnologias

- **React** com TypeScript
- **React Router** (Data mode)
- **Tailwind CSS** v4
- **Radix UI** (componentes)
- **date-fns** (manipulação de datas)
- **localStorage** (persistência de dados)
- **Sonner** (notificações toast)

## 📱 Design Responsivo

- Interface otimizada para mobile e desktop
- Sidebar adaptativa
- Cards responsivos
- Formulários mobile-friendly
