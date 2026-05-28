export interface Categoria {
  id: string;
  nome: string;
  cor: string;
  icone: string;
  tipo: 'receita' | 'despesa';
  ordem: number;
}

export interface Extrato {
  id: string;
  user_id: string;
  nome_arquivo: string;
  periodo_referencia: string;
  data_inicio: string | null;
  data_fim: string | null;
  total_receitas: number;
  total_despesas: number;
  status: 'processando' | 'concluido';
  created_at: string;
  selected?: boolean;
}

export interface Transacao {
  id: string;
  extrato_id: string;
  categoria_id: string | null;
  descricao: string;
  valor: number;
  data: string;
  tipo: 'receita' | 'despesa';
  categoria?: Categoria;
}

export interface Meta {
  id: string;
  user_id: string;
  titulo: string;
  descricao: string | null;
  valor_meta: number;
  valor_atual: number;
  data_limite: string | null;
  status: 'em_andamento' | 'concluida' | 'cancelada';
  created_at: string;
}

export interface Orcamento {
  id: string;
  user_id: string;
  categoria_id: string;
  limite: number;
  mes: number;
  ano: number;
  categoria?: Categoria;
}

export interface ResumoFinanceiro {
  saldoTotal: number;
  totalReceitas: number;
  totalDespesas: number;
  receitasPorCategoria: { categoria: string; valor: number; cor: string }[];
  despesasPorCategoria: { categoria: string; valor: number; cor: string }[];
  evolucaoMensal: { mes: string; receitas: number; despesas: number }[];
}
