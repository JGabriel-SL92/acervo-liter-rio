import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './components/layout';
import { ProtectedRoute } from './components/protected-route';
import Login from './pages/login';
import Catalog from './pages/catalog';
import MyLoans from './pages/my-loans';
import AdminDashboard from './pages/admin/dashboard';
import BooksAdmin from './pages/admin/books-admin';
import LoansAdmin from './pages/admin/loans-admin';
import UsersAdmin from './pages/admin/users-admin';

export const router = createBrowserRouter([
  {
    path: '/entrar',
    Component: Login,
  },
  {
    path: '/',
    Component: Layout,
    children: [
      { 
        index: true, 
        element: <Navigate to="/catalogo" replace />
      },
      { 
        path: 'catalogo', 
        Component: Catalog 
      },
      {
        path: 'meus-emprestimos',
        element: (
          <ProtectedRoute>
            <MyLoans />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/livros',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
            <BooksAdmin />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/emprestimos',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
            <LoansAdmin />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/usuarios',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <UsersAdmin />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);