// src/components/InsightsCard.tsx
import { Extrato, Transacao, Categoria } from '../types/database';
import {
  format,
  subMonths,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface InsightsCardProps {
  transacoes: Transacao[];
  categorias: Categoria[];
  extratoAtual: Extrato | undefined;
  userName: string;
}

export function InsightsCard({
  transacoes,
  categorias,
  extratoAtual,
  userName,
}: InsightsCardProps) {
  // ----- período atual -----
  const despesasPeriodoAtual = transacoes
    .filter((t) => t.tipo === 'despesa')
    .reduce((acc, t) => acc + Number(t.valor), 0);

  let despesasPeriodoAnterior = 0;
  let variacaoPercentualTotal = 0;
  let insightMessage = '';
  let destaqueCategoriaNome = '';
  let destaqueCategoriaVariacao = 0;
  let destaqueCategoriaValorAtual = 0;

  if (extratoAtual?.data_inicio && extratoAtual?.data_fim) {
    const dataInicioAtual = new Date(extratoAtual.data_inicio);
    const dataFimAtual = new Date(extratoAtual.data_fim);

    // período anterior aproximado = mês anterior
    const dataInicioAnterior = startOfMonth(subMonths(dataInicioAtual, 1));
    const dataFimAnterior = endOfMonth(subMonths(dataFimAtual, 1));

    const transacoesPeriodoAnterior = transacoes.filter((t) =>
      isWithinInterval(new Date(t.data), {
        start: dataInicioAnterior,
        end: dataFimAnterior,
      }),
    );

    despesasPeriodoAnterior = transacoesPeriodoAnterior
      .filter((t) => t.tipo === 'despesa')
      .reduce((acc, t) => acc + Number(t.valor), 0);

    if (despesasPeriodoAnterior > 0) {
      variacaoPercentualTotal =
        ((despesasPeriodoAtual - despesasPeriodoAnterior) /
          despesasPeriodoAnterior) *
        100;
    } else if (despesasPeriodoAtual > 0) {
      variacaoPercentualTotal = 100;
    } else {
      variacaoPercentualTotal = 0;
    }

    // ----- categoria que mais cresceu -----
    const despesasPorCategoriaAtual = new Map<string, number>();
    const despesasPorCategoriaAnterior = new Map<string, number>();

    transacoes
      .filter((t) => t.tipo === 'despesa' && t.categoria_id)
      .forEach((t) => {
        const catId = t.categoria_id!;
        const valor = Number(t.valor);
        const data = new Date(t.data);

        if (isWithinInterval(data, { start: dataInicioAtual, end: dataFimAtual })) {
          despesasPorCategoriaAtual.set(
            catId,
            (despesasPorCategoriaAtual.get(catId) || 0) + valor,
          );
        } else if (
          isWithinInterval(data, { start: dataInicioAnterior, end: dataFimAnterior })
        ) {
          despesasPorCategoriaAnterior.set(
            catId,
            (despesasPorCategoriaAnterior.get(catId) || 0) + valor,
          );
        }
      });

    let maiorVariacao = 0;
    let categoriaComMaiorVariacaoId: string | null = null;

    despesasPorCategoriaAtual.forEach((valorAtual, catId) => {
      const valorAnterior = despesasPorCategoriaAnterior.get(catId) || 0;
      let variacao = 0;

      if (valorAnterior > 0) {
        variacao = ((valorAtual - valorAnterior) / valorAnterior) * 100;
      } else if (valorAtual > 0) {
        variacao = 100;
      }

      if (variacao > maiorVariacao) {
        maiorVariacao = variacao;
        categoriaComMaiorVariacaoId = catId;
      }
    });

    if (categoriaComMaiorVariacaoId && maiorVariacao > 0) {
      const categoriaDestaque = categorias.find(
        (c) => c.id === categoriaComMaiorVariacaoId,
      );

      if (categoriaDestaque) {
        destaqueCategoriaNome = categoriaDestaque.nome;
        destaqueCategoriaVariacao = maiorVariacao;
        destaqueCategoriaValorAtual =
          despesasPorCategoriaAtual.get(categoriaComMaiorVariacaoId) || 0;

        if (maiorVariacao >= 100) {
          insightMessage = `Oi ${userName}, seus gastos com ${destaqueCategoriaNome} explodiram este mês! Aumentaram ${maiorVariacao.toFixed(
            0,
          )}%. Vamos ficar de olho nisso?`;
        } else if (maiorVariacao > 20) {
          insightMessage = `Oi ${userName}, seus gastos com ${destaqueCategoriaNome} subiram ${maiorVariacao.toFixed(
            0,
          )}% este mês. Que tal revisar?`;
        } else {
          insightMessage = `Oi ${userName}, seus gastos com ${destaqueCategoriaNome} cresceram. Vale acompanhar de perto.`;
        }
      }
    } else if (
      despesasPeriodoAtual > despesasPeriodoAnterior &&
      variacaoPercentualTotal > 10
    ) {
      insightMessage = `Oi ${userName}, suas despesas totais aumentaram ${variacaoPercentualTotal.toFixed(
        0,
      )}% em relação ao mês anterior. Vamos dar uma olhada?`;
    } else if (
      despesasPeriodoAtual < despesasPeriodoAnterior &&
      variacaoPercentualTotal < -10
    ) {
      insightMessage = `Parabéns, ${userName}! Suas despesas caíram ${Math.abs(
        variacaoPercentualTotal,
      ).toFixed(0)}% em relação ao mês anterior.`;
    } else {
      insightMessage = `Tudo pronto para entender suas finanças? Seus gastos estão sob controle neste período.`;
    }
  } else {
    insightMessage = `Tudo pronto para entender suas finanças?`;
  }

  const variacaoIcon =
    variacaoPercentualTotal > 0 ? (
      <ArrowUpRight size={18} />
    ) : (
      <ArrowDownRight size={18} />
    );
  const variacaoColor =
    variacaoPercentualTotal > 0 ? 'text-danger' : 'text-success';

  return (
    <div className="bg-surface rounded-xl shadow-card border border-border px-6 py-7 min-h-[280px] flex flex-col justify-center">
      {/* bloco de cima: título + mensagem */}
      <div className="space-y-9 mb-9">
        <h2 className="text-[26px] leading-tight font-semibold text-primary">
          Tudo pronto para entender suas finanças?
        </h2>
        <p className="text-[15px] leading-relaxed text-text-secondary">
          {insightMessage}
        </p>
      </div>

      {/* 3 blocos embaixo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* gasto total */}
        <div className="bg-layout rounded-xl border border-border px-4 py-4 flex flex-col justify-between">
          <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-[0.12em]">
            GASTO NO PERÍODO
          </p>
          <p className="mt-2 text-[20px] font-semibold text-text-primary">
            {despesasPeriodoAtual.toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            })}
          </p>
          {extratoAtual?.data_inicio && extratoAtual?.data_fim && (
            <p className="mt-1 text-[11px] text-text-secondary">
              {format(new Date(extratoAtual.data_inicio), "dd 'de' MMM", {
                locale: ptBR,
              })}{' '}
              -{' '}
              {format(new Date(extratoAtual.data_fim), "dd 'de' MMM", {
                locale: ptBR,
              })}
            </p>
          )}
        </div>

        {/* variação */}
        <div className="bg-layout rounded-xl border border-border px-4 py-4 flex flex-col justify-between">
          <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-[0.12em]">
            VS. PERÍODO ANTERIOR
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-[22px] font-semibold ${variacaoColor}`}>
              {variacaoPercentualTotal.toFixed(0)}%
            </span>
            <span className={variacaoColor}>{variacaoIcon}</span>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">
            Comparando com o mesmo intervalo anterior
          </p>
        </div>

        {/* destaque */}
        <div className="bg-layout rounded-xl border border-border px-4 py-4 flex flex-col justify-between">
          <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-[0.12em]">
            DESTAQUE DO MÊS
          </p>
          {destaqueCategoriaNome ? (
            <>
              <p className="mt-2 text-[15px] font-semibold text-text-primary truncate">
                {destaqueCategoriaNome}
              </p>
              <p className="mt-1 text-[11px] text-text-secondary">
                {destaqueCategoriaVariacao.toFixed(0)}% de aumento (
                {destaqueCategoriaValorAtual.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
                )
              </p>
            </>
          ) : (
            <p className="mt-2 text-[13px] text-text-secondary">
              Nenhuma categoria com aumento relevante.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}