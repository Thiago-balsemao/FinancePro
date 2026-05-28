import { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  Bot,
  User,
} from 'lucide-react';
import { Extrato } from '../types/database';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIChatbotProps {
  selectedExtratos: Extrato[];
  userName?: string;
}

const quickActions = [
  'Como posso economizar este mês?',
  'Qual foi meu maior gasto?',
  'Resumo do meu último extrato',
];

export function AIChatbot({ selectedExtratos, userName = 'Usuário' }: AIChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Olá, ${userName}! Sou seu assistente do Finanças Pro. Como posso te ajudar a controlar seus gastos hoje?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const generateAIResponse = (userMessage: string): string => {
    const hasData = selectedExtratos.length > 0;
    const lowerMessage = userMessage.toLowerCase();

    if (!hasData) {
      if (lowerMessage.includes('economizar') || lowerMessage.includes('economia')) {
        return 'Ainda não vejo dados financeiros. Que tal carregar um extrato na aba "Extratos" para eu analisar para você? Assim posso identificar oportunidades de economia personalizadas!';
      }
      if (lowerMessage.includes('gasto') || lowerMessage.includes('maior')) {
        return 'Não tenho dados para analisar ainda. Por favor, carregue um extrato bancário na aba "Extratos" e selecione-o para que eu possa identificar seus maiores gastos.';
      }
      if (lowerMessage.includes('resumo') || lowerMessage.includes('extrato')) {
        return 'Você ainda não carregou nenhum extrato. Vá até a aba "Extratos", faça upload do seu arquivo bancário e eu vou gerar um resumo completo das suas finanças!';
      }
      return 'Ainda não vejo dados financeiros carregados. Que tal ir na aba "Extratos" e carregar seu primeiro extrato? Assim posso te dar dicas personalizadas sobre seus gastos!';
    }

    // Has data - provide intelligent responses
    const totalReceitas = selectedExtratos.reduce((sum, e) => sum + e.total_receitas, 0);
    const totalDespesas = selectedExtratos.reduce((sum, e) => sum + e.total_despesas, 0);
    const saldo = totalReceitas - totalDespesas;
    const percentualGasto = totalReceitas > 0 ? ((totalDespesas / totalReceitas) * 100).toFixed(1) : 0;

    if (lowerMessage.includes('economizar') || lowerMessage.includes('economia')) {
      const economiaPotencial = totalDespesas * 0.15;
      return `Excelente pergunta! Analisando seus ${selectedExtratos.length} extrato(s) selecionado(s):

**Situação Atual:**
- Receitas: R$ ${totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
- Despesas: R$ ${totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
- Saldo: R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**Dicas para Economizar:**

1. **Regra 50/30/20:** Tente direcionar:
   • 50% para necessidades (moradia, alimentação, transporte)
   • 30% para desejos (lazer, delivery, compras)
   • 20% para investimentos e poupança

2. **Corte gastos desnecessários:**
   Potencial de economia: R$ ${economiaPotencial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês reduzindo 15% dos gastos variáveis

3. **Revise assinaturas:** Você pode estar pagando por serviços que não usa completamente

Posso ajudar com mais alguma análise específica?`;
    }

    if (lowerMessage.includes('maior gasto') || lowerMessage.includes('maior despesa')) {
      const maiorExtrato = selectedExtratos.reduce((max, e) =>
        e.total_despesas > max.total_despesas ? e : max
      );
      return `Analisando seus gastos, identifiquei:

**Maior Despesa por Período:**
- Extrato: ${maiorExtrato.nome_arquivo}
- Período: ${maiorExtrato.periodo_referencia}
- Valor: R$ ${maiorExtrato.total_despesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**Análise das Categorias:**
Geralmente, as maiores despesas tendem a ser:
1. Moradia (aluguel/condomínio)
2. Alimentação e Delivery
3. Transporte

**Recomendação:**
Monitore de perto a categoria que mais impacta seu orçamento. Considere definir limites mensais na aba "Categorias" para ter alertas quando estourar 80% do orçamento!

Quer que eu analise mais alguma categoria específica?`;
    }

    if (lowerMessage.includes('resumo') || lowerMessage.includes('extrato')) {
      return `📊 **Resumo Financeiro**

Baseado em ${selectedExtratos.length} extrato(s) selecionado(s):

**💰 Receitas Totais:** R$ ${totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**💸 Despesas Totais:** R$ ${totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**📈 Saldo:** R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**📊 % de Gastos:** ${percentualGasto}% da sua renda

${parseFloat(percentualGasto as string) > 80
  ? '⚠️ **Alerta:** Você está gastando mais de 80% da sua renda! Recomendo revisar urgentemente seus gastos fixos.'
  : parseFloat(percentualGasto as string) > 60
  ? '💡 **Dica:** Seus gastos estão em um nível moderado. Considere aumentar sua reserva de emergência.'
  : '✅ **Parabéns:** Você está mantendo um bom controle dos gastos! Continue assim!'}

Precisa de mais detalhes sobre alguma categoria específica?`;
    }

    if (lowerMessage.includes('invest') || lowerMessage.includes('poupança') || lowerMessage.includes('reserva')) {
      const sobraMensal = saldo;
      const recomendacaoInvestimento = Math.max(sobraMensal * 0.2, saldo >= 0 ? saldo * 0.5 : 0);

      return `📈 **Orientações sobre Investimentos**

**Sua Situação:**
- Saldo disponível: R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
- Recomendação de investimento mensal: R$ ${recomendacaoInvestimento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

**Passo a Passo:**

1. **Reserva de Emergência (Prioridade #1)**
   - Meta: 6 a 12 meses de despesas fixas
   - Onde: Tesouro Selic ou CDB liquidez diária
   - Total necessário: R$ ${(totalDespesas * 6).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

2. **Investimentos Regulares**
   - Comece com R$ ${(recomendacaoInvestimento / 12).toFixed(0)}/mês
   - Tesouro Direto, CDBs ou Fundos

3. **Aposentadoria**
   - PGBL ou VGBL para dedução no IR
   - Considere aportes mensais

Quer que eu calcule uma estratégia personalizada?`;
    }

    // Default contextual response
    return `Entendi sua pergunta sobre "${userMessage.slice(0, 30)}...".

Com base nos ${selectedExtratos.length} extrato(s) que você selecionou:

• **Receitas:** R$ ${totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
• **Despesas:** R$ ${totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
• **Saldo:** R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

Posso te ajudar com:
- Dicas de economia
- Análise dos maiores gastos
- Resumo completo dos extratos
- Orientações sobre investimentos

O que gostaria de saber mais?`;
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate AI thinking
    await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 1500));

    const aiResponse: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: generateAIResponse(userMessage.content),
      timestamp: new Date(),
    };

    setIsTyping(false);
    setMessages((prev) => [...prev, aiResponse]);
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg shadow-blue-500/30 flex items-center justify-center transition-all hover:scale-110 z-50"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 max-w-[calc(100vw-2rem)] h-[32rem] max-h-[calc(100vh-6rem)] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 border border-gray-200 dark:border-gray-700">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">Consultor Pro</h3>
              <p className="text-xs text-blue-100">Assistente Financeiro IA</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                    message.role === 'user'
                      ? 'bg-blue-500 text-white rounded-br-md'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-md'
                  }`}
                >
                  <div className="text-sm whitespace-pre-line">{message.content}</div>
                </div>
                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-2 justify-start">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-bl-md px-4 py-3">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">digitando...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Actions */}
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickAction(action)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-gray-700 dark:text-gray-300 text-xs transition-colors border border-gray-200 dark:border-gray-600"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Digite sua pergunta..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
