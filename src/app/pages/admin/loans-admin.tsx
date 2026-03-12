import { useState } from 'react';
import { useLibraryData } from '../../hooks/useLibraryData';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../../components/ui/alert-dialog';
import { Search, CheckCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loan } from '../../types';

export default function LoansAdmin() {
  const { loans, devolverEmprestimo, excluirEmprestimo } = useLibraryData();
  const [searchTerm, setSearchTerm] = useState('');
  const [returningLoan, setReturningLoan] = useState<Loan | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<Loan | null>(null);

  const filterLoans = (status: string) => {
    return loans.filter(loan => {
      const matchesSearch = 
        loan.livroTitulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loan.usuarioNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loan.usuarioEmail.toLowerCase().includes(searchTerm.toLowerCase());

      if (status === 'ativos') return (loan.status === 'ativo' || loan.status === 'atrasado') && matchesSearch;
      if (status === 'atrasados') return loan.status === 'atrasado' && matchesSearch;
      if (status === 'devolvidos') return loan.status === 'devolvido' && matchesSearch;
      return matchesSearch;
    }).sort((a, b) => new Date(b.dataRetirada).getTime() - new Date(a.dataRetirada).getTime());
  };

  const handleReturn = () => {
    if (returningLoan) {
      devolverEmprestimo(returningLoan.id);
      toast.success('Devolução registrada!');
      setReturningLoan(null);
    }
  };

  const handleDelete = () => {
    if (deletingLoan) {
      excluirEmprestimo(deletingLoan.id);
      toast.success('Empréstimo removido!');
      setDeletingLoan(null);
    }
  };

  const LoanRow = ({ loan }: { loan: Loan }) => {
    const days = differenceInDays(new Date(loan.dataDevolucaoPrevista), new Date());
    const isOverdue = loan.status === 'atrasado';

    return (
      <Card className="mb-3">
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-[2fr,1.5fr,1fr,auto]">
            <div>
              <p className="font-medium">{loan.livroTitulo}</p>
              <p className="text-sm text-muted-foreground">{loan.usuarioNome}</p>
              <p className="text-xs text-muted-foreground">{loan.usuarioEmail}</p>
            </div>
            <div className="text-sm space-y-1">
              <div>Retirada: {format(new Date(loan.dataRetirada), 'dd/MM/yyyy')}</div>
              <div>Devolução: {format(new Date(loan.dataDevolucaoPrevista), 'dd/MM/yyyy')}</div>
              {loan.dataDevolucaoReal && <div>Devolvido: {format(new Date(loan.dataDevolucaoReal), 'dd/MM/yyyy')}</div>}
            </div>
            <div className="flex flex-col gap-2">
              <Badge variant={isOverdue ? 'destructive' : loan.status === 'devolvido' ? 'outline' : 'default'}>
                {loan.status === 'atrasado' ? 'Atrasado' : loan.status === 'devolvido' ? 'Devolvido' : 'Ativo'}
              </Badge>
              <Badge variant="secondary">
                Renov: {loan.renovacoes}/{loan.maxRenovacoes}
              </Badge>
              {!loan.dataDevolucaoReal && (
                <Badge variant={isOverdue ? 'destructive' : days < 3 ? 'outline' : 'secondary'}>
                  {isOverdue ? `${Math.abs(days)}d atraso` : `${days}d restantes`}
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              {loan.status !== 'devolvido' && (
                <Button size="sm" onClick={() => setReturningLoan(loan)}>
                  <CheckCircle className="h-4 w-4" />
                </Button>
              )}
              <Button size="sm" variant="destructive" onClick={() => setDeletingLoan(loan)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Gerenciar Empréstimos</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Controle todos os empréstimos da biblioteca
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por livro, usuário ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="ativos">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="ativos">Ativos ({loans.filter(l => l.status === 'ativo' || l.status === 'atrasado').length})</TabsTrigger>
          <TabsTrigger value="atrasados">Atrasados ({loans.filter(l => l.status === 'atrasado').length})</TabsTrigger>
          <TabsTrigger value="devolvidos">Devolvidos ({loans.filter(l => l.status === 'devolvido').length})</TabsTrigger>
        </TabsList>

        <TabsContent value="ativos" className="mt-6">
          {filterLoans('ativos').map(loan => <LoanRow key={loan.id} loan={loan} />)}
        </TabsContent>

        <TabsContent value="atrasados" className="mt-6">
          {filterLoans('atrasados').map(loan => <LoanRow key={loan.id} loan={loan} />)}
        </TabsContent>

        <TabsContent value="devolvidos" className="mt-6">
          {filterLoans('devolvidos').map(loan => <LoanRow key={loan.id} loan={loan} />)}
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!returningLoan} onOpenChange={(open) => !open && setReturningLoan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Devolução</AlertDialogTitle>
            <AlertDialogDescription>
              Registrar devolução de "{returningLoan?.livroTitulo}" por {returningLoan?.usuarioNome}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleReturn}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingLoan} onOpenChange={(open) => !open && setDeletingLoan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>Excluir este registro de empréstimo?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
