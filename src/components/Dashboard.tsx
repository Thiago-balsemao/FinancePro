import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Extrato, Transacao, Categoria } from '../types/database';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Loader2 } from 'lucide-react';

interface DashboardProps {
  selectedExtratos: Extrato[];
}

export function Dashboard({ selectedExtratos }: DashboardProps) {
  const { user } = useAuth();
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user || selectedExtratos.length === 0) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const extratoIds = selectedExtratos.map(e => e.id);

        // Busca Categorias
        const { data: catData, error: catError } = await supabase.from('categorias').select('*');
        if (catError) console.error("Erro categorias:", catError);
        else setCategorias(catData || []);

        // Busca Transações
        const { data: transData, error: transError } = await supabase
          .from('transacoes')
          .select('*')
          .in('extrato_id', extratoIds);
        
        if (transError) throw transError;
        setTransacoes(transData || []);

      } catch (err) {
        console.error("Erro ao carregar Dashboard:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [selectedExtratos, user]);

  // Prepara dados para o gráfico
  const dadosGrafico = categorias.map(cat => {
    const valorTotal = transacoes
      .filter(t => t.categoria_id === cat.id && t.tipo === 'despesa')
      .reduce((acc, curr) => acc + Number(curr.valor), 0);
    return { name: cat.nome, value: valorTotal, color: cat.cor };
  }).filter(item => item.value > 0);

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="w-10 h-10 animate-spin text-blue-500" /></div>;
  if (selectedExtratos.length === 0) return <div className="p-10 text-center text-gray-500">Selecione um extrato na aba "Extratos" para ver os gráficos.</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Resumo Financeiro</h2>
      
      {/* Container com altura definida para resolver o erro de width/height */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-[400px]">
        {dadosGrafico.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={dadosGrafico} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                {dadosGrafico.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-center mt-20 text-gray-400">Nenhuma despesa categorizada para este período.</p>
        )}
      </div>
    </div>
  );
}