import { useState, useEffect } from 'react';
import { CreditCard as Edit2, Save, X, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, Plus, Trash2, FolderPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Categoria, Orcamento, Transacao, Extrato } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { Toast } from './Toast';

interface CategoriasPageProps {
  selectedExtratos: Extrato[];
}

export function CategoriasPage({ selectedExtratos }: CategoriasPageProps) {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Estados do Novo Formulário de Criação
  const [novoNome, setNovoNome] = useState('');
  const [novaCor, setNovaCor] = useState('#3b82f6');
  const [novoTipo, setNovoTipo] = useState<'despesa' | 'receita'>('despesa');

  const coresSugeridas = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', 
    '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#6b7280'
  ];

  const { user } = useAuth();
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    loadData();
  }, [user, selectedExtratos]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // 1. Carrega as categorias do banco
      let { data: categoriasData } = await supabase
        .from('categorias')
        .select('*')
        .order('nome', { ascending: true });

      // 2. Se o banco estiver zeradinho, insere as padrões automaticamente
      if (!categoriasData || categoriasData.length === 0) {
        const categoriasPadrao = [
          { user_id: user.id, nome: 'Moradia', cor: '#ef4444', tipo: 'despesa' },
          { user_id: user.id, nome: 'Alimentação', cor: '#f59e0b', tipo: 'despesa' },
          { user_id: user.id, nome: 'Transporte', cor: '#3b82f6', tipo: 'despesa' },
          { user_id: user.id, nome: 'Lazer', cor: '#ec4899', tipo: 'despesa' },
          { user_id: user.id, nome: 'Saúde', cor: '#14b8a6', tipo: 'despesa' },
          { user_id: user.id, nome: 'Educação', cor: '#f97316', tipo: 'despesa' },
          { user_id: user.id, nome: 'Compras', cor: '#8b5cf6', tipo: 'despesa' },
          { user_id: user.id, nome: 'Delivery', cor: '#eab308', tipo: 'despesa' },
          { user_id: user.id, nome: 'Serviços', cor: '#6366f1', tipo: 'despesa' },
          { user_id: user.id, nome: 'Outros', cor: '#6b7280', tipo: 'despesa' },
          
          { user_id: user.id, nome: 'Salário', cor: '#10b981', tipo: 'receita' },
          { user_id: user.id, nome: 'Investimentos', cor: '#2563eb', tipo: 'receita' },
          { user_id: user.id, nome: 'Freelance', cor: '#a855f7', tipo: 'receita' },
          { user_id: user.id, nome: 'Outros Rendimentos', cor: '#4b5563', tipo: 'receita' }
        ];

        const { data: insertedData, error: insertError } = await supabase
          .from('categorias')
          .insert(categoriasPadrao)
          .select();

        if (insertError) throw insertError;
        categoriasData = insertedData;
      }

      setCategorias(categoriasData || []);

      // Load budgets
      const { data: orcamentosData } = await supabase
        .from('orcamentos')
        .select(`*, categoria:categorias(*)`)
        .eq('user_id', user.id)
        .eq('mes', currentMonth)
        .eq('ano', currentYear);
      setOrcamentos(orcamentosData || []);

      // Load transactions if extratos are selected
      if (selectedExtratos.length > 0) {
        const extratoIds = selectedExtratos.map((e) => e.id);
        const { data: transacoesData } = await supabase
          .from('transacoes')
          .select(`*, categoria:categorias(*)`)
          .in('extrato_id', extratoIds);
        setTransacoes((transacoesData as Transacao[]) || []);
      } else {
        setTransacoes([]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setToast({ message: 'Erro ao carregar dados', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Função para criar categoria personalizada pelo painel
  const handleCriarCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim() || !user) return;

    try {
      const { error } = await supabase
        .from('categorias')
        .insert([{ 
          nome: novoNome.trim(), 
          cor: novaCor, 
          tipo: novoTipo, 
          user_id: user.id 
        }]);

      if (error) throw error;

      setNovoNome('');
      setToast({ message: 'Categoria criada com sucesso!', type: 'success' });
      loadData(); // Recarrega a tela já com a nova na lista
    } catch (error) {
      console.error(error);
      setToast({ message: 'Erro ao criar categoria', type: 'error' });
    }
  };

  // Função para deletar categoria personalizada
  const handleDeletarCategoria = async (id: string, nomeCat: string) => {
    if (!confirm(`Tem certeza que deseja excluir a categoria "${nomeCat}"?`)) return;

    try {
      const { error } = await supabase
        .from('categorias')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setToast({ message: 'Categoria excluída!', type: 'success' });
      loadData();
    } catch (error) {
      console.error(error);
      setToast({ message: 'Erro ao excluir categoria', type: 'error' });
    }
  };

  const getSpendingByCategory = (categoriaId: string): number => {
    return transacoes
      .filter((t) => t.categoria_id === categoriaId && t.tipo === 'despesa')
      .reduce((sum, t) => sum + t.valor, 0);
  };

  const getOrcamento = (categoriaId: string): Orcamento | undefined => {
    return orcamentos.find((o) => o.categoria_id === categoriaId);
  };

  const handleSetBudget = (categoriaId: string) => {
    const orcamento = getOrcamento(categoriaId);
    setEditingId(categoriaId);
    setEditValue(orcamento?.limite?.toString() || '');
  };

  const handleSaveBudget = async (categoriaId: string) => {
    if (!user) return;

    const limite = parseFloat(editValue);
    if (isNaN(limite) || limite < 0) {
      setToast({ message: 'Valor inválido', type: 'error' });
      return;
    }

    try {
      const existingOrcamento = getOrcamento(categoriaId);

      if (existingOrcamento) {
        await supabase
          .from('orcamentos')
          .update({ limite })
          .eq('id', existingOrcamento.id);
      } else {
        await supabase.from('orcamentos').insert({
          user_id: user.id,
          categoria_id: categoriaId,
          limite,
          mes: currentMonth,
          ano: currentYear,
        });
      }

      loadData();
      setToast({ message: 'Orçamento updated!', type: 'success' });
    } catch (error) {
      console.error('Error saving budget:', error);
      setToast({ message: 'Erro ao salvar orçamento', type: 'error' });
    } finally {
      setEditingId(null);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const despesaCategorias = categorias.filter((c) => c.tipo === 'despesa');
  const receitaCategorias = categorias.filter((c) => c.tipo === 'receita');

  const renderCategoryCard = (categoria: Categoria) => {
    const spending = getSpendingByCategory(categoria.id);
    const orcamento = getOrcamento(categoria.id);
    const limite = orcamento?.limite || 0;
    const hasBudget = limite > 0;
    const percentage = hasBudget ? (spending / limite) * 100 : 0;
    const isOverBudget = percentage > 100;
    const isNearBudget = percentage >= 80 && percentage <= 100;

    return (
      <div
        key={categoria.id}
        className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 relative group"
      >
        {/* Botão discreto de lixeira no canto superior do Card */}
        <button
          onClick={() => handleDeletarCategoria(categoria.id, categoria.nome)}
          className="absolute top-3 right-12 p-1.5 rounded-lg text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
          title="Excluir Categoria"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${categoria.cor}20` }}
            >
              <div
                className="w-5 h-5 rounded-full"
                style={{ backgroundColor: categoria.cor }}
              />
            </div>
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                {categoria.nome}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Gasto: {formatCurrency(spending)}
              </p>
            </div>
          </div>

          {editingId === categoria.id ? (
            <div className="flex items-center gap-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                  R$
                </span>
                <input
                  type="number"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-28 pl-9 pr-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="0,00"
                />
              </div>
              <button
                onClick={() => handleSaveBudget(categoria.id)}
                className="p-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors"
              >
                <Save className="w-4 h-4" />
              </button>
              <button
                onClick={() => setEditingId(null)}
                className="p-1.5 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleSetBudget(categoria.id)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Definir Orçamento"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {hasBudget && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">
                Limite: {formatCurrency(limite)}
              </span>
              <span
                className={`font-medium ${
                  isOverBudget
                    ? 'text-red-600 dark:text-red-400'
                    : isNearBudget
                    ? 'text-yellow-600 dark:text-yellow-400'
                    : 'text-green-600 dark:text-green-400'
                }`}
              >
                {percentage.toFixed(0)}%
              </span>
            </div>

            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isOverBudget
                    ? 'bg-red-500'
                    : isNearBudget
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>

            {isOverBudget && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Limite ultrapassado!</span>
              </div>
            )}

            {isNearBudget && !isOverBudget && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Atenção: próximo do limite</span>
              </div>
            )}

            {!isOverBudget && !isNearBudget && spending > 0 && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>Dentro do orçamento</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Categorias
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Gerencie seus orçamentos por categoria e adicione tags customizadas para seus Pix.
        </p>
      </div>

      {/* NOVO: Formulário Inline para Criar Categoria Personalizada */}
      <form onSubmit={handleCriarCategoria} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex items-center gap-2 font-medium text-gray-800 dark:text-white">
          <FolderPlus size={18} className="text-blue-500" />
          <span>Nova Categoria Personalizada</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nome</label>
            <input
              type="text"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Ex: Fornecedores, Pix Lucas..."
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tipo de Fluxo</label>
            <select
              value={novoTipo}
              onChange={(e) => setNovoTipo(e.target.value as 'despesa' | 'receita')}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="despesa">Despesa (Saída / Pix Pago)</option>
              <option value="receita">Receita (Entrada / Pix Recebido)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Selecione uma Cor</label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {coresSugeridas.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNovaCor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${novaCor === c ? 'border-black dark:border-white scale-110' : 'border-transparent hover:scale-105'}`}
                />
              ))}
              <button 
                type="submit" 
                className="ml-auto px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
              >
                <Plus size={16} /> Criar
              </button>
            </div>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-40 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Expense Categories */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TrendingDown className="w-5 h-5 text-red-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Despesas
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {despesaCategorias.map(renderCategoryCard)}
            </div>
          </div>

          {/* Income Categories */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-green-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Receitas
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {receitaCategorias.map((categoria) => {
                const total = transacoes
                  .filter((t) => t.categoria_id === categoria.id)
                  .reduce((sum, t) => sum + t.valor, 0);

                return (
                  <div
                    key={categoria.id}
                    className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 relative group"
                  >
                    {/* Botão discreto de lixeira no card de receita também */}
                    <button
                      onClick={() => handleDeletarCategoria(categoria.id, categoria.nome)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Excluir Categoria"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${categoria.cor}20` }}
                      >
                        <div
                          className="w-5 h-5 rounded-full"
                          style={{ backgroundColor: categoria.cor }}
                        />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {categoria.nome}
                        </p>
                        <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                          {formatCurrency(total)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Toast */}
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