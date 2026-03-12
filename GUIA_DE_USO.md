# 📖 Guia de Uso - BiblioLab

## 🚀 Começando

### 1. Acesso ao Sistema

**Opção 1: Acesso sem Login**
- Navegue para a aplicação
- Você será direcionado automaticamente para o **Catálogo**
- Visualize todos os livros disponíveis
- Para solicitar empréstimos, é necessário fazer login

**Opção 2: Fazer Login**
- Clique em "Entrar" ou acesse `/entrar`
- Use uma das credenciais fornecidas (veja CREDENCIAIS.md)
- Ou crie uma nova conta na aba "Cadastrar"

### 2. Criar Nova Conta
- Na tela de login, clique na aba "Cadastrar"
- Preencha: Nome, Email, Senha (mín. 6 caracteres)
- Novas contas são criadas como **Usuário Normal**
- Apenas Super Admin pode alterar níveis de acesso

## 👤 Como Usuário Normal

### Explorar o Catálogo
1. Acesse "Catálogo" no menu lateral
2. Use a barra de busca para encontrar livros
3. Filtre por categoria usando o dropdown
4. Veja detalhes: título, autor, edição, disponibilidade

### Solicitar Empréstimo
1. No catálogo, clique em "Solicitar Empréstimo" no livro desejado
2. Revise as informações do empréstimo:
   - Prazo: 10 dias corridos
   - Renovações: até 3 vezes
   - Prazo máximo: 40 dias
3. Adicione observações (opcional)
4. Confirme o empréstimo
5. ✅ Sucesso! Você receberá uma notificação

### Gerenciar Meus Empréstimos
1. Acesse "Meus Empréstimos" no menu
2. Visualize suas estatísticas:
   - Empréstimos ativos
   - Total de empréstimos
   - Renovações disponíveis

3. **Aba "Ativos":**
   - Veja todos os empréstimos ativos
   - Verifique dias restantes
   - Renovações utilizadas
   - Status: Ativo ou Atrasado

4. **Renovar Empréstimo:**
   - Clique em "Renovar Empréstimo"
   - Disponível apenas se não atingiu o limite (3 renovações)
   - Cada renovação adiciona 10 dias
   - ⚠️ Após 3 renovações: devolução obrigatória

5. **Aba "Devolvidos":**
   - Histórico completo
   - Datas de retirada e devolução

## 👨‍💼 Como Administrador

### Dashboard
1. Ao fazer login, você verá o **Dashboard Administrativo**
2. Estatísticas em tempo real:
   - Total de livros e exemplares
   - Empréstimos ativos e atrasados
   - Usuários cadastrados
   - Taxa de utilização
3. Listas de empréstimos recentes e livros adicionados

### Gerenciar Livros
1. Acesse "Livros" no menu admin
2. **Adicionar Livro:**
   - Clique em "Adicionar Livro"
   - Preencha todos os campos obrigatórios:
     - Título, Autor, Edição
     - URL da Capa (link de imagem)
     - Quantidade Total
     - Categoria
   - ISBN e Descrição são opcionais
   - Clique em "Adicionar"

3. **Editar Livro:**
   - Clique no botão "Editar" no card do livro
   - Modifique os campos desejados
   - ⚠️ Ajustar "Quantidade Total" atualiza automaticamente a disponibilidade

4. **Excluir Livro:**
   - Clique no botão de lixeira
   - Confirme a exclusão
   - ⛔ Não é possível excluir livros com empréstimos ativos

### Gerenciar Empréstimos
1. Acesse "Empréstimos" no menu admin
2. **Abas disponíveis:**
   - **Ativos:** Todos os empréstimos em andamento
   - **Atrasados:** Empréstimos que passaram da data
   - **Devolvidos:** Histórico completo

3. **Registrar Devolução:**
   - Clique no botão de check (✓)
   - Confirme a devolução
   - O exemplar voltará ao estoque automaticamente

4. **Excluir Empréstimo:**
   - Clique no botão de lixeira
   - Use com cautela! Esta ação é irreversível
   - Se for empréstimo ativo, o livro volta ao estoque

5. **Buscar Empréstimos:**
   - Use a barra de busca
   - Procure por: livro, usuário ou email

## 👑 Como Super Administrador

### Todas as Funcionalidades de Admin +

### Gerenciar Usuários
1. Acesse "Usuários" no menu (exclusivo Super Admin)
2. **Criar Usuário:**
   - Clique em "Novo Usuário"
   - Preencha: Nome, Email, Senha
   - Escolha o tipo:
     - **Normal:** Pode fazer empréstimos
     - **Admin:** Gerencia livros e empréstimos
     - **Super Admin:** Acesso total
   - Defina status: Ativo ou Inativo

3. **Editar Usuário:**
   - Clique no botão "Editar"
   - Modifique dados, tipo ou status
   - Deixe senha em branco para manter a atual

4. **Desativar Usuário:**
   - Edite o usuário
   - Altere status para "Inativo"
   - Usuário não poderá mais fazer login

5. **Excluir Usuário:**
   - Clique no botão de lixeira
   - ⛔ Não é possível excluir usuários com empréstimos ativos

## 💡 Dicas e Boas Práticas

### Para Usuários
- ✅ Renove antes do prazo vencer
- ✅ Fique atento aos dias restantes
- ✅ Após 3 renovações, devolva o livro
- ✅ Verifique empréstimos atrasados regularmente

### Para Administradores
- ✅ Monitore empréstimos atrasados diariamente
- ✅ Use URLs de imagens de boa qualidade para capas
- ✅ Categorize livros corretamente
- ✅ Mantenha quantidades atualizadas

### Para Super Admins
- ✅ Crie Admins apenas quando necessário
- ✅ Revise permissões regularmente
- ✅ Desative usuários inativos
- ✅ Não exclua dados sem necessidade

## 🔔 Notificações

O sistema exibe notificações toast para:
- ✅ Sucessos (empréstimos, renovações, etc.)
- ❌ Erros (validações, regras de negócio)
- ℹ️ Avisos importantes

## 📱 Mobile

- Interface totalmente responsiva
- Menu lateral em hambúrguer
- Cards adaptáveis
- Touch-friendly

## 🎨 Interface

- Design limpo e moderno
- Cores consistentes
- Badges para status visual
- Ícones intuitivos (Lucide React)

## 🔍 Busca e Filtros

**Catálogo:**
- Busca: Título, Autor, ISBN
- Filtro: Por categoria

**Empréstimos (Admin):**
- Busca: Livro, Usuário, Email

**Usuários (Super Admin):**
- Busca: Nome, Email

## ⚠️ Limitações

- Dados armazenados em **localStorage** (apenas navegador)
- Sem persistência em nuvem
- Um navegador = um banco de dados
- Limpar cache = perder dados
- Não adequado para dados sensíveis

## 🆘 Problemas Comuns

**"Não consigo emprestar um livro"**
- Verifique se está logado
- Confirme se há exemplares disponíveis

**"Botão de renovar está bloqueado"**
- Você atingiu o limite de 3 renovações
- É necessário devolver o livro fisicamente

**"Não consigo excluir um livro/usuário"**
- Há empréstimos ativos vinculados
- Resolva os empréstimos primeiro

**"Perdi meus dados"**
- Os dados estão no localStorage
- Limpar cache do navegador remove tudo
- Não há backup automático
