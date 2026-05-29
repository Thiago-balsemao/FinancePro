import { useEffect, useState } from 'react';
import { Tag, Plus, Edit2, Trash2, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Toast } from './Toast';
import { Categoria, Transacao } from '../types/database'; // Certifique-se de que Transacao também está importado

// Se a interface Categoria em '../types/database' não tiver 'valorTotal',
// você pode precisar adicioná-lo lá. Exemplo:
// export interface Categoria {
//   id: string;
//   nome: string;
//   cor: string | null;
//   user_id?: string;
//   valorTotal?: number; // Adicione esta linha
// }

export function CategoriasPage() {
  const { user } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Categoria | null>(null);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#EF4444');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(
    null,
  );

  useEffect(() => {
    loadCategorias();
  }, [user]);

  async function loadCategorias() {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Buscar categorias do usuário
      // MANTIDO: .eq('user_id', user.id) - Remova se suas categorias forem globais ou não tiverem user_id
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('categorias')
        .select('*')
        .eq('user_id', user.id) 
        .order('nome', { ascending: true });

      if (categoriesError) throw categoriesError;

      // 2. Buscar transações do usuário
      // CORRIGIDO: REMOVIDO .eq('user_id', user.id) pois a coluna não existe na sua tabela 'transacoes'
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transacoes')
        .select('valor, tipo, categoria_id'); // <--- AQUI ESTÁ A MUDANÇA PRINCIPAL

      if (transactionsError) throw transactionsError;

      // 3. Calcular o total de valor por categoria
      const categoryTotals = new Map<string, number>();
      transactionsData.forEach((t: Transacao) => { // Tipagem explícita para Transacao
        if (t.categoria_id) {
          const value = t.tipo === 'receita' ? Number(t.valor) : -Number(t.valor);
          categoryTotals.set(t.categoria_id, (categoryTotals.get(t.categoria_id) || 0) + value);
        }
      });

      // 4. Adicionar o valorTotal a cada categoria
      const categoriesWithTotals = categoriesData.map((cat) => ({
        ...cat,
        valorTotal: categoryTotals.get(cat.id) || 0, // Adiciona valorTotal
      }));

      setCategorias(categoriesWithTotals);
    } catch (err) {
      console.error('Erro ao carregar categorias:', err);
      setToast({ message: 'Erro ao carregar categorias', type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditing(null);
    setNome('');
    setCor('#EF4444');
  }

  function handleEdit(cat: Categoria) {
    setEditing(cat);
    setNome(cat.nome);
    setCor(cat.cor || '#EF4444');
  }

  async function handleDelete(id: string) {
    try {
      const { error } = await supabase.from('categorias').delete().eq('id', id);
      if (error) throw error;
      setCategorias((prev) => prev.filter((c) => c.id !== id));
      setToast({ message: 'Categoria excluída', type: 'success' });
      if (editing?.id === id) resetForm();
    } catch (err) {
      console.error('Erro ao excluir categoria:', err);
      setToast({ message: 'Erro ao excluir categoria', type: 'error' });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) {
      setToast({ message: 'Informe um nome para a categoria', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from('categorias')
          .update({ nome, cor })
          .eq('id', editing.id);

        if (error) throw error;
        setToast({ message: 'Categoria atualizada!', type: 'success' });
      } else {
        const { error } = await supabase.from('categorias').insert({
          nome,
          cor,
          user_id: user?.id, // Garante que a categoria é associada ao usuário
        });
        if (error) throw error;
        setToast({ message: 'Categoria criada!', type: 'success' });
      }

      resetForm();
      loadCategorias();
    } catch (err) {
      console.error('Erro ao salvar categoria:', err);
      setToast({ message: 'Erro ao salvar categoria', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            Categorias
          </h1>
          <p className="text-sm text-text-secondary">
            Organize suas despesas e receitas por categorias
          </p>
        </div>
      </div>

      {/* Formulário */}
      <section className="bg-surface rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
            <Tag className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              {editing ? 'Editar categoria' : 'Nova categoria'}
            </h2>
            <p className="text-xs text-text-secondary">
              Defina o nome e a cor que será usada nos gráficos
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Nome
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-border bg-layout text-text-primary text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
              placeholder="Ex: Alimentação, Moradia, Lazer..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Cor
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={cor}
                onChange={(e) => setCor(e.target.value)}
                className="h-10 w-14 rounded-lg border border-border bg-layout cursor-pointer"
              />
              <div className="flex-1 h-10 rounded-lg border border-border bg-layout flex items-center justify-center text-xs text-text-secondary">
                {cor}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            {editing ? (
              <>
                <Save className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar'}
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                {saving ? 'Criando...' : 'Criar'}
              </>
            )}
          </button>
        </form>
      </section>

      {/* Lista de categorias */}
      <section className="bg-surface rounded-xl border border-border p-5">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-16 rounded-lg bg-layout animate-pulse"
              />
            ))}
          </div>
        ) : categorias.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-text-secondary mb-2">
              Nenhuma categoria cadastrada ainda.
            </p>
            <p className="text-xs text-text-secondary">
              Crie suas categorias para organizar melhor seus gastos.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {categorias.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between px-3 py-3 rounded-lg bg-layout hover:bg-layout/70 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: cat.cor || '#EF4444' }}
                  />
                  <span className="text-sm text-text-primary font-medium">
                    {cat.nome}
                  </span>
                  {/* Exibe o valor total da categoria */}
                  {cat.valorTotal !== undefined && (
                    <span className={`text-xs font-medium ${cat.valorTotal >= 0 ? 'text-success' : 'text-danger'}`}>
                      {cat.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(cat)}
                    className="p-1.5 rounded-md text-text-secondary hover:text-primary hover:bg-surface transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    className="p-1.5 rounded-md text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}