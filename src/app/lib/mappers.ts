import { Book, LibraryStats, Loan, User, UserRole } from '../types';

export type ApiUserRole = 'NORMAL' | 'ADMIN' | 'SUPER_ADMIN';
export type ApiLoanStatus = 'ACTIVE' | 'OVERDUE' | 'RETURNED';

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: ApiUserRole;
  active: boolean;
  createdAt: string;
}

export interface ApiBook {
  id: string;
  title: string;
  author: string;
  edition: string;
  coverUrl: string | null;
  totalQuantity: number;
  availableQuantity: number;
  category: string;
  isbn: string | null;
  description: string | null;
  active?: boolean;
  createdAt: string;
}

export interface ApiLoan {
  id: string;
  bookId: string;
  userId: string;
  takenAt: string;
  dueAt: string;
  returnedAt: string | null;
  renewals: number;
  maxRenewals: number;
  status: ApiLoanStatus;
  notes: string | null;
  book?: {
    id: string;
    title: string;
    coverUrl?: string | null;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ApiDashboardStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  activeLoans: number;
  overdueLoans: number;
  activeUsers: number;
}

const ROLE_FROM_API: Record<ApiUserRole, UserRole> = {
  NORMAL: 'normal',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
};

const ROLE_TO_API: Record<UserRole, ApiUserRole> = {
  normal: 'NORMAL',
  admin: 'ADMIN',
  super_admin: 'SUPER_ADMIN',
};

const LOAN_STATUS_FROM_API: Record<ApiLoanStatus, Loan['status']> = {
  ACTIVE: 'ativo',
  OVERDUE: 'atrasado',
  RETURNED: 'devolvido',
};

export function mapRoleToApi(role: UserRole): ApiUserRole {
  return ROLE_TO_API[role];
}

export function mapUserFromApi(user: ApiUser): User {
  return {
    id: user.id,
    nome: user.name,
    email: user.email,
    tipo: ROLE_FROM_API[user.role],
    ativo: user.active,
    criadoEm: user.createdAt,
  };
}

export function mapBookFromApi(book: ApiBook): Book {
  return {
    id: book.id,
    titulo: book.title,
    autor: book.author,
    edicao: book.edition,
    urlCapa: book.coverUrl || '',
    quantidadeTotal: book.totalQuantity,
    quantidadeDisponivel: book.availableQuantity,
    categoria: book.category,
    isbn: book.isbn || undefined,
    descricao: book.description || undefined,
    criadoEm: book.createdAt,
  };
}

export function mapLoanFromApi(loan: ApiLoan): Loan {
  return {
    id: loan.id,
    livroId: loan.bookId,
    livroTitulo: loan.book?.title || 'Livro removido',
    livroUrlCapa: loan.book?.coverUrl || undefined,
    usuarioId: loan.userId,
    usuarioNome: loan.user?.name || 'Usuário',
    usuarioEmail: loan.user?.email || '',
    dataRetirada: loan.takenAt,
    dataDevolucaoPrevista: loan.dueAt,
    dataDevolucaoReal: loan.returnedAt || undefined,
    renovacoes: loan.renewals,
    maxRenovacoes: loan.maxRenewals,
    status: LOAN_STATUS_FROM_API[loan.status],
    observacoes: loan.notes || undefined,
  };
}

export function mapStatsFromApi(stats: ApiDashboardStats): LibraryStats {
  return {
    totalLivros: stats.totalBooks,
    totalExemplares: stats.totalCopies,
    exemplaresDisponiveis: stats.availableCopies,
    emprestimosAtivos: stats.activeLoans,
    emprestimosAtrasados: stats.overdueLoans,
    totalUsuarios: stats.activeUsers,
  };
}
