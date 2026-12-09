import { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { UserRole } from '../types';
import { LoadingState } from './page-state';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="p-6">
        <LoadingState message="Verificando sessão..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/entrar" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.tipo)) {
    return <Navigate to="/catalogo" replace />;
  }

  return <>{children}</>;
}
