import { useState, useEffect } from 'react';
import { Target, Plus, CreditCard as Edit2, Trash2, Check, Calendar, DollarSign } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Meta } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { Toast } from './Toast';

export function MetasPage() {
  const [metas, setMetas] = useState<Meta[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMeta, setEditingMeta] = useState<Meta | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { user } = useAuth();

  // Form state
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [valorMeta, setValorMeta] = useState('');
  const [valorAtual, setValorAtual] = useState('');
  const [dataLimite, setDataLimite] = useState('');

  useEffect(() => {
    loadMetas();
  }, [user]);

  const loadMetas = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('metas')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMetas(data || []);
    } catch (error) {
      console.error('Error loading metas:', error);
      setToast({ message: 'Erro ao carregar metas', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitulo('');
    setDescricao('');
    setValorMeta('');
    setValorAtual('');
    setDataLimite('');
    setEditingMeta(null);
  };

  const handleOpenModal = (meta?: Meta) => {
    if (meta) {
      setEditingMeta(meta);
      setTitulo(meta.titulo);
      setDescricao(meta.descricao || '');
      setValorMeta(meta.valor_meta.toString());
      setValorAtual(meta.valor_atual.toString());
      setDataLimite(meta.data_limite || '');
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const valorMetaNum = parseFloat(valorMeta);
    const valorAtualNum = parseFloat(valorAtual) || 0;

    if (isNaN(valorMetaNum) || valorMetaNum <= 0) {
      setToast({ message: 'Valor da meta inválido', type: 'error' });
      return;
    }

    try {
      if (editingMeta) {
        // Update existing meta
        const status =
          valorAtualNum >= valorMetaNum
            ? 'concluida'
            : editingMeta.status === 'cancelada'
            ? editingMeta.status
            : 'em_andamento';

        const { error } = await supabase
          .from('metas')
          .update({
            titulo,
            descricao,
            valor_meta: valorMetaNum,
            valor_atual: valorAtualNum,
            data_limite: dataLimite || null,
            status,
          })
          .eq('id', editingMeta.id);

        if (error) throw error;
        setToast({ message: 'Meta atualizada!', type: 'success' });
      } else {
        // Create new meta
        const { error } = await supabase.from('metas').insert({
          user_id: user.id,
          titulo,
          descricao,
          valor_meta: valorMetaNum,
          valor_atual: valorAtualNum,
          data_limite: dataLimite || null,
        });

        if (error) throw error;
        setToast({ message: 'Meta criada!', type: 'success' });
      }

      loadMetas();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving meta:', error);
      setToast({ message: 'Erro ao salvar meta', type: 'error' });
    }
  };

  const handleDeleteMeta = async (id: string) => {
    try {
      const { error } = await supabase.from('metas').delete().eq('id', id);
      if (error) throw error;

      setMetas(metas.filter((m) => m.id !== id));
      setToast({ message: 'Meta excluída', type: 'success' });
    } catch (error) {
      console.error('Error deleting meta:', error);
      setToast({ message: 'Erro ao excluir meta', type: 'error' });
    }
  };

  const handleUpdateProgress = async (meta: Meta, newValor: number) => {
    try {
      const status =
        newValor >= meta.valor_meta ? 'concluida' : 'em_andamento';

      await supabase
        .from('metas')
        .update({ valor_atual: newValor, status })
        .eq('id', meta.id);

      loadMetas();
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const getDaysRemaining = (dataLimite: string | null): number | null => {
    if (!dataLimite) return null;
    const end = new Date(dataLimite);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const activeMetas = metas.filter((m) => m.status === 'em_andamento');
  const completedMetas = metas.filter((m) => m.status === 'concluida');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Metas Financeiras
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Defina e acompanhe seus objetivos
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          Nova Meta
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Active Goals */}
          {activeMetas.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Em Andamento ({activeMetas.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeMetas.map((meta) => {
                  const percentage = (meta.valor_atual / meta.valor_meta) * 100;
                  const daysRemaining = getDaysRemaining(meta.data_limite);

                  return (
                    <div
                      key={meta.id}
                      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {meta.titulo}
                            </h3>
                            {meta.descricao && (
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {meta.descricao}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenModal(meta)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteMeta(meta.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-gray-500" />
                            <span className="text-gray-600 dark:text-gray-400">
                              {formatCurrency(meta.valor_atual)} /{' '}
                              {formatCurrency(meta.valor_meta)}
                            </span>
                          </div>
                          <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                            {percentage.toFixed(0)}%
                          </span>
                        </div>

                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500"
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>

                        {/* Deadline */}
                        {daysRemaining !== null && (
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span
                              className={
                                daysRemaining < 0
                                  ? 'text-red-500'
                                  : daysRemaining < 30
                                  ? 'text-yellow-500'
                                  : 'text-gray-500 dark:text-gray-400'
                              }
                            >
                              {daysRemaining < 0
                                ? `${Math.abs(daysRemaining)} dias atrasado`
                                : daysRemaining === 0
                                ? 'Vence hoje'
                                : `${daysRemaining} dias restantes`}
                            </span>
                          </div>
                        )}

                        {/* Quick Actions */}
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            onClick={() =>
                              handleUpdateProgress(
                                meta,
                                meta.valor_atual + meta.valor_meta * 0.1
                              )
                            }
                            className="flex-1 py-2 px-3 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium transition-colors"
                          >
                            +10%
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateProgress(
                                meta,
                                meta.valor_atual + meta.valor_meta * 0.25
                              )
                            }
                            className="flex-1 py-2 px-3 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium transition-colors"
                          >
                            +25%
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateProgress(
                                meta,
                                meta.valor_atual + 100
                              )
                            }
                            className="flex-1 py-2 px-3 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium transition-colors"
                          >
                            +R$100
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Completed Goals */}
          {completedMetas.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Concluídas ({completedMetas.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {completedMetas.map((meta) => (
                  <div
                    key={meta.id}
                    className="bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800 p-6"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {meta.titulo}
                        </h3>
                        <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                          {formatCurrency(meta.valor_meta)} alcançado!
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteMeta(meta.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {metas.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl p-12 border border-gray-200 dark:border-gray-700 text-center">
              <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                <Target className="w-10 h-10 text-gray-400 dark:text-gray-500" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Nenhuma meta definida
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Comece criando sua primeira meta financeira
              </p>
              <button
                onClick={() => handleOpenModal()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors"
              >
                <Plus className="w-5 h-5" />
                Criar Meta
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={handleCloseModal}
          />
          <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {editingMeta ? 'Editar Meta' : 'Nova Meta'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Ex: Viagem de férias"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Descrição (opcional)
                </label>
                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Detalhes da meta"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Valor da Meta
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      value={valorMeta}
                      onChange={(e) => setValorMeta(e.target.value)}
                      required
                      min="0"
                      step="0.01"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="0,00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Valor Atual
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      value={valorAtual}
                      onChange={(e) => setValorAtual(e.target.value)}
                      min="0"
                      step="0.01"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="0,00"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Data Limite (opcional)
                </label>
                <input
                  type="date"
                  value={dataLimite}
                  onChange={(e) => setDataLimite(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 py-2.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors"
                >
                  {editingMeta ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
