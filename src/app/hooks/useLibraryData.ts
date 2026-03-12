import { useState, useEffect } from 'react';
import { Book, Loan, User, LibraryStats } from '../types';
import { addDays, differenceInDays } from 'date-fns';

const BOOKS_KEY = 'biblioteca_livros';
const LOANS_KEY = 'biblioteca_emprestimos';
const USERS_KEY = 'biblioteca_usuarios';

const LOAN_DURATION_DAYS = 10;
const MAX_RENOVACOES = 3;

// Livros de exemplo
const defaultBooks: Book[] = [
  {
    id: '1',
    titulo: 'Inteligência Artificial: Uma Abordagem Moderna',
    autor: 'Stuart Russell, Peter Norvig',
    edicao: '3ª Edição',
    urlCapa: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=600&fit=crop',
    quantidadeTotal: 5,
    quantidadeDisponivel: 3,
    categoria: 'Inteligência Artificial',
    isbn: '978-8535237016',
    descricao: 'Referência completa sobre IA moderna, cobrindo aprendizado de máquina, redes neurais e muito mais.',
    criadoEm: new Date('2024-01-15').toISOString()
  },
  {
    id: '2',
    titulo: 'Algoritmos: Teoria e Prática',
    autor: 'Thomas H. Cormen',
    edicao: '3ª Edição',
    urlCapa: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&h=600&fit=crop',
    quantidadeTotal: 4,
    quantidadeDisponivel: 4,
    categoria: 'Algoritmos',
    isbn: '978-8535236996',
    descricao: 'O livro essencial sobre algoritmos e estruturas de dados para ciência da computação.',
    criadoEm: new Date('2024-02-10').toISOString()
  },
  {
    id: '3',
    titulo: 'Redes de Computadores',
    autor: 'Andrew S. Tanenbaum',
    edicao: '5ª Edição',
    urlCapa: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400&h=600&fit=crop',
    quantidadeTotal: 3,
    quantidadeDisponivel: 2,
    categoria: 'Redes',
    isbn: '978-8582605592',
    descricao: 'Fundamentos completos de redes de computadores e protocolos de comunicação.',
    criadoEm: new Date('2024-01-20').toISOString()
  },
  {
    id: '4',
    titulo: 'Engenharia de Software',
    autor: 'Ian Sommerville',
    edicao: '10ª Edição',
    urlCapa: 'https://images.unsplash.com/photo-1516542076529-1ea3854896f2?w=400&h=600&fit=crop',
    quantidadeTotal: 6,
    quantidadeDisponivel: 5,
    categoria: 'Engenharia de Software',
    isbn: '978-8543024974',
    descricao: 'Abordagem abrangente sobre processos, métodos e ferramentas de engenharia de software.',
    criadoEm: new Date('2024-02-05').toISOString()
  },
  {
    id: '5',
    titulo: 'Banco de Dados: Projeto e Implementação',
    autor: 'Carlos Alberto Heuser',
    edicao: '6ª Edição',
    urlCapa: 'https://images.unsplash.com/photo-1544396821-4dd40b938ad3?w=400&h=600&fit=crop',
    quantidadeTotal: 4,
    quantidadeDisponivel: 3,
    categoria: 'Banco de Dados',
    isbn: '978-8577807512',
    descricao: 'Conceitos fundamentais de modelagem e implementação de sistemas de banco de dados.',
    criadoEm: new Date('2024-01-25').toISOString()
  }
];

export function useLibraryData() {
  const [books, setBooks] = useState<Book[]>(() => {
    const stored = localStorage.getItem(BOOKS_KEY);
    return stored ? JSON.parse(stored) : defaultBooks;
  });

  const [loans, setLoans] = useState<Loan[]>(() => {
    const stored = localStorage.getItem(LOANS_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem(LOANS_KEY, JSON.stringify(loans));
  }, [loans]);

  // Atualizar status de empréstimos atrasados
  useEffect(() => {
    const updateOverdueLoans = () => {
      const now = new Date();
      setLoans(prevLoans =>
        prevLoans.map(loan => {
          if (loan.status === 'ativo' && new Date(loan.dataDevolucaoPrevista) < now) {
            return { ...loan, status: 'atrasado' as const };
          }
          return loan;
        })
      );
    };

    updateOverdueLoans();
    const interval = setInterval(updateOverdueLoans, 60000);
    return () => clearInterval(interval);
  }, []);

  // Livros
  const adicionarLivro = (livro: Omit<Book, 'id' | 'criadoEm' | 'quantidadeDisponivel'>) => {
    const novoLivro: Book = {
      ...livro,
      id: `book-${Date.now()}`,
      quantidadeDisponivel: livro.quantidadeTotal,
      criadoEm: new Date().toISOString()
    };
    setBooks(prev => [...prev, novoLivro]);
    return novoLivro;
  };

  const atualizarLivro = (id: string, updates: Partial<Book>) => {
    setBooks(prev =>
      prev.map(livro => {
        if (livro.id === id) {
          const novoLivro = { ...livro, ...updates };
          // Ajustar quantidadeDisponivel se quantidadeTotal mudou
          if (updates.quantidadeTotal !== undefined) {
            const diff = updates.quantidadeTotal - livro.quantidadeTotal;
            novoLivro.quantidadeDisponivel = Math.max(0, livro.quantidadeDisponivel + diff);
          }
          return novoLivro;
        }
        return livro;
      })
    );
  };

  const excluirLivro = (id: string) => {
    const hasActiveLoans = loans.some(loan => loan.livroId === id && loan.status === 'ativo');
    if (hasActiveLoans) {
      throw new Error('Não é possível excluir livro com empréstimos ativos');
    }
    setBooks(prev => prev.filter(livro => livro.id !== id));
    setLoans(prev => prev.filter(loan => loan.livroId !== id));
  };

  // Empréstimos
  const criarEmprestimo = (
    livroId: string,
    usuarioId: string,
    usuarioNome: string,
    usuarioEmail: string,
    observacoes?: string
  ) => {
    const livro = books.find(b => b.id === livroId);
    if (!livro || livro.quantidadeDisponivel < 1) {
      throw new Error('Livro não disponível para empréstimo');
    }

    const dataRetirada = new Date();
    const dataDevolucaoPrevista = addDays(dataRetirada, LOAN_DURATION_DAYS);

    const novoEmprestimo: Loan = {
      id: `loan-${Date.now()}`,
      livroId,
      livroTitulo: livro.titulo,
      usuarioId,
      usuarioNome,
      usuarioEmail,
      dataRetirada: dataRetirada.toISOString(),
      dataDevolucaoPrevista: dataDevolucaoPrevista.toISOString(),
      renovacoes: 0,
      maxRenovacoes: MAX_RENOVACOES,
      status: 'ativo',
      observacoes
    };

    setLoans(prev => [...prev, novoEmprestimo]);
    atualizarLivro(livroId, {
      quantidadeDisponivel: livro.quantidadeDisponivel - 1
    });

    return novoEmprestimo;
  };

  const renovarEmprestimo = (emprestimoId: string) => {
    const emprestimo = loans.find(l => l.id === emprestimoId);
    if (!emprestimo) {
      throw new Error('Empréstimo não encontrado');
    }

    if (emprestimo.status !== 'ativo') {
      throw new Error('Apenas empréstimos ativos podem ser renovados');
    }

    if (emprestimo.renovacoes >= emprestimo.maxRenovacoes) {
      throw new Error('Número máximo de renovações atingido. É necessário devolver o livro.');
    }

    const novaDataDevolucao = addDays(new Date(emprestimo.dataDevolucaoPrevista), LOAN_DURATION_DAYS);

    setLoans(prev =>
      prev.map(l =>
        l.id === emprestimoId
          ? {
              ...l,
              renovacoes: l.renovacoes + 1,
              dataDevolucaoPrevista: novaDataDevolucao.toISOString(),
              status: 'ativo' as const
            }
          : l
      )
    );
  };

  const devolverEmprestimo = (emprestimoId: string) => {
    const emprestimo = loans.find(l => l.id === emprestimoId);
    if (!emprestimo) {
      throw new Error('Empréstimo não encontrado');
    }

    const livro = books.find(b => b.id === emprestimo.livroId);
    if (livro) {
      atualizarLivro(livro.id, {
        quantidadeDisponivel: livro.quantidadeDisponivel + 1
      });
    }

    setLoans(prev =>
      prev.map(l =>
        l.id === emprestimoId
          ? {
              ...l,
              status: 'devolvido' as const,
              dataDevolucaoReal: new Date().toISOString()
            }
          : l
      )
    );
  };

  const excluirEmprestimo = (emprestimoId: string) => {
    const emprestimo = loans.find(l => l.id === emprestimoId);
    if (emprestimo && emprestimo.status === 'ativo') {
      const livro = books.find(b => b.id === emprestimo.livroId);
      if (livro) {
        atualizarLivro(livro.id, {
          quantidadeDisponivel: livro.quantidadeDisponivel + 1
        });
      }
    }
    setLoans(prev => prev.filter(l => l.id !== emprestimoId));
  };

  // Usuários (para admin/super admin)
  const obterUsuarios = (): User[] => {
    const stored = localStorage.getItem(USERS_KEY);
    return stored ? JSON.parse(stored) : [];
  };

  const atualizarUsuario = (id: string, updates: Partial<User>) => {
    const users = obterUsuarios();
    const updatedUsers = users.map(user =>
      user.id === id ? { ...user, ...updates } : user
    );
    localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
  };

  const criarUsuario = (usuario: Omit<User, 'id' | 'criadoEm'>) => {
    const users = obterUsuarios();
    
    if (users.some(u => u.email === usuario.email)) {
      throw new Error('Email já cadastrado');
    }

    const novoUsuario: User = {
      ...usuario,
      id: `user-${Date.now()}`,
      criadoEm: new Date().toISOString()
    };

    users.push(novoUsuario);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return novoUsuario;
  };

  const excluirUsuario = (id: string) => {
    const hasActiveLoans = loans.some(loan => loan.usuarioId === id && loan.status === 'ativo');
    if (hasActiveLoans) {
      throw new Error('Não é possível excluir usuário com empréstimos ativos');
    }

    const users = obterUsuarios();
    const filteredUsers = users.filter(user => user.id !== id);
    localStorage.setItem(USERS_KEY, JSON.stringify(filteredUsers));
  };

  // Estatísticas
  const obterEstatisticas = (): LibraryStats => {
    const totalLivros = books.length;
    const totalExemplares = books.reduce((sum, livro) => sum + livro.quantidadeTotal, 0);
    const exemplaresDisponiveis = books.reduce((sum, livro) => sum + livro.quantidadeDisponivel, 0);
    const emprestimosAtivos = loans.filter(l => l.status === 'ativo' || l.status === 'atrasado').length;
    const emprestimosAtrasados = loans.filter(l => l.status === 'atrasado').length;
    const users = obterUsuarios();
    const totalUsuarios = users.filter(u => u.ativo).length;

    return {
      totalLivros,
      totalExemplares,
      exemplaresDisponiveis,
      emprestimosAtivos,
      emprestimosAtrasados,
      totalUsuarios
    };
  };

  const obterEmprestimosPorUsuario = (usuarioId: string) => {
    return loans.filter(l => l.usuarioId === usuarioId);
  };

  return {
    // Livros
    books,
    adicionarLivro,
    atualizarLivro,
    excluirLivro,

    // Empréstimos
    loans,
    criarEmprestimo,
    renovarEmprestimo,
    devolverEmprestimo,
    excluirEmprestimo,
    obterEmprestimosPorUsuario,

    // Usuários
    obterUsuarios,
    atualizarUsuario,
    criarUsuario,
    excluirUsuario,

    // Estatísticas
    obterEstatisticas
  };
}
