import { Categoria, Transacao } from '../types/database';

interface MockTransactionData {
  transactions: Partial<Transacao>[];
  totalReceitas: number;
  totalDespesas: number;
}

const TRANSACTION_DESCRIPTIONS: Record<string, { fixed: { desc: string; min: number; max: number }[]; variable: { desc: string; min: number; max: number }[] }> = {
  Salário: {
    fixed: [{ desc: 'Salário Mensal', min: 8000, max: 12000 }],
    variable: [],
  },
  Freelance: {
    fixed: [],
    variable: [
      { desc: 'Projeto Web Development', min: 2000, max: 8000 },
      { desc: 'Consultoria Técnica', min: 1500, max: 5000 },
    ],
  },
  Investimentos: {
    fixed: [],
    variable: [
      { desc: 'Dividendos PETR4', min: 200, max: 1500 },
      { desc: 'Rendimento CDB', min: 300, max: 2000 },
    ],
  },
  Moradia: {
    fixed: [
      { desc: 'Aluguel Apartamento', min: 2500, max: 3500 },
      { desc: 'Condomínio', min: 600, max: 1000 },
      { desc: 'IPTU', min: 300, max: 500 },
    ],
    variable: [
      { desc: 'Manutenção Encanador', min: 150, max: 400 },
      { desc: 'Manutenção Eletricista', min: 150, max: 500 },
    ],
  },
  Alimentação: {
    fixed: [],
    variable: [
      { desc: 'Supermercado Extra', min: 400, max: 800 },
      { desc: 'Supermercado Pão de Açúcar', min: 300, max: 600 },
      { desc: 'Carrefour', min: 250, max: 500 },
      { desc: 'Restaurante Outback', min: 150, max: 300 },
      { desc: 'Padaria', min: 30, max: 80 },
      { desc: 'Açougue', min: 100, max: 250 },
    ],
  },
  Transporte: {
    fixed: [
      { desc: 'Estacionamento Mensal', min: 400, max: 700 },
    ],
    variable: [
      { desc: 'Uber', min: 50, max: 150 },
      { desc: 'Combustível Shell', min: 200, max: 400 },
      { desc: 'Combustível Petrobras', min: 200, max: 400 },
      { desc: 'Metrô/Ônibus', min: 50, max: 120 },
      { desc: 'Lava Jato', min: 80, max: 150 },
    ],
  },
  Lazer: {
    fixed: [],
    variable: [
      { desc: 'Cinema Cinemark', min: 60, max: 120 },
      { desc: 'Show/Discoteca', min: 150, max: 400 },
      { desc: 'Parque de Diversões', min: 100, max: 250 },
      { desc: 'Viagem Fim de Semana', min: 500, max: 2000 },
      { desc: 'Bar com Amigos', min: 80, max: 200 },
    ],
  },
  Saúde: {
    fixed: [
      { desc: 'Plano de Saúde Amil', min: 800, max: 1500 },
      { desc: 'Academia Smart Fit', min: 100, max: 200 },
    ],
    variable: [
      { desc: 'Farmácia Drogasil', min: 50, max: 200 },
      { desc: 'Consulta Dermatologista', min: 300, max: 600 },
      { desc: 'Exames Laboratório', min: 200, max: 500 },
    ],
  },
  Educação: {
    fixed: [],
    variable: [
      { desc: 'Curso Online Udemy', min: 50, max: 200 },
      { desc: 'Livros Amazon', min: 80, max: 250 },
      { desc: 'Pós-Graduação', min: 1500, max: 3000 },
      { desc: 'Inglês Wizard', min: 400, max: 800 },
    ],
  },
  Compras: {
    fixed: [],
    variable: [
      { desc: 'Lojas Renner', min: 200, max: 800 },
      { desc: 'Amazon Brasil', min: 100, max: 500 },
      { desc: 'Magazine Luiza', min: 150, max: 600 },
      { desc: 'Casas Bahia', min: 200, max: 700 },
      { desc: 'Zara', min: 200, max: 500 },
    ],
  },
  Delivery: {
    fixed: [],
    variable: [
      { desc: 'iFood - Burger King', min: 40, max: 100 },
      { desc: 'Rappi - McDonalds', min: 35, max: 80 },
      { desc: 'iFood - Pizza Hut', min: 80, max: 180 },
      { desc: 'Aiqfome - Açaí', min: 25, max: 60 },
      { desc: 'iFood - Habibs', min: 40, max: 100 },
      { desc: 'Uber Eats - Subway', min: 30, max: 70 },
    ],
  },
  Serviços: {
    fixed: [
      { desc: 'Internet Claro 240MB', min: 130, max: 170 },
      { desc: 'Netflix Premium', min: 55, max: 60 },
      { desc: 'Spotify Premium', min: 19, max: 22 },
      { desc: 'Amazon Prime', min: 15, max: 20 },
      { desc: 'Disney Plus', min: 43, max: 45 },
    ],
    variable: [
      { desc: 'iCloud Storage', min: 10, max: 30 },
      { desc: 'Dropbox Plus', min: 60, max: 70 },
    ],
  },
};

export function generateMockTransactions(
  extratoId: string,
  categorias: Categoria[]
): MockTransactionData {
  const transactions: Partial<Transacao>[] = [];
  let totalReceitas = 0;
  let totalDespesas = 0;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  // Process each category
  categorias.forEach((categoria) => {
    const config = TRANSACTION_DESCRIPTIONS[categoria.nome];
    if (!config) return;

    // Add fixed transactions
    config.fixed.forEach((item) => {
      const valor = Math.floor(Math.random() * (item.max - item.min + 1)) + item.min;
      const day = Math.floor(Math.random() * 5) + 5; // Between 5th and 10th
      const transactionDate = new Date(year, month, day);

      const transaction: Partial<Transacao> = {
        extrato_id: extratoId,
        categoria_id: categoria.id,
        descricao: item.desc,
        valor,
        data: transactionDate.toISOString().split('T')[0],
        tipo: categoria.tipo,
      };

      transactions.push(transaction);

      if (categoria.tipo === 'receita') {
        totalReceitas += valor;
      } else {
        totalDespesas += valor;
      }
    });

    // Add variable transactions (random selection and quantity)
    config.variable.forEach((item) => {
      if (Math.random() < 0.7) { // 70% chance to include this variable expense
        const valor = Math.floor(Math.random() * (item.max - item.min + 1)) + item.min;
        const day = Math.floor(Math.random() * 28) + 1;
        const transactionDate = new Date(year, month, day);

        const transaction: Partial<Transacao> = {
          extrato_id: extratoId,
          categoria_id: categoria.id,
          descricao: item.desc,
          valor,
          data: transactionDate.toISOString().split('T')[0],
          tipo: categoria.tipo,
        };

        transactions.push(transaction);

        if (categoria.tipo === 'receita') {
          totalReceitas += valor;
        } else {
          totalDespesas += valor;
        }
      }
    });
  });

  // Shuffle transactions by date
  transactions.sort(() => Math.random() - 0.5);

  return {
    transactions,
    totalReceitas,
    totalDespesas,
  };
}

export function generatePeriodReference(): string {
  const now = new Date();
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return `Extrato - ${months[now.getMonth()]} ${now.getFullYear()}`;
}
