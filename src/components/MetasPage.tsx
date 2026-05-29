import { useState, useEffect } from 'react';
import { Target, Plus, Edit2, Trash2, Check, Calendar, DollarSign } from 'lucide-react';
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
    <div className="space-y-6 max-w-5xl mx-auto"> {/* Adicionado mx-auto e aumentado max-w */}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            Metas Financeiras
          </h1>
          <p className="text-sm text-text-secondary">
            Defina e acompanhe seus objetivos
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium transition-colors"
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
              className="h-48 bg-surface rounded-xl animate-pulse border border-border" // Ajustado para bg-surface e border
            />
          ))}
        </div>
      ) : (
        <>
          {/* Active Goals */}
          {activeMetas.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-text-primary mb-4">
                Em Andamento ({activeMetas.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeMetas.map((meta) => {
                  const percentage = (meta.valor_atual / meta.valor_meta) * 100;
                  const daysRemaining = getDaysRemaining(meta.data_limite);

                  return (
                    <div
                      key={meta.id}
                      className="bg-surface rounded-xl border border-border p-6" // Ajustado para bg-surface e border
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"> {/* Ajustado para bg-primary/10 */}
                            <Target className="w-6 h-6 text-primary" /> {/* Ajustado para text-primary */}
                          </div>
                          <div>
                            <h3 className="font-semibold text-text-primary"> {/* Ajustado para text-text-primary */}
                              {meta.titulo}
                            </h3>
                            {meta.descricao && (
                              <p className="text-sm text-text-secondary"> {/* Ajustado para text-text-secondary */}
                                {meta.descricao}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenModal(meta)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-primary hover:bg-layout transition-colors" // Ajustado cores e bg
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteMeta(meta.id)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors" // Ajustado cores e bg
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-text-secondary" /> {/* Ajustado para text-text-secondary */}
                            <span className="text-text-secondary"> {/* Ajustado para text-text-secondary */}
                              {formatCurrency(meta.valor_atual)} /{' '}
                              {formatCurrency(meta.valor_meta)}
                            </span>
                          </div>
                          <span className="text-lg font-bold text-primary"> {/* Ajustado para text-primary */}
                            {percentage.toFixed(0)}%
                          </span>
                        </div>

                        <div className="h-3 bg-layout rounded-full overflow-hidden"> {/* Ajustado para bg-layout */}
                          <div
                            className="h-full bg-gradient-to-r from-primary to-primary-dark transition-all duration-500" // Ajustado para primary
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>

                        {/* Deadline */}
                        {daysRemaining !== null && (
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="w-4 h-4 text-text-secondary" /> {/* Ajustado para text-text-secondary */}
                            <span
                              className={
                                daysRemaining < 0
                                  ? 'text-danger' // Atrasado
                                  : daysRemaining < 30
                                  ? 'text-warning' // Perto do fim
                                  : 'text-text-secondary' // Normal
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
                            className="flex-1 py-2 px-3 rounded-lg bg-layout hover:bg-layout/70 text-text-primary text-sm font-medium transition-colors" // Ajustado para bg-layout e text-text-primary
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
                            className="flex-1 py-2 px-3 rounded-lg bg-layout hover:bg-layout/70 text-text-primary text-sm font-medium transition-colors" // Ajustado para bg-layout e text-text-primary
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
                            className="flex-1 py-2 px-3 rounded-lg bg-layout hover:bg-layout/70 text-text-primary text-sm font-medium transition-colors" // Ajustado para bg-layout e text-text-primary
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
            <div className="mt-8"> {/* Adicionado mt-8 para espaçamento */}
              <h2 className="text-lg font-semibold text-text-primary mb-4"> {/* Ajustado para text-text-primary */}
                Concluídas ({completedMetas.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {completedMetas.map((meta) => (
                  <div
                    key={meta.id}
                    className="bg-success/10 rounded-xl border border-success/40 p-6" // Ajustado para bg-success/10 e border-success/40
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center"> {/* Ajustado para bg-success/10 */}
                        <Check className="w-6 h-6 text-success" /> {/* Ajustado para text-success */}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-text-primary"> {/* Ajustado para text-text-primary */}
                          {meta.titulo}
                        </h3>
                        <p className="text-sm text-success font-medium"> {/* Ajustado para text-success */}
                          {formatCurrency(meta.valor_meta)} alcançado!
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteMeta(meta.id)}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors" // Ajustado cores e bg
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
            <div className="bg-surface rounded-xl p-12 border border-border text-center"> {/* Ajustado para bg-surface e border */}
              <div className="w-20 h-20 rounded-full bg-layout flex items-center justify-center mx-auto mb-4"> {/* Ajustado para bg-layout */}
                <Target className="w-10 h-10 text-text-secondary" /> {/* Ajustado para text-text-secondary */}
              </div>
              <h3 className="text-lg font-medium text-text-primary mb-2"> {/* Ajustado para text-text-primary */}
                Nenhuma meta definida
              </h3>
              <p className="text-text-secondary mb-6"> {/* Ajustado para text-text-secondary */}
                Comece criando sua primeira meta financeira
              </p>
              <button
                onClick={() => handleOpenModal()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium transition-colors" // Ajustado para primary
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
          <div className="relative bg-surface rounded-2xl shadow-xl max-w-md w-full p-6"> {/* Ajustado para bg-surface */}
            <h2 className="text-xl font-semibold text-text-primary mb-6"> {/* Ajustado para text-text-primary */}
              {editingMeta ? 'Editar Meta' : 'Nova Meta'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1"> {/* Ajustado para text-text-secondary */}
                  Título
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-border bg-layout text-text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-none" // Ajustado para bg-layout e text-text-primary
                  placeholder="Ex: Viagem de férias"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1"> {/* Ajustado para text-text-secondary */}
                  Descrição (opcional)
                </label>
                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-lg border border-border bg-layout text-text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none" // Ajustado para bg-layout e text-text-primary
                  placeholder="Detalhes da meta"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1"> {/* Ajustado para text-text-secondary */}
                    Valor da Meta
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary text-sm"> {/* Ajustado para text-text-secondary */}
                      R$
                    </span>
                    <input
                      type="number"
                      value={valorMeta}
                      onChange={(e) => setValorMeta(e.target.value)}
                      required
                      min="0"
                      step="0.01"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-border bg-layout text-text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-none" // Ajustado para bg-layout e text-text-primary
                      placeholder="0,00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1"> {/* Ajustado para text-text-secondary */}
                    Valor Atual
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary text-sm"> {/* Ajustado para text-text-secondary */}
                      R$
                    </span>
                    <input
                      type="number"
                      value={valorAtual}
                      onChange={(e) => setValorAtual(e.target.value)}
                      min="0"
                      step="0.01"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-border bg-layout text-text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-none" // Ajustado para bg-layout e text-text-primary
                      placeholder="0,00"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1"> {/* Ajustado para text-text-secondary */}
                  Data Limite (opcional)
                </label>
                <input
                  type="date"
                  value={dataLimite}
                  onChange={(e) => setDataLimite(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-border bg-layout text-text-primary focus:ring-2 focus:ring-primary focus:border-transparent outline-none" // Ajustado para bg-layout e text-text-primary
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 py-2.5 rounded-lg bg-layout hover:bg-layout/70 text-text-primary font-medium transition-colors" // Ajustado para bg-layout e text-text-primary
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium transition-colors" // Ajustado para primary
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