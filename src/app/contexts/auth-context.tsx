import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, senha: string) => Promise<boolean>;
  logout: () => void;
  register: (nome: string, email: string, senha: string) => Promise<boolean>;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USERS_KEY = 'biblioteca_usuarios';
const AUTH_KEY = 'biblioteca_auth';

// Usuário super admin padrão
const defaultSuperAdmin: User = {
  id: 'super-admin-1',
  nome: 'Administrador Principal',
  email: 'admin@biblioteca.edu',
  senha: 'admin123', // Em produção, usar hash
  tipo: 'super_admin',
  ativo: true,
  criadoEm: new Date().toISOString()
};

// Usuários de exemplo
const defaultUsers: User[] = [
  defaultSuperAdmin,
  {
    id: 'admin-1',
    nome: 'João Bibliotecário',
    email: 'joao@biblioteca.edu',
    senha: 'admin123',
    tipo: 'admin',
    ativo: true,
    criadoEm: new Date().toISOString()
  },
  {
    id: 'user-1',
    nome: 'Maria Silva',
    email: 'maria@universidade.edu',
    senha: 'user123',
    tipo: 'normal',
    ativo: true,
    criadoEm: new Date().toISOString()
  }
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Inicializar usuários padrão
  useEffect(() => {
    const storedUsers = localStorage.getItem(USERS_KEY);
    if (!storedUsers) {
      localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
    }

    // Verificar sessão salva
    const savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth) {
      try {
        const authData = JSON.parse(savedAuth);
        const users: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        const foundUser = users.find(u => u.id === authData.userId && u.ativo);
        if (foundUser) {
          setUser(foundUser);
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('Erro ao restaurar sessão:', error);
      }
    }
  }, []);

  const login = async (email: string, senha: string): Promise<boolean> => {
    try {
      const users: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      const foundUser = users.find(
        u => u.email === email && u.senha === senha && u.ativo
      );

      if (foundUser) {
        setUser(foundUser);
        setIsAuthenticated(true);
        localStorage.setItem(AUTH_KEY, JSON.stringify({ userId: foundUser.id }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erro no login:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_KEY);
  };

  const register = async (nome: string, email: string, senha: string): Promise<boolean> => {
    try {
      const users: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      
      // Verificar se email já existe
      if (users.some(u => u.email === email)) {
        return false;
      }

      const newUser: User = {
        id: `user-${Date.now()}`,
        nome,
        email,
        senha,
        tipo: 'normal',
        ativo: true,
        criadoEm: new Date().toISOString()
      };

      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));

      // Auto login após registro
      setUser(newUser);
      setIsAuthenticated(true);
      localStorage.setItem(AUTH_KEY, JSON.stringify({ userId: newUser.id }));

      return true;
    } catch (error) {
      console.error('Erro no registro:', error);
      return false;
    }
  };

  const hasRole = (roles: UserRole[]): boolean => {
    return user ? roles.includes(user.tipo) : false;
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, register, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
