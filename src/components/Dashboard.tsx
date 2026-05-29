import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Extrato, Transacao, Categoria } from '../types/database';
import {
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Calendar,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { InsightsCard } from './InsightsCard';

interface DashboardProps {
  selectedExtratos: Extrato[];
  onNavigate: () => void;
}

export function Dashboard({ selectedExtratos, onNavigate }: DashboardProps) {
  const { user } = useAuth();
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user || selectedExtratos.length === 0) {
        setLoading(false);
        setTransacoes([]);
        setCategorias([]);
        return;
      }

      setLoading(true);
      try {
        const extratoIds = selectedExtratos.map((e) => e.id);

        const { data: catData, error: catError } = await supabase
          .from('categorias')
          .select('*');
        if (catError) console.error('Erro categorias:', catError);
        else setCategorias(catData || []);

        const { data: transData, error: transError } = await supabase
          .from('transacoes')
          .select('*')
          .in('extrato_id', extratoIds);

        if (transError) throw transError;
        setTransacoes(transData || []);
      } catch (err) {
        console.error('Erro ao carregar Dashboard:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [selectedExtratos, user]);

  const extratoAtual = selectedExtratos[0];

  const saldoPeriodo =
    transacoes.reduce(
      (acc, t) => acc + (t.tipo === 'receita' ? Number(t.valor) : -Number(t.valor)),
      0,
    ) ?? 0;

  const totalReceitas =
    transacoes
      .filter((t) => t.tipo === 'receita')
      .reduce((acc, t) => acc + Number(t.valor), 0) ?? 0;

  const totalDespesas =
    transacoes
      .filter((t) => t.tipo === 'despesa')
      .reduce((acc, t) => acc + Number(t.valor), 0) ?? 0;

  const maiorDespesaTransacao = transacoes
    .filter((t) => t.tipo === 'despesa')
    .sort((a, b) => Number(b.valor) - Number(a.valor))[0];

  const maiorDespesa = maiorDespesaTransacao ? Number(maiorDespesaTransacao.valor) : 0;
  const maiorDespesaDescricao = maiorDespesaTransacao?.descricao || 'N/A';

  const periodoLabel =
    extratoAtual && extratoAtual.data_inicio && extratoAtual.data_fim
      ? `${format(new Date(extratoAtual.data_inicio), 'dd/MM/yyyy', {
          locale: ptBR,
        })} - ${format(new Date(extratoAtual.data_fim), 'dd/MM/yyyy', {
          locale: ptBR,
        })}`
      : 'Período não definido';

  const tituloDashboard =
    selectedExtratos.length === 1
      ? 'Dashboard'
      : `${selectedExtratos.length} extratos selecionados`;

  const subtituloDashboard =
    selectedExtratos.length === 1
      ? '1 extrato selecionado'
      : `${selectedExtratos.length} extratos selecionados`;

  // ====== Receitas x Despesas por mês ======
  const receitasDespesasMesMap = new Map<
    string,
    { mesLabel: string; receitas: number; despesas: number }
  >();

  transacoes.forEach((t) => {
    if (!t.data) return;
    const d = new Date(t.data);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const mesLabel = format(d, 'MMM/yy', { locale: ptBR });

    const atual =
      receitasDespesasMesMap.get(key) ?? {
        mesLabel,
        receitas: 0,
        despesas: 0,
      };

    if (t.tipo === 'receita') {
      atual.receitas += Number(t.valor);
    } else if (t.tipo === 'despesa') {
      atual.despesas += Number(t.valor);
    }

    receitasDespesasMesMap.set(key, atual);
  });

  const receitasDespesasPorMes = Array.from(receitasDespesasMesMap.values()).sort(
    (a, b) => {
      const [ma, aa] = a.mesLabel.split('/');
      const [mb, ab] = b.mesLabel.split('/');

      const anoA = Number(`20${aa}`);
      const anoB = Number(`20${ab}`);

      const mesA = new Date(`${ma} ${anoA}`).getMonth();
      const mesB = new Date(`${mb} ${anoB}`).getMonth();

      const da = new Date(anoA, mesA);
      const db = new Date(anoB, mesB);
      return da.getTime() - db.getTime();
    },
  );

  // ====== Evolução do saldo ======
  const transacoesOrdenadas = [...transacoes].sort(
    (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
  );

  let saldoAcumulado = 0;
  const evolucaoSaldo = transacoesOrdenadas.map((t) => {
    saldoAcumulado += t.tipo === 'receita' ? Number(t.valor) : -Number(t.valor);
    return {
      data: format(new Date(t.data), 'dd/MM', { locale: ptBR }),
      saldo: saldoAcumulado,
    };
  });

  // ====== Top categorias / últimas ======
  const despesasPorCategoria = categorias
    .map((cat) => {
      const valorTotal = transacoes
        .filter((t) => t.categoria_id === cat.id && t.tipo === 'despesa')
        .reduce((acc, curr) => acc + Number(curr.valor), 0);
      return {
        name: cat.nome,
        value: valorTotal,
        color: cat.cor || '#EF4444',
      };
    })
    .filter((item) => item.value > 0);

  const topCategorias = despesasPorCategoria
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
    .map((cat) => ({
      ...cat,
      porcentagem: totalDespesas > 0 ? (cat.value / totalDespesas) * 100 : 0,
    }));

  const ultimasTransacoes = [...transacoes]
    .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
    .slice(0, 6)
    .map((t) => ({
      descricao: t.descricao || 'Transação',
      categoria: categorias.find((c) => c.id === t.categoria_id)?.nome || 'Outros',
      data: t.data,
      tipo: t.tipo,
      valor: Number(t.valor),
      color:
        categorias.find((c) => c.id === t.categoria_id)?.cor ||
        (t.tipo === 'receita' ? '#10B981' : '#EF4444'),
    }));

  // ============ render ============
  if (loading)
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );

  if (selectedExtratos.length === 0)
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Dashboard</h1>
            <p className="text-sm text-text-secondary">Nenhum extrato selecionado</p>
          </div>

          <button
            onClick={onNavigate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border text-sm font-medium text-text-secondary hover:bg-primary-light hover:text-primary transition-colors"
          >
            <Calendar size={18} />
            <span>Selecionar extratos</span>
          </button>
        </div>
        <div className="bg-surface rounded-xl shadow-card border border-border p-6 text-text-secondary">
          Selecione um extrato na aba "Extratos" para ver os dados do dashboard.
        </div>
      </div>
    );

  const userName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.nome ||
    user?.email?.split('@')[0] ||
    'Usuário';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            {tituloDashboard}
          </h1>
          <p className="text-sm text-text_secondary">{subtituloDashboard}</p>
        </div>

        <button
          onClick={onNavigate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border text-sm font-medium text-text-secondary hover:bg-primary-light hover:text-primary transition-colors"
        >
          <Calendar size={18} />
          <span>{periodoLabel}</span>
        </button>
      </div>

      {/* cards principais */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Saldo do período - ALTERADO AQUI */}
        <div className="lg:col-span-1 bg-surface rounded-xl shadow-card border border-border p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-text-secondary">Saldo do período</p>
            <p
              className={
                'mt-2 text-3xl font-semibold ' +
                (saldoPeriodo >= 0 ? 'text-success' : 'text-danger')
              }
            >
              {saldoPeriodo.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-text-secondary">
            <span>
              {saldoPeriodo >= 0
                ? 'Você fechou o período no positivo'
                : 'Você fechou o período no negativo'}
            </span>
            <CreditCard size={18} className={saldoPeriodo >= 0 ? 'text-success' : 'text-danger'} />
          </div>
        </div>

        {/* Total de Receitas */}
        <div className="bg-surface rounded-xl shadow-card border border-border p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-text-secondary">Total de Receitas</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">
              {totalReceitas.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
          </div>
          <div className="mt-3 inline-flex items-center gap-1 text-xs text-success">
            <ArrowUpRight size={16} />
            <span>Entradas no período</span>
          </div>
        </div>

        {/* Total de Despesas */}
        <div className="bg-surface rounded-xl shadow-card border border-border p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-text_secondary">Total de Despesas</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">
              {totalDespesas.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
          </div>
          <div className="mt-3 inline-flex items-center gap-1 text-xs text-danger">
            <ArrowDownRight size={16} />
            <span>Saídas no período</span>
          </div>
        </div>

        {/* Maior despesa */}
        <div className="bg-surface rounded-xl shadow-card border border-border p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-text-secondary">Maior despesa</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">
              {maiorDespesa.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
            <p className="mt-1 text-xs text-text-secondary truncate">
              {maiorDespesaDescricao}
            </p>
          </div>
          <div className="mt-3 inline-flex items-center gap-1 text-xs text-warning">
            <AlertTriangle size={16} />
            <span>Fique de olho nesses gastos</span>
          </div>
        </div>
      </div>

      {/* Insights + Receitas x Despesas */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <InsightsCard
          transacoes={transacoes}
          categorias={categorias}
          extratoAtual={extratoAtual}
          userName={userName}
        />

        <div className="bg-surface rounded-xl shadow-card border border-border p-4">
          <p className="text-sm font-medium text-text-primary mb-3">
            Receitas x Despesas por mês
          </p>
          <div className="w-full h-72">
            {receitasDespesasPorMes.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-text-secondary text-sm">
                Sem dados mensais suficientes.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={receitasDespesasPorMes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="mesLabel" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip
                    formatter={(value: any) =>
                      (value as number).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })
                    }
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderColor: '#374151',
                      color: '#F9FAFB',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="receitas" name="Receitas" fill="#10B981" />
                  <Bar dataKey="despesas" name="Despesas" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Evolução do saldo */}
      <div className="bg-surface rounded-xl shadow-card border border-border p-4">
        <p className="text-sm font-medium text-text-primary mb-3">
          Evolução do saldo
        </p>
        <div className="w-full h-72">
          {evolucaoSaldo.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-text-secondary text-sm">
              Sem movimentações para calcular saldo.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolucaoSaldo}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="data" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  formatter={(value: any) =>
                    (value as number).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })
                  }
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#374151',
                    color: '#F9FAFB',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="saldo"
                  name="Saldo acumulado"
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Top categorias + últimas movimentações */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-surface rounded-xl shadow-card border border-border p-4">
          <p className="text-sm font-medium text-text-primary mb-3">
            Maiores categorias de despesa
          </p>
          <div className="space-y-2">
            {topCategorias.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Nenhuma despesa encontrada.
              </p>
            ) : (
              topCategorias.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center justify-between py-2 border-b border-border last:border-b-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm text-text-primary">{cat.name}</span>
                      <span className="text-xs text-text-secondary">
                        {cat.porcentagem.toFixed(1)}% das despesas
                      </span>
                    </div>
                  </div>
                  <span className="text-sm text-text-secondary">
                    {cat.value.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-surface rounded-xl shadow-card border border-border p-4">
          <p className="text-sm font-medium text-text-primary mb-3">
            Últimas movimentações
          </p>
          <div className="space-y-2">
            {ultimasTransacoes.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Nenhuma movimentação encontrada.
              </p>
            ) : (
              ultimasTransacoes.map((t, i) => (
                <div
                  key={`${t.descricao}-${i}`}
                  className="flex items-center justify-between py-2 border-b border-border last:border-b-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: t.color }}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm text-text-primary">
                        {t.descricao}
                      </span>
                      <span className="text-xs text-text-secondary">
                        {format(new Date(t.data), 'dd/MM/yyyy', {
                          locale: ptBR,
                        })}{' '}
                        · {t.categoria}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      t.tipo === 'receita' ? 'text-success' : 'text-danger'
                    }`}
                  >
                    {t.valor.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}