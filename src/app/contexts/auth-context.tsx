import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { apiRequest, getAuthToken, setAuthToken } from '../lib/api';
import { ApiUser, mapUserFromApi } from '../lib/mappers';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
  register: (nome: string, email: string, senha: string) => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
}

interface AuthResponse {
  user: ApiUser;
  token: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    apiRequest<{ user: ApiUser }>('/api/auth/me', { signal: controller.signal })
      .then((data) => {
        setUser(mapUserFromApi(data.user));
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const login = async (email: string, senha: string): Promise<void> => {
    const data = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password: senha },
    });

    setAuthToken(data.token);
    setUser(mapUserFromApi(data.user));
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const register = async (nome: string, email: string, senha: string): Promise<void> => {
    const data = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: { name: nome, email, password: senha },
    });

    setAuthToken(data.token);
    setUser(mapUserFromApi(data.user));
  };

  const hasRole = (roles: UserRole[]): boolean => {
    return user ? roles.includes(user.tipo) : false;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        register,
        hasRole,
      }}
    >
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
