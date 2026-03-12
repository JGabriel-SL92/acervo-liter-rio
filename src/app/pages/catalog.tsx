import { useState } from 'react';
import { useLibraryData } from '../hooks/useLibraryData';
import { useAuth } from '../contexts/auth-context';
import { Book } from '../types';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { BookOpen, Search, Filter, BookMarked, User } from 'lucide-react';
import { toast } from 'sonner';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

const categorias = [
  'Todas',
  'Inteligência Artificial',
  'Algoritmos',
  'Redes',
  'Engenharia de Software',
  'Banco de Dados',
  'Sistemas Operacionais',
  'Computação Gráfica',
  'Segurança',
  'Outras'
];

export default function Catalog() {
  const { books, criarEmprestimo } = useLibraryData();
  const { user, isAuthenticated } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isLoanDialogOpen, setIsLoanDialogOpen] = useState(false);
  const [observacoes, setObservacoes] = useState('');

  const filteredBooks = books.filter(book => {
    const matchesSearch = 
      book.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.autor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (book.isbn && book.isbn.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = categoryFilter === 'Todas' || book.categoria === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  const handleLoanRequest = (book: Book) => {
    if (!isAuthenticated) {
      toast.error('Você precisa estar logado para solicitar um empréstimo');
      return;
    }

    if (book.quantidadeDisponivel < 1) {
      toast.error('Este livro não está disponível no momento');
      return;
    }

    setSelectedBook(book);
    setIsLoanDialogOpen(true);
  };

  const confirmLoan = () => {
    if (!selectedBook || !user) return;

    try {
      criarEmprestimo(
        selectedBook.id,
        user.id,
        user.nome,
        user.email,
        observacoes
      );

      toast.success('Empréstimo realizado com sucesso! Você tem 10 dias para devolução.');
      setIsLoanDialogOpen(false);
      setSelectedBook(null);
      setObservacoes('');
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 max-w-7xl">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Catálogo de Livros</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Explore nosso acervo e solicite empréstimos
          </p>
        </div>
        {isAuthenticated && user && (
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <User className="h-5 w-5 text-muted-foreground" />
            <div className="text-sm">
              <p className="font-medium">{user.nome}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        )}
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por título, autor ou ISBN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="w-full md:w-64">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grade de Livros */}
      {filteredBooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">Nenhum livro encontrado</p>
            <p className="text-sm text-muted-foreground text-center">
              Tente ajustar os filtros de busca
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="text-sm text-muted-foreground mb-2">
            {filteredBooks.length} {filteredBooks.length === 1 ? 'livro encontrado' : 'livros encontrados'}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBooks.map((book) => (
              <Card key={book.id} className="flex flex-col overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-[2/3] relative bg-muted overflow-hidden">
                  <ImageWithFallback
                    src={book.urlCapa}
                    alt={book.titulo}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2">
                    <Badge variant={book.quantidadeDisponivel > 0 ? 'default' : 'destructive'}>
                      {book.quantidadeDisponivel > 0 ? 'Disponível' : 'Indisponível'}
                    </Badge>
                  </div>
                </div>
                <CardHeader className="flex-1">
                  <div className="mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {book.categoria}
                    </Badge>
                  </div>
                  <CardTitle className="line-clamp-2 text-base md:text-lg">
                    {book.titulo}
                  </CardTitle>
                  <CardDescription className="line-clamp-1">{book.autor}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Edição:</span>
                    <span className="font-medium">{book.edicao}</span>
                  </div>
                  {book.isbn && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ISBN:</span>
                      <span className="font-mono text-xs">{book.isbn}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-muted-foreground">Disponíveis:</span>
                    <Badge variant="outline">
                      {book.quantidadeDisponivel} / {book.quantidadeTotal}
                    </Badge>
                  </div>
                  {book.descricao && (
                    <p className="text-muted-foreground text-xs line-clamp-2 pt-2 border-t">
                      {book.descricao}
                    </p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={() => handleLoanRequest(book)}
                    disabled={book.quantidadeDisponivel < 1}
                    className="w-full"
                    variant={book.quantidadeDisponivel > 0 ? 'default' : 'secondary'}
                  >
                    <BookMarked className="h-4 w-4 mr-2" />
                    {book.quantidadeDisponivel > 0 ? 'Solicitar Empréstimo' : 'Indisponível'}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Dialog de Confirmação de Empréstimo */}
      <Dialog open={isLoanDialogOpen} onOpenChange={setIsLoanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Empréstimo</DialogTitle>
            <DialogDescription>
              Você está solicitando o empréstimo do seguinte livro:
            </DialogDescription>
          </DialogHeader>
          {selectedBook && (
            <div className="space-y-4">
              <div className="flex gap-4 p-4 bg-muted rounded-lg">
                <div className="w-16 h-24 flex-shrink-0 bg-background rounded overflow-hidden">
                  <ImageWithFallback
                    src={selectedBook.urlCapa}
                    alt={selectedBook.titulo}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium line-clamp-2">{selectedBook.titulo}</p>
                  <p className="text-sm text-muted-foreground">{selectedBook.autor}</p>
                  <p className="text-xs text-muted-foreground mt-1">{selectedBook.edicao}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm p-4 bg-primary/5 rounded-lg border border-primary/20">
                <p className="font-medium">Informações do Empréstimo:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Prazo de devolução: <strong className="text-foreground">10 dias corridos</strong></li>
                  <li>• Renovações permitidas: <strong className="text-foreground">até 3 vezes</strong></li>
                  <li>• Prazo máximo total: <strong className="text-foreground">40 dias</strong></li>
                </ul>
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações (opcional)</Label>
                <Textarea
                  id="observacoes"
                  placeholder="Adicione observações sobre o empréstimo..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLoanDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={confirmLoan}>
              Confirmar Empréstimo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
