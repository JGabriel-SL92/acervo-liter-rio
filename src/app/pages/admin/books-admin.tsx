import { useState } from 'react';
import { useLibraryData } from '../../hooks/useLibraryData';
import { Book } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../../components/ui/alert-dialog';
import { Plus, Search, Pencil, Trash2, BookOpen, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';
import { EmptyState, ErrorState, LoadingState } from '../../components/page-state';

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

export default function BooksAdmin() {
  const { books, loading, error, refresh, adicionarLivro, atualizarLivro, excluirLivro } = useLibraryData({
    books: true,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    titulo: '',
    autor: '',
    edicao: '',
    urlCapa: '',
    quantidadeTotal: 1,
    categoria: '',
    isbn: '',
    descricao: ''
  });

  const filteredBooks = books.filter(book => {
    const matchesSearch =
      book.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.autor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (book.isbn && book.isbn.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = categoryFilter === 'Todas' || book.categoria === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const resetForm = () => {
    setFormData({
      titulo: '',
      autor: '',
      edicao: '',
      urlCapa: '',
      quantidadeTotal: 1,
      categoria: '',
      isbn: '',
      descricao: ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.categoria) {
      toast.error('Selecione uma categoria.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingBook) {
        await atualizarLivro(editingBook.id, formData);
        toast.success('Livro atualizado com sucesso!');
        setEditingBook(null);
      } else {
        await adicionarLivro(formData);
        toast.success('Livro adicionado ao acervo!');
        setIsAddDialogOpen(false);
      }
      resetForm();
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao salvar livro.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (book: Book) => {
    setFormData({
      titulo: book.titulo,
      autor: book.autor,
      edicao: book.edicao,
      urlCapa: book.urlCapa,
      quantidadeTotal: book.quantidadeTotal,
      categoria: book.categoria,
      isbn: book.isbn || '',
      descricao: book.descricao || ''
    });
    setEditingBook(book);
  };

  const handleDelete = async () => {
    if (!deletingBook) return;

    setIsSubmitting(true);
    try {
      await excluirLivro(deletingBook.id);
      toast.success('Livro removido do acervo!');
      setDeletingBook(null);
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao remover livro.');
      setDeletingBook(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderBookForm = () => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="titulo">Título *</Label>
          <Input
            id="titulo"
            value={formData.titulo}
            onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="autor">Autor(es) *</Label>
          <Input
            id="autor"
            value={formData.autor}
            onChange={(e) => setFormData({ ...formData, autor: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edicao">Edição *</Label>
          <Input
            id="edicao"
            value={formData.edicao}
            onChange={(e) => setFormData({ ...formData, edicao: e.target.value })}
            required
            placeholder="Ex: 3ª Edição"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="isbn">ISBN</Label>
          <Input
            id="isbn"
            value={formData.isbn}
            onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
            placeholder="978-XXXXXXXXXX"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="categoria">Categoria *</Label>
          <Select value={formData.categoria} onValueChange={(value) => setFormData({ ...formData, categoria: value })}>
            <SelectTrigger id="categoria">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {categorias.filter(c => c !== 'Todas').map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="quantidadeTotal">Quantidade Total *</Label>
          <Input
            id="quantidadeTotal"
            type="number"
            min="1"
            value={formData.quantidadeTotal}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              setFormData({ ...formData, quantidadeTotal: Number.isNaN(parsed) ? 1 : parsed });
            }}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="urlCapa">URL da Capa</Label>
        <Input
          id="urlCapa"
          type="url"
          value={formData.urlCapa}
          onChange={(e) => setFormData({ ...formData, urlCapa: e.target.value })}
          placeholder="https://exemplo.com/capa.jpg"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="descricao">Descrição</Label>
        <Textarea
          id="descricao"
          value={formData.descricao}
          onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
          rows={3}
          placeholder="Breve descrição do livro..."
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => {
            setIsAddDialogOpen(false);
            setEditingBook(null);
            resetForm();
          }}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : editingBook ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Gerenciar Livros</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Adicione e gerencie o acervo da biblioteca
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Livro
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Livro</DialogTitle>
              <DialogDescription>
                Preencha os dados do livro para adicionar ao acervo
              </DialogDescription>
            </DialogHeader>
            {renderBookForm()}
          </DialogContent>
        </Dialog>
      </div>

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

      {loading ? (
        <LoadingState message="Carregando acervo..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : filteredBooks.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-12 w-12" />}
          title="Nenhum livro encontrado"
          description={books.length === 0 ? 'Clique em "Adicionar Livro" para cadastrar o primeiro título.' : 'Tente ajustar os filtros de busca.'}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredBooks.map((book) => (
            <Card key={book.id} className="flex flex-col overflow-hidden">
              <div className="aspect-[2/3] relative bg-muted">
                <ImageWithFallback
                  src={book.urlCapa}
                  alt={book.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div>
                  <Badge variant="secondary" className="text-xs mb-2">{book.categoria}</Badge>
                  <h3 className="font-semibold line-clamp-2 text-sm">{book.titulo}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">{book.autor}</p>
                </div>
                <div className="text-xs space-y-1 flex-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Edição:</span>
                    <span>{book.edicao}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Disponíveis:</span>
                    <Badge variant={book.quantidadeDisponivel > 0 ? 'default' : 'destructive'} className="text-xs">
                      {book.quantidadeDisponivel} / {book.quantidadeTotal}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEdit(book)}>
                    <Pencil className="h-3 w-3 mr-1" />
                    Editar
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setDeletingBook(book)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editingBook} onOpenChange={(open) => !open && setEditingBook(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Livro</DialogTitle>
            <DialogDescription>Atualize as informações do livro</DialogDescription>
          </DialogHeader>
          {renderBookForm()}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingBook} onOpenChange={(open) => !open && setDeletingBook(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar remoção</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{deletingBook?.titulo}" do catálogo? O histórico de empréstimos será preservado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? 'Removendo...' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
