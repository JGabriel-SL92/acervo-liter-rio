import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { BookOpen, Home, Library, FileText, Users as UsersIcon, LogOut, Menu, User } from 'lucide-react';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { Badge } from './ui/badge';
import { useState } from 'react';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const isAdmin = user && (user.tipo === 'admin' || user.tipo === 'super_admin');
  const isSuperAdmin = user && user.tipo === 'super_admin';

  const publicNavigation = [
    { name: 'Catálogo', href: '/catalogo', icon: Library },
  ];

  const userNavigation = [
    { name: 'Catálogo', href: '/catalogo', icon: Library },
    { name: 'Meus Empréstimos', href: '/meus-emprestimos', icon: FileText },
  ];

  const adminNavigation = [
    { name: 'Dashboard', href: '/admin', icon: Home },
    { name: 'Livros', href: '/admin/livros', icon: BookOpen },
    { name: 'Empréstimos', href: '/admin/emprestimos', icon: FileText },
    ...(isSuperAdmin ? [{ name: 'Usuários', href: '/admin/usuarios', icon: UsersIcon }] : []),
  ];

  const navigation = isAdmin ? adminNavigation : isAuthenticated ? userNavigation : publicNavigation;

  const handleLogout = () => {
    logout();
    navigate('/entrar');
  };

  const NavigationLinks = () => (
    <>
      {navigation.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.href;
        return (
          <Link
            key={item.name}
            to={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 border-r bg-card md:flex md:flex-col">
        <div className="flex h-full flex-col gap-2 p-4">
          <Link to={isAdmin ? '/admin' : '/catalogo'} className="mb-6 flex items-center gap-2 px-2">
            <BookOpen className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-lg font-semibold">BiblioLab</h1>
              <p className="text-xs text-muted-foreground">Sistema de Biblioteca</p>
            </div>
          </Link>

          {user && (
            <div className="mb-4 rounded-lg bg-muted p-3">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium truncate">{user.nome}</p>
              </div>
              <p className="text-xs text-muted-foreground truncate mb-2">{user.email}</p>
              {user.tipo === 'super_admin' && <Badge className="text-xs">Super Admin</Badge>}
              {user.tipo === 'admin' && <Badge variant="secondary" className="text-xs">Admin</Badge>}
              {user.tipo === 'normal' && <Badge variant="outline" className="text-xs">Usuário</Badge>}
            </div>
          )}

          <nav className="flex-1 space-y-1">
            <NavigationLinks />
          </nav>

          <div className="border-t pt-4 space-y-2">
            {!isAuthenticated ? (
              <Button asChild variant="default" className="w-full">
                <Link to="/entrar">Entrar</Link>
              </Button>
            ) : (
              <Button onClick={handleLogout} variant="outline" className="w-full">
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header Mobile */}
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-card px-4 md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-4">
              <Link to={isAdmin ? '/admin' : '/catalogo'} className="mb-6 flex items-center gap-2">
                <BookOpen className="h-8 w-8 text-primary" />
                <div>
                  <h1 className="text-lg font-semibold">BiblioLab</h1>
                  <p className="text-xs text-muted-foreground">Sistema de Biblioteca</p>
                </div>
              </Link>

              {user && (
                <div className="mb-4 rounded-lg bg-muted p-3">
                  <p className="text-sm font-medium truncate mb-1">{user.nome}</p>
                  <p className="text-xs text-muted-foreground truncate mb-2">{user.email}</p>
                  {user.tipo === 'super_admin' && <Badge className="text-xs">Super Admin</Badge>}
                  {user.tipo === 'admin' && <Badge variant="secondary" className="text-xs">Admin</Badge>}
                  {user.tipo === 'normal' && <Badge variant="outline" className="text-xs">Usuário</Badge>}
                </div>
              )}

              <nav className="space-y-1 mb-4">
                <NavigationLinks />
              </nav>

              {!isAuthenticated ? (
                <Button asChild variant="default" className="w-full">
                  <Link to="/entrar" onClick={() => setOpen(false)}>Entrar</Link>
                </Button>
              ) : (
                <Button onClick={() => { handleLogout(); setOpen(false); }} variant="outline" className="w-full">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sair
                </Button>
              )}
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <h1 className="font-semibold">BiblioLab</h1>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
