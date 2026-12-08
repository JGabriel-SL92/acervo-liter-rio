import { useLibraryData } from '../hooks/useLibraryData';
import { useAuth } from '../contexts/auth-context';
import { Loan } from '../types';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { BookOpen, Calendar, RotateCw, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useState } from 'react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { EmptyState, ErrorState, LoadingState } from '../components/page-state';

export default function MyLoans() {
  const { user } = useAuth();
  const { loans, books, loading, error, refresh, renovarEmprestimo } = useLibraryData({
    books: true,
    loans: true,
  });
  const [renewingLoan, setRenewingLoan] = useState<Loan | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) {
    return null;
  }

  const userLoans = loans.filter(loan => loan.usuarioId === user.id);
  const activeLoans = userLoans.filter(l => l.status === 'ativo' || l.status === 'atrasado');
  const returnedLoans = userLoans.filter(l => l.status === 'devolvido');

  const handleRenew = async () => {
    if (!renewingLoan) return;

    setIsSubmitting(true);
    try {
      await renovarEmprestimo(renewingLoan.id);
      toast.success('Empréstimo renovado com sucesso! Novo prazo: +10 dias.');
      setRenewingLoan(null);
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao renovar empréstimo.');
      setRenewingLoan(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getBookCover = (loan: Loan) => {
    if (loan.livroUrlCapa) return loan.livroUrlCapa;
    const book = books.find(b => b.id === loan.livroId);
    return book?.urlCapa || '';
  };

  const LoanCard = ({ loan }: { loan: Loan }) => {
    const daysUntilReturn = differenceInDays(new Date(loan.dataDevolucaoPrevista), new Date());
    const canRenew = loan.status === 'ativo' && loan.renovacoes < loan.maxRenovacoes;
    const isOverdue = loan.status === 'atrasado';
    const isReturned = loan.status === 'devolvido';

    return (
      <Card className={isOverdue ? 'border-destructive' : ''}>
        <CardHeader>
          <div className="flex items-start gap-4">
            <div className="w-16 h-24 flex-shrink-0 bg-muted rounded overflow-hidden">
              <ImageWithFallback
                src={getBookCover(loan)}
                alt={loan.livroTitulo}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-2">
                <CardTitle className="text-base md:text-lg line-clamp-2">
                  {loan.livroTitulo}
                </CardTitle>
                {isOverdue && <Badge variant="destructive">Atrasado</Badge>}
                {!isOverdue && !isReturned && <Badge>Ativo</Badge>}
                {isReturned && <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Devolvido</Badge>}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data de Retirada:</span>
              <span className="font-medium">
                {format(new Date(loan.dataRetirada), "dd/MM/yyyy", { locale: ptBR })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Previsão de Devolução:</span>
              <span className="font-medium">
                {format(new Date(loan.dataDevolucaoPrevista), "dd/MM/yyyy", { locale: ptBR })}
              </span>
            </div>
            {isReturned && loan.dataDevolucaoReal && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Data de Devolução:</span>
                <span className="font-medium">
                  {format(new Date(loan.dataDevolucaoReal), "dd/MM/yyyy", { locale: ptBR })}
                </span>
              </div>
            )}
            {!isReturned && (
              <div className="flex justify-between items-center pt-2 border-t">
                <span className="text-muted-foreground">
                  {isOverdue ? 'Dias de Atraso:' : 'Dias Restantes:'}
                </span>
                <Badge variant={isOverdue ? 'destructive' : daysUntilReturn < 3 ? 'outline' : 'secondary'}>
                  {isOverdue ? Math.abs(daysUntilReturn) : daysUntilReturn} {Math.abs(daysUntilReturn) === 1 ? 'dia' : 'dias'}
                </Badge>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t">
              <span className="text-muted-foreground">Renovações:</span>
              <div className="flex items-center gap-2">
                <span className="font-medium">{loan.renovacoes} / {loan.maxRenovacoes}</span>
                {canRenew ? (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    Pode renovar
                  </Badge>
                ) : !isReturned && (
                  <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                    Limite atingido
                  </Badge>
                )}
              </div>
            </div>
            {loan.observacoes && (
              <div className="pt-2 border-t">
                <span className="text-muted-foreground text-xs">Observações:</span>
                <p className="text-sm mt-1">{loan.observacoes}</p>
              </div>
            )}
          </div>

          {!isReturned && (
            <div className="flex gap-2 pt-2">
              <Button
                onClick={() => setRenewingLoan(loan)}
                disabled={!canRenew}
                className="flex-1"
                variant={canRenew ? 'default' : 'secondary'}
              >
                <RotateCw className="h-4 w-4 mr-2" />
                {canRenew ? 'Renovar Empréstimo' : isOverdue ? 'Empréstimo Atrasado' : 'Renovações Esgotadas'}
              </Button>
            </div>
          )}

          {!canRenew && !isReturned && loan.renovacoes >= loan.maxRenovacoes && (
            <div className="bg-orange-50 text-orange-700 border border-orange-200 p-3 rounded-lg text-sm">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <p>
                  Você atingiu o limite de renovações. É necessário devolver o livro fisicamente para poder pegá-lo novamente.
                </p>
              </div>
            </div>
          )}

          {isOverdue && (
            <div className="bg-destructive/10 text-destructive border border-destructive/20 p-3 rounded-lg text-sm">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <p>
                  <strong>Atenção:</strong> Este empréstimo está atrasado. Por favor, devolva o livro o quanto antes.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Meus Empréstimos</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Gerencie seus empréstimos e renovações
        </p>
      </div>

      {loading ? (
        <LoadingState message="Carregando seus empréstimos..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <>
          {/* Estatísticas Rápidas */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Empréstimos Ativos</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeLoans.length}</div>
                <p className="text-xs text-muted-foreground">
                  {activeLoans.filter(l => l.status === 'atrasado').length} atrasados
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Empréstimos</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userLoans.length}</div>
                <p className="text-xs text-muted-foreground">
                  {returnedLoans.length} devolvidos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Renovações Disponíveis</CardTitle>
                <RotateCw className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {activeLoans.reduce((sum, loan) => sum + (loan.maxRenovacoes - loan.renovacoes), 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  nos empréstimos ativos
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Empréstimos */}
          <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="active">
                Ativos ({activeLoans.length})
              </TabsTrigger>
              <TabsTrigger value="returned">
                Devolvidos ({returnedLoans.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="mt-6 space-y-4">
              {activeLoans.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-12 w-12" />}
                  title="Nenhum empréstimo ativo"
                  description="Você não possui empréstimos ativos no momento. Acesse o catálogo para solicitar novos livros."
                />
              ) : (
                activeLoans
                  .sort((a, b) => new Date(a.dataDevolucaoPrevista).getTime() - new Date(b.dataDevolucaoPrevista).getTime())
                  .map(loan => <LoanCard key={loan.id} loan={loan} />)
              )}
            </TabsContent>

            <TabsContent value="returned" className="mt-6 space-y-4">
              {returnedLoans.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle className="h-12 w-12" />}
                  title="Nenhum histórico de devolução"
                  description="Você ainda não devolveu nenhum livro."
                />
              ) : (
                returnedLoans
                  .sort((a, b) => new Date(b.dataDevolucaoReal || b.dataRetirada).getTime() - new Date(a.dataDevolucaoReal || a.dataRetirada).getTime())
                  .map(loan => <LoanCard key={loan.id} loan={loan} />)
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Dialog de Confirmação de Renovação */}
      <AlertDialog open={!!renewingLoan} onOpenChange={(open) => !open && setRenewingLoan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Renovação</AlertDialogTitle>
            <AlertDialogDescription>
              Você está renovando o empréstimo de "{renewingLoan?.livroTitulo}".
              <br /><br />
              Após a renovação, você terá mais <strong>10 dias</strong> para devolução.
              <br /><br />
              Renovações utilizadas: <strong>{renewingLoan?.renovacoes} de {renewingLoan?.maxRenovacoes}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleRenew} disabled={isSubmitting}>
              {isSubmitting ? 'Renovando...' : 'Confirmar Renovação'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
