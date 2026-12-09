import { useState, useEffect, useCallback } from 'react';
import { Book, Loan, User, LibraryStats, UserRole } from '../types';
import { apiRequest } from '../lib/api';
import {
  ApiBook,
  ApiDashboardStats,
  ApiLoan,
  ApiUser,
  mapBookFromApi,
  mapLoanFromApi,
  mapRoleToApi,
  mapStatsFromApi,
  mapUserFromApi,
} from '../lib/mappers';
import { useAuth } from '../contexts/auth-context';

export interface UseLibraryDataOptions {
  books?: boolean;
  loans?: boolean;
  users?: boolean;
  stats?: boolean;
}

export interface BookInput {
  titulo: string;
  autor: string;
  edicao: string;
  urlCapa: string;
  quantidadeTotal: number;
  categoria: string;
  isbn?: string;
  descricao?: string;
}

export interface CreateUserInput {
  nome: string;
  email: string;
  senha: string;
  tipo: UserRole;
  ativo: boolean;
}

export interface UpdateUserInput {
  nome?: string;
  email?: string;
  senha?: string;
  tipo?: UserRole;
  ativo?: boolean;
}

const DEFAULT_STATS: LibraryStats = {
  totalLivros: 0,
  totalExemplares: 0,
  exemplaresDisponiveis: 0,
  emprestimosAtivos: 0,
  emprestimosAtrasados: 0,
  totalUsuarios: 0,
};

export function useLibraryData(options: UseLibraryDataOptions = { books: true }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const loadBooks = options.books ?? false;
  const loadLoans = options.loans ?? false;
  const loadUsers = options.users ?? false;
  const loadStats = options.stats ?? false;

  const [books, setBooks] = useState<Book[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<LibraryStats>(DEFAULT_STATS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.tipo === 'admin' || user?.tipo === 'super_admin';
  const isSuperAdmin = user?.tipo === 'super_admin';

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      if (isAuthLoading) return;

      setLoading(true);
      setError(null);

      try {
        const tasks: Promise<void>[] = [];

        if (loadBooks) {
          tasks.push(
            apiRequest<{ books: ApiBook[] }>('/api/books', { auth: false, signal }).then((res) => {
              setBooks(res.books.map(mapBookFromApi));
            })
          );
        }

        if (loadLoans && isAuthenticated) {
          tasks.push(
            apiRequest<{ loans: ApiLoan[] }>('/api/loans', { signal }).then((res) => {
              setLoans(res.loans.map(mapLoanFromApi));
            })
          );
        }

        if (loadUsers && isAuthenticated && isSuperAdmin) {
          tasks.push(
            apiRequest<{ users: ApiUser[] }>('/api/users', { signal }).then((res) => {
              setUsers(res.users.map(mapUserFromApi));
            })
          );
        }

        if (loadStats && isAuthenticated && isAdmin) {
          tasks.push(
            apiRequest<{ stats: ApiDashboardStats }>('/api/dashboard/stats', { signal }).then(
              (res) => {
                setStats(mapStatsFromApi(res.stats));
              }
            )
          );
        }

        await Promise.all(tasks);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError((err as Error).message || 'Erro ao carregar dados do servidor.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [isAuthLoading, isAuthenticated, isAdmin, isSuperAdmin, loadBooks, loadLoans, loadUsers, loadStats]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  // Livros
  const adicionarLivro = async (livro: BookInput): Promise<Book> => {
    const res = await apiRequest<{ book: ApiBook }>('/api/books', {
      method: 'POST',
      body: {
        title: livro.titulo,
        author: livro.autor,
        edition: livro.edicao,
        coverUrl: livro.urlCapa || null,
        totalQuantity: livro.quantidadeTotal,
        category: livro.categoria,
        isbn: livro.isbn || null,
        description: livro.descricao || null,
      },
    });
    const created = mapBookFromApi(res.book);
    setBooks((prev) => [...prev, created].sort((a, b) => a.titulo.localeCompare(b.titulo)));
    return created;
  };

  const atualizarLivro = async (id: string, updates: Partial<BookInput>): Promise<Book> => {
    const body: Record<string, unknown> = {};
    if (updates.titulo !== undefined) body.title = updates.titulo;
    if (updates.autor !== undefined) body.author = updates.autor;
    if (updates.edicao !== undefined) body.edition = updates.edicao;
    if (updates.urlCapa !== undefined) body.coverUrl = updates.urlCapa || null;
    if (updates.quantidadeTotal !== undefined) body.totalQuantity = updates.quantidadeTotal;
    if (updates.categoria !== undefined) body.category = updates.categoria;
    if (updates.isbn !== undefined) body.isbn = updates.isbn || null;
    if (updates.descricao !== undefined) body.description = updates.descricao || null;

    const res = await apiRequest<{ book: ApiBook }>(`/api/books/${id}`, {
      method: 'PATCH',
      body,
    });
    const updated = mapBookFromApi(res.book);
    setBooks((prev) => prev.map((b) => (b.id === id ? updated : b)));
    return updated;
  };

  const excluirLivro = async (id: string): Promise<void> => {
    await apiRequest<{ book: ApiBook }>(`/api/books/${id}`, {
      method: 'DELETE',
    });
    setBooks((prev) => prev.filter((b) => b.id !== id));
  };

  // Empréstimos
  const criarEmprestimo = async (livroId: string, observacoes?: string): Promise<Loan> => {
    const res = await apiRequest<{ loan: ApiLoan }>('/api/loans', {
      method: 'POST',
      body: {
        bookId: livroId,
        notes: observacoes || null,
      },
    });
    const created = mapLoanFromApi(res.loan);
    setLoans((prev) => [created, ...prev]);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === livroId
          ? { ...b, quantidadeDisponivel: Math.max(0, b.quantidadeDisponivel - 1) }
          : b
      )
    );
    return created;
  };

  const renovarEmprestimo = async (emprestimoId: string): Promise<Loan> => {
    const res = await apiRequest<{ loan: ApiLoan }>(`/api/loans/${emprestimoId}/renew`, {
      method: 'PATCH',
    });
    const updated = mapLoanFromApi(res.loan);
    setLoans((prev) => prev.map((l) => (l.id === emprestimoId ? updated : l)));
    return updated;
  };

  const devolverEmprestimo = async (emprestimoId: string): Promise<Loan> => {
    const res = await apiRequest<{ loan: ApiLoan }>(`/api/loans/${emprestimoId}/return`, {
      method: 'PATCH',
    });
    const updated = mapLoanFromApi(res.loan);
    setLoans((prev) => prev.map((l) => (l.id === emprestimoId ? updated : l)));
    setBooks((prev) =>
      prev.map((b) =>
        b.id === updated.livroId
          ? {
              ...b,
              quantidadeDisponivel: Math.min(b.quantidadeTotal, b.quantidadeDisponivel + 1),
            }
          : b
      )
    );
    return updated;
  };

  // Usuários (Super Admin)
  const criarUsuario = async (usuario: CreateUserInput): Promise<User> => {
    const res = await apiRequest<{ user: ApiUser }>('/api/users', {
      method: 'POST',
      body: {
        name: usuario.nome,
        email: usuario.email,
        password: usuario.senha,
        role: mapRoleToApi(usuario.tipo),
        active: usuario.ativo,
      },
    });
    const created = mapUserFromApi(res.user);
    setUsers((prev) => [created, ...prev]);
    return created;
  };

  const atualizarUsuario = async (id: string, updates: UpdateUserInput): Promise<User> => {
    const body: Record<string, unknown> = {};
    if (updates.nome !== undefined) body.name = updates.nome;
    if (updates.email !== undefined) body.email = updates.email;
    if (updates.senha !== undefined && updates.senha.length > 0) body.password = updates.senha;
    if (updates.tipo !== undefined) body.role = mapRoleToApi(updates.tipo);
    if (updates.ativo !== undefined) body.active = updates.ativo;

    const res = await apiRequest<{ user: ApiUser }>(`/api/users/${id}`, {
      method: 'PATCH',
      body,
    });
    const updated = mapUserFromApi(res.user);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    return updated;
  };

  const excluirUsuario = async (id: string): Promise<User> => {
    const res = await apiRequest<{ user: ApiUser }>(`/api/users/${id}`, {
      method: 'DELETE',
    });
    const updated = mapUserFromApi(res.user);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    return updated;
  };

  return {
    books,
    loans,
    users,
    stats,
    loading,
    error,
    refresh: () => fetchData(),
    adicionarLivro,
    atualizarLivro,
    excluirLivro,
    criarEmprestimo,
    renovarEmprestimo,
    devolverEmprestimo,
    criarUsuario,
    atualizarUsuario,
    excluirUsuario,
  };
}
