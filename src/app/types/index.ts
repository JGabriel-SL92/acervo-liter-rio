export type UserRole = 'super_admin' | 'admin' | 'normal';

export interface User {
  id: string;
  nome: string;
  email: string;
  senha: string; // Hash simulado
  tipo: UserRole;
  ativo: boolean;
  criadoEm: string;
}

export interface Book {
  id: string;
  titulo: string;
  autor: string;
  edicao: string;
  urlCapa: string;
  quantidadeTotal: number;
  quantidadeDisponivel: number;
  categoria: string;
  isbn?: string;
  descricao?: string;
  criadoEm: string;
}

export interface Loan {
  id: string;
  livroId: string;
  livroTitulo: string;
  usuarioId: string;
  usuarioNome: string;
  usuarioEmail: string;
  dataRetirada: string;
  dataDevolucaoPrevista: string;
  dataDevolucaoReal?: string;
  renovacoes: number;
  maxRenovacoes: number;
  status: 'ativo' | 'devolvido' | 'atrasado';
  observacoes?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export interface LibraryStats {
  totalLivros: number;
  totalExemplares: number;
  exemplaresDisponiveis: number;
  emprestimosAtivos: number;
  emprestimosAtrasados: number;
  totalUsuarios: number;
}
