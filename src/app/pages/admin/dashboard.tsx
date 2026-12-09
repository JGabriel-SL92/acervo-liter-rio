import { useLibraryData } from '../../hooks/useLibraryData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { BookOpen, Users, AlertCircle, TrendingUp, Calendar, CheckCircle } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Link } from 'react-router';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ErrorState, LoadingState } from '../../components/page-state';

export default function AdminDashboard() {
  const { stats, loans, books, loading, error, refresh } = useLibraryData({
    books: true,
    loans: true,
    stats: true,
  });

  const recentLoans = loans
    .filter(l => l.status === 'ativo' || l.status === 'atrasado')
    .sort((a, b) => new Date(b.dataRetirada).getTime() - new Date(a.dataRetirada).getTime())
    .slice(0, 5);

  const recentBooks = [...books]
    .sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Dashboard Administrativo</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Visão geral do sistema de biblioteca
        </p>
      </div>

      {loading ? (
        <LoadingState message="Carregando estatísticas..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <>
          {/* Cards de Estatísticas */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Livros</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalLivros}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.totalExemplares} exemplares
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Empréstimos Ativos</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.emprestimosAtivos}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.exemplaresDisponiveis} disponíveis
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Atrasados</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">{stats.emprestimosAtrasados}</div>
                <p className="text-xs text-muted-foreground">Requerem atenção</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsuarios}</div>
                <p className="text-xs text-muted-foreground">Cadastrados no sistema</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Empréstimos Recentes */}
            <Card>
              <CardHeader>
                <CardTitle>Empréstimos Recentes</CardTitle>
                <CardDescription>Últimos empréstimos ativos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentLoans.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhum empréstimo ativo
                    </p>
                  ) : (
                    recentLoans.map((loan) => (
                      <div key={loan.id} className="flex items-start gap-3 pb-3 border-b last:border-0">
                        <div className="rounded-full p-2 bg-muted">
                          {loan.status === 'atrasado' ? (
                            <AlertCircle className="h-4 w-4 text-destructive" />
                          ) : (
                            <Calendar className="h-4 w-4" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{loan.livroTitulo}</p>
                          <p className="text-xs text-muted-foreground">{loan.usuarioNome}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant={loan.status === 'atrasado' ? 'destructive' : 'default'} className="text-xs">
                              {loan.status === 'atrasado' ? 'Atrasado' : 'Ativo'}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              Devolução: {format(new Date(loan.dataDevolucaoPrevista), 'dd/MM/yyyy', { locale: ptBR })}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  {recentLoans.length > 0 && (
                    <Link to="/admin/emprestimos" className="block text-sm text-primary hover:underline text-center pt-2">
                      Ver todos os empréstimos →
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Livros Recentes */}
            <Card>
              <CardHeader>
                <CardTitle>Livros Adicionados Recentemente</CardTitle>
                <CardDescription>Últimas aquisições do acervo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentBooks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhum livro cadastrado no acervo
                    </p>
                  ) : (
                    recentBooks.map((book) => (
                      <div key={book.id} className="flex items-start gap-3 pb-3 border-b last:border-0">
                        <div className="rounded-full p-2 bg-primary/10">
                          <BookOpen className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{book.titulo}</p>
                          <p className="text-xs text-muted-foreground">{book.autor}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {book.categoria}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {book.quantidadeDisponivel}/{book.quantidadeTotal} disponíveis
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <Link to="/admin/livros" className="block text-sm text-primary hover:underline text-center pt-2">
                    Ver todo o acervo →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estatísticas Detalhadas */}
          <Card>
            <CardHeader>
              <CardTitle>Estatísticas do Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-8 w-8 text-green-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-2xl font-bold">{stats.exemplaresDisponiveis}</p>
                    <p className="text-sm text-muted-foreground">Exemplares Disponíveis</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-8 w-8 text-blue-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-2xl font-bold">{stats.emprestimosAtivos}</p>
                    <p className="text-sm text-muted-foreground">Empréstimos Ativos</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-8 w-8 text-purple-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-2xl font-bold">
                      {stats.totalExemplares > 0
                        ? ((stats.emprestimosAtivos / stats.totalExemplares) * 100).toFixed(1)
                        : 0}%
                    </p>
                    <p className="text-sm text-muted-foreground">Taxa de Utilização</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
