import { useState, useCallback, useEffect } from 'react';
import {
  Upload,
  FileText,
  Check,
  Trash2,
  Loader2,
  AlertCircle,
  Calendar,
  File,
  CheckCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Extrato, Categoria, Transacao } from '../types/database'; // Adicionado Transacao aqui
import { useAuth } from '../contexts/AuthContext';
import { Toast } from './Toast';

interface ExtratosPageProps {
  selectedExtratos: Extrato[];
  onSelectionChange: (extratos: Extrato[]) => void;
}

const DEMO_CATEGORIAS: Categoria[] = [
  { id: '1', nome: 'Salário', tipo: 'receita', cor: '#10b981', icone: 'briefcase', ordem: 1 },
  { id: '2', nome: 'Investimentos', tipo: 'receita', cor: '#3b82f6', icone: 'trending-up', ordem: 2 },
  { id: '3', nome: 'Moradia', tipo: 'despesa', cor: '#ef4444', icone: 'home', ordem: 3 },
  { id: '4', nome: 'Alimentação', tipo: 'despesa', cor: '#f59e0b', icone: 'utensils', ordem: 4 },
  { id: '5', nome: 'Transporte', tipo: 'despesa', cor: '#8b5cf6', icone: 'car', ordem: 5 },
  { id: '6', nome: 'Lazer', tipo: 'despesa', cor: '#ec4899', icone: 'gamepad-2', ordem: 6 },
  { id: '7', nome: 'Saúde', tipo: 'despesa', cor: '#14b8a6', icone: 'heart-pulse', ordem: 7 },
  { id: '8', nome: 'Educação', tipo: 'despesa', cor: '#f97316', icone: 'graduation-cap', ordem: 8 },
  { id: '9', nome: 'Compras', tipo: 'despesa', cor: '#a855f7', icone: 'shopping-bag', ordem: 9 },
  { id: '10', nome: 'Delivery', tipo: 'despesa', cor: '#eab308', icone: 'bike', ordem: 10 },
  { id: '11', nome: 'Serviços', tipo: 'despesa', cor: '#6366f1', icone: 'wrench', ordem: 11 },
  { id: '12', nome: 'Outros', tipo: 'despesa', cor: '#9ca3af', icone: 'tag', ordem: 99 },
  { id: '13', nome: 'Outros Rendimentos', tipo: 'receita', cor: '#9ca3af', icone: 'tag', ordem: 98 },
  { id: '14', nome: 'Pessoas / Transferências', tipo: 'despesa', cor: '#0f766e', icone: 'users', ordem: 30 },
  { id: '15', nome: 'Posto / Combustível', tipo: 'despesa', cor: '#f97316', icone: 'fuel', ordem: 31 },
  { id: '16', nome: 'Empresas (Outros)', tipo: 'despesa', cor: '#6b7280', icone: 'building-2', ordem: 32 },
];

let demoExtratos: Extrato[] = [];

interface ExtratoExibicao extends Extrato {
  selected?: boolean;
}

const UUID_REGEX = new RegExp(
  '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
);

export function ExtratosPage({ selectedExtratos, onSelectionChange }: ExtratosPageProps) {
  const [extratos, setExtratos] = useState<ExtratoExibicao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const { user } = useAuth();

  const hasRealSupabase =
    import.meta.env.VITE_SUPABASE_URL &&
    import.meta.env.VITE_SUPABASE_ANON_KEY &&
    import.meta.env.VITE_SUPABASE_URL !== 'undefined';

  const isValidUUID = (id: string | null | undefined): boolean => {
    if (!id) return false;
    return UUID_REGEX.test(id);
  };

  useEffect(() => {
    if (user) {
      loadExtratos();
      loadCategorias();
    }
  }, [user]);

  const loadExtratos = async () => {
    if (!user) return;
    setLoading(true);

    if (hasRealSupabase && !isValidUUID(user.id)) {
      setLoading(false);
      return;
    }

    if (!hasRealSupabase) {
      const extratosWithSelection = demoExtratos.map((e) => ({
        ...e,
        selected: selectedExtratos.some((se) => se.id === e.id),
      }));
      setExtratos(extratosWithSelection);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('extratos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const extratosWithSelection = (data || []).map((e) => ({
        ...e,
        selected: selectedExtratos.some((se) => se.id === e.id),
      }));

      setExtratos(extratosWithSelection);
    } catch (error) {
      console.error('Error loading extratos:', error);
      setToast({ message: 'Erro ao carregar extratos', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadCategorias = async () => {
    if (!hasRealSupabase) {
      setCategorias(DEMO_CATEGORIAS);
      return;
    }
    try {
      const { data } = await supabase.from('categorias').select('*').order('ordem');
      setCategorias(data || []);
    } catch (error) {
      setCategorias(DEMO_CATEGORIAS);
    }
  };

  const parseOFXString = (ofxText: string) => {
    const transactions: any[] = [];
    const transactionBlocks = ofxText.split('<STMTTRN>');

    for (let i = 1; i < transactionBlocks.length; i++) {
      const block = transactionBlocks[i].split('</STMTTRN>')[0];

      const amtMatch = block.match(/<TRNAMT>([^<\r\n]+)/);
      const memoMatch = block.match(/<MEMO>([^<\r\n]+)/);
      const dateMatch = block.match(/<DTPOSTED>([^<\r\n]+)/);

      if (amtMatch && memoMatch) {
        const valor = parseFloat(amtMatch[1]);
        const descricao = memoMatch[1].trim();

        let dataFormatada = new Date().toISOString().split('T')[0];
        if (dateMatch && dateMatch[1].length >= 8) {
          const yyyy = dateMatch[1].substring(0, 4);
          const mm = dateMatch[1].substring(4, 6);
          const dd = dateMatch[1].substring(6, 8);
          dataFormatada = `${yyyy}-${mm}-${dd}`;
        }

        transactions.push({
          descricao,
          valor: Math.abs(valor),
          data: dataFormatada,
          tipo: valor >= 0 ? 'receita' : 'despesa',
        });
      }
    }
    return transactions;
  };

  const identificarCategoria = (
    descricao: string,
    tipo: 'receita' | 'despesa',
    cats: Categoria[]
  ) => {
    const descLower = descricao.toLowerCase();
    let nomeCategoria = 'Outros';

    // ------------ RECEITAS ------------
    if (tipo === 'receita') {
      if (
        descLower.includes('salario') ||
        descLower.includes('salário') ||
        descLower.includes('vencimento') ||
        descLower.includes('folha de pagamento')
      ) {
        nomeCategoria = 'Salário';
      } else if (
        descLower.includes('rendimento') ||
        descLower.includes('rendimentos') ||
        descLower.includes('juros') ||
        descLower.includes('aplicacao') ||
        descLower.includes('aplicação') ||
        descLower.includes('tesouro') ||
        descLower.includes('cdb') ||
        descLower.includes('lci') ||
        descLower.includes('lca')
      ) {
        nomeCategoria = 'Investimentos';
      } else if (
        descLower.includes('freelance') ||
        descLower.includes('freela') ||
        descLower.includes('job') ||
        descLower.includes('servico') ||
        descLower.includes('serviço') ||
        descLower.includes('projeto')
      ) {
        nomeCategoria = 'Freelance';
      } else {
        nomeCategoria = 'Outros Rendimentos';
      }

    // ------------ DESPESAS ------------
    } else {
      // 1) Delivery (antes de alimentação)
      if (
        descLower.includes('ifood') ||
        descLower.includes('rappi') ||
        descLower.includes('ubereats') ||
        descLower.includes('uber eats') ||
        descLower.includes('delivery')
      ) {
        nomeCategoria = 'Delivery';

      // 2) Alimentação (mercados, restaurantes, churrascaria, etc.)
      } else if (
        descLower.includes('supermercado') ||
        descLower.includes('supermecado') ||
        descLower.includes('mercado') ||
        descLower.includes('mercadinho') ||
        descLower.includes('hortifruti') ||
        descLower.includes('acougue') ||
        descLower.includes('açougue') ||
        descLower.includes('padaria') ||
        descLower.includes('mercearia') ||
        descLower.includes('restaurante') ||
        descLower.includes('lanchonete') ||
        descLower.includes('fast food') ||
        descLower.includes('burger') ||
        descLower.includes('burguer') ||
        descLower.includes('pizza') ||
        descLower.includes('sushi') ||
        descLower.includes('churrascaria') ||
        descLower.includes('currascaria') || // erro comum de digitação
        descLower.includes('churrasco') ||
        descLower.includes('pao de acucar') ||
        descLower.includes('pão de açúcar') ||
        descLower.includes('carrefour') ||
        descLower.includes('extra hiper') ||
        descLower.includes('atacadao') ||
        descLower.includes('atacadão') ||
        descLower.includes('assai') ||
        descLower.includes('comercial nunes')
      ) {
        nomeCategoria = 'Alimentação';

      // 3) Transporte (uber, ônibus etc. — mas não posto ainda)
      } else if (
        descLower.includes('uber') ||
        descLower.includes('99pop') ||
        descLower.includes('99 pop') ||
        descLower.includes('99 app') ||
        descLower.includes('cabify') ||
        descLower.includes('onibus') ||
        descLower.includes('ônibus') ||
        descLower.includes('metro') ||
        descLower.includes('metrô') ||
        descLower.includes('bilhete unico') ||
        descLower.includes('bilhete único')
      ) {
        nomeCategoria = 'Transporte';

      // 4) Moradia
      } else if (
        descLower.includes('aluguel') ||
        descLower.includes('condominio') ||
        descLower.includes('condomínio') ||
        descLower.includes('iptu') ||
        descLower.includes('energia') ||
        descLower.includes('enel') ||
        descLower.includes('eletropaulo') ||
        descLower.includes('cemig') ||
        descLower.includes('copel') ||
        descLower.includes('agua') ||
        descLower.includes('água') ||
        descLower.includes('copasa') ||
        descLower.includes('sabesp') ||
        descLower.includes('sanepar') ||
        descLower.includes('gas encanado') ||
        descLower.includes('gás encanado') ||
        descLower.includes('comgas') ||
        descLower.includes('comgás') ||
        descLower.includes('internet') ||
        descLower.includes('vivo fibra') ||
        descLower.includes('claro fibra') ||
        descLower.includes('net ') ||
        descLower.includes('tim fibra')
      ) {
        nomeCategoria = 'Moradia';

      // 5) Saúde
      } else if (
        descLower.includes('farmacia') ||
        descLower.includes('farmácia') ||
        descLower.includes('drogaria') ||
        descLower.includes('drogasil') ||
        descLower.includes('droga raia') ||
        descLower.includes('drogaraia') ||
        descLower.includes('ultrafarma') ||
        descLower.includes('hospital') ||
        descLower.includes('clinica') ||
        descLower.includes('clínica') ||
        descLower.includes('consulta') ||
        descLower.includes('dentista') ||
        descLower.includes('odonto') ||
        descLower.includes('laboratorio') ||
        descLower.includes('laboratório') ||
        descLower.includes('exame') ||
        descLower.includes('plano de saude') ||
        descLower.includes('plano de saúde') ||
        descLower.includes('unimed') ||
        descLower.includes('bradesco saude') ||
        descLower.includes('sulamerica')
      ) {
        nomeCategoria = 'Saúde';

      // 6) Educação
      } else if (
        descLower.includes('faculdade') ||
        descLower.includes('universidade') ||
        descLower.includes('curso') ||
        descLower.includes('cursinho') ||
        descLower.includes('escola') ||
        descLower.includes('colegio') ||
        descLower.includes('colégio') ||
        descLower.includes('pos-grad') ||
        descLower.includes('pós-grad') ||
        descLower.includes('graduacao') ||
        descLower.includes('graduação') ||
        descLower.includes('udemy') ||
        descLower.includes('alura') ||
        descLower.includes('coursera')
      ) {
        nomeCategoria = 'Educação';

      // 7) Lazer / assinaturas
      } else if (
        descLower.includes('cinema') ||
        descLower.includes('ingresso') ||
        descLower.includes('show') ||
        descLower.includes('teatro') ||
        descLower.includes('spotify') ||
        descLower.includes('netflix') ||
        descLower.includes('prime video') ||
        descLower.includes('amazon prime') ||
        descLower.includes('disney+') ||
        descLower.includes('disney +') ||
        descLower.includes('hbo') ||
        descLower.includes('xbox') ||
        descLower.includes('playstation') ||
        descLower.includes('psn') ||
        descLower.includes('steam') ||
        descLower.includes('game pass') ||
        descLower.includes('jogos')
      ) {
        nomeCategoria = 'Lazer';

      // 8) Compras
      } else if (
        descLower.includes('americanas') ||
        descLower.includes('magalu') ||
        descLower.includes('magazine luiza') ||
        descLower.includes('amazon') ||
        descLower.includes('mercado livre') ||
        descLower.includes('mercadolivre') ||
        descLower.includes('shopee') ||
        descLower.includes('shein') ||
        descLower.includes('shopping') ||
        descLower.includes('renner') ||
        descLower.includes('riachuelo') ||
        descLower.includes('c&a') ||
        descLower.includes('zara') ||
        descLower.includes('hm ') ||
        descLower.includes('h&m')
      ) {
        nomeCategoria = 'Compras';

      // 9) Serviços genéricos (prestadores físicos)
      } else if (
        descLower.includes('manutencao') ||
        descLower.includes('manutenção') ||
        descLower.includes('barbearia') ||
        descLower.includes('cabeleireiro') ||
        descLower.includes('cabelereiro') ||
        descLower.includes('estetica') ||
        descLower.includes('estética') ||
        descLower.includes('salao') ||
        descLower.includes('salão') ||
        descLower.includes('advogado') ||
        descLower.includes('contabil') ||
        descLower.includes('contábil') ||
        descLower.includes('cartorio') ||
        descLower.includes('cartório')
      ) {
        nomeCategoria = 'Serviços';

      // ---- BLOCO NOVO: PESSOAS / POSTO / SERVIÇOS / EMPRESAS ----

      // 10.1) Pix para PESSOAS (CPF mascarado ou sem “LTDA/S.A.”)
      } else if (
        descLower.includes('transferência enviada pelo pix') &&
        (
          descLower.includes('•••.') || // padrão de CPF mascarado do extrato que você mostrou
          descLower.includes(' •••') || // variação
          (!descLower.includes('ltda') && !descLower.includes('/0001-') && !descLower.includes('s.a')) // não aparenta ser CNPJ
        )
      ) {
        nomeCategoria = 'Pessoas / Transferências';

      // 10.2) POSTO / ABASTECEDORA (combustível)
      } else if (
        descLower.includes('abastecedora') ||
        descLower.includes('posto ') ||
        descLower.includes('posto-') ||
        descLower.includes('posto,') ||
        descLower.includes(' combustivel') ||
        descLower.includes(' combustível') ||
        descLower.includes('diesel') ||
        descLower.includes('gasolina')
      ) {
        nomeCategoria = 'Posto / Combustível';

      // 10.3) SERVIÇOS de telecom/financeiros específicos que você mostrou
      } else if (
        descLower.includes('tim s a') ||
        descLower.includes('tim s.a') ||
        descLower.includes(' tim ') ||
        descLower.includes('ggmax') ||
        descLower.includes('nuvei') ||
        descLower.includes('livepix') ||
        descLower.includes('kmx servicos') ||
        descLower.includes('kmx serviços') ||
        descLower.includes('servicos de cobrancas') ||
        descLower.includes('serviços de cobranças')
      ) {
        nomeCategoria = 'Serviços';

      // 10.4) EMPRESAS (OUTROS) - tem cara de CNPJ / empresa mas não bateu em nada acima
      } else if (
        descLower.includes('/0001-') ||
        descLower.includes('ltda') ||
        descLower.includes(' s/a') ||
        descLower.includes(' s.a') ||
        descLower.includes('comercio') ||
        descLower.includes('comércio') ||
        descLower.includes('distribuidora') ||
        descLower.includes('imobiliaria') ||
        descLower.includes('imobiliária')
      ) {
        nomeCategoria = 'Empresas (Outros)';

      // 11) Se nada bateu: Outros
      } else {
        nomeCategoria = 'Outros';
      }
    }

    // Procurar categoria pelo nome
    const encontrada = cats.find(
      (c) => c.nome.toLowerCase() === nomeCategoria.toLowerCase()
    );
    if (encontrada) return encontrada.id;

    // Fallback: tentar "Outros"
    const categoriaPadrao = cats.find(
      (c) => c.nome.toLowerCase() === 'outros'
    );
    return categoriaPadrao ? categoriaPadrao.id : null;
  };

  const processFileUpload = async (file: File) => {
    if (!user) {
      console.log('processFileUpload: sem user');
      return;
    }

    console.log('processFileUpload: user.id =', user.id);

    if (!isValidUUID(user.id)) {
      console.log('UUID inválido:', user.id);
      setToast({
        message: 'Sessão inválida. Faça logout e login novamente.',
        type: 'error',
      });
      return;
    }

    if (file.name.toLowerCase().endsWith('.pdf')) {
      setToast({
        message: 'Aviso: Use o formato .ofx para processamento imediato!',
        type: 'error',
      });
      return;
    }

    setUploadSuccess(false);
    setUploading(true);
    setUploadProgress(10);
    setUploadFileName(file.name);

    try {
      const fileText = await file.text();
      setUploadProgress(40);

      const transacoesReais = parseOFXString(fileText);

      if (transacoesReais.length === 0) {
        throw new Error('Nenhuma transação foi detectada dentro deste arquivo .ofx.');
      }
      setUploadProgress(60);

      let totalReceitas = 0;
      let totalDespesas = 0;

      transacoesReais.forEach((t) => {
        if (t.tipo === 'receita') totalReceitas += t.valor;
        else totalDespesas += t.valor;
      });

      const datas = transacoesReais.map((t) => new Date(t.data).getTime());
      const minDate = new Date(Math.min(...datas)).toISOString().split('T')[0];
      const maxDate = new Date(Math.max(...datas)).toISOString().split('T')[0];

      const meses = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
      ];
      const refDate = new Date(minDate);
      const periodoReferencia = `${meses[refDate.getMonth()]} ${refDate.getFullYear()}`;

      console.log('Tentando inserir extrato com user_id =', user.id);

      const { data: extratoData, error: extratoError } = await supabase
        .from('extratos')
        .insert({
          user_id: user.id,
          nome_arquivo: file.name,
          periodo_referencia: periodoReferencia,
          data_inicio: minDate,
          data_fim: maxDate,
          status: 'concluido',
          total_receitas: totalReceitas,
          total_despesas: totalDespesas,
        })
        .select()
        .single();

      if (extratoError) {
        console.error('Erro ao inserir extrato:', extratoError);
        throw extratoError;
      }

      let cats = categorias;
      if (cats.length === 0) {
        const { data: catData } = await supabase.from('categorias').select('*').order('ordem');
        cats = catData || [];
        setCategorias(cats);
      }

      const transacoesProntas = transacoesReais.map((t) => ({
        extrato_id: extratoData.id,
        descricao: t.descricao,
        valor: t.valor,
        data: t.data,
        tipo: t.tipo,
        categoria_id: identificarCategoria(t.descricao, t.tipo, cats),
      }));

      const { error: transacoesError } = await supabase
        .from('transacoes')
        .insert(transacoesProntas);

      if (transacoesError) throw transacoesError;

      setUploadProgress(100);
      setUploadSuccess(true);
      await new Promise((resolve) => setTimeout(resolve, 600));

      const { data: novosExtratos } = await supabase
        .from('extratos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (novosExtratos) {
        const atualizadosComSelecao = novosExtratos.map((e) => ({
          ...e,
          selected: e.id === extratoData.id || selectedExtratos.some((se) => se.id === e.id),
        }));
        setExtratos(atualizadosComSelecao);

        const limposParaEnviar = atualizadosComSelecao
          .filter((e) => e.selected)
          .map(({ selected, ...resto }) => resto as Extrato);
        onSelectionChange(limposParaEnviar);
      }

      setToast({ message: 'Extrato carregado com sucesso!', type: 'success' });
    } catch (error: any) {
      console.error('Erro no processamento do extrato:', error);
      setToast({
        message: error.message || 'Falha ao interpretar a estrutura do arquivo OFX.',
        type: 'error',
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadFileName('');
      setUploadSuccess(false);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        processFileUpload(files[0]);
      }
    },
    [user, categorias, selectedExtratos]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFileUpload(files[0]);
    }
    e.target.value = '';
  };

  const toggleExtratoSelection = (extrato: ExtratoExibicao) => {
    const newSelection = extratos.map((e) =>
      e.id === extrato.id ? { ...e, selected: !e.selected } : e
    );
    setExtratos(newSelection);

    const extratosLimpos = newSelection
      .filter((e) => e.selected)
      .map(({ selected, ...resto }) => resto as Extrato);

    onSelectionChange(extratosLimpos);
  };

  const handleDeleteExtrato = async (extratoId: string) => {
    try {
      await supabase.from('extratos').delete().eq('id', extratoId);
      setExtratos(extratos.filter((e) => e.id !== extratoId));
      onSelectionChange(selectedExtratos.filter((e) => e.id !== extratoId));
      setToast({ message: 'Extrato excluído com sucesso', type: 'success' });
    } catch (error) {
      console.error('Error deleting extrato:', error);
      setToast({ message: 'Erro ao excluir extrato', type: 'error' });
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Extratos</h1>
        <p className="text-gray-500 dark:text-gray-400">
          Carregue e gerencie seus extratos bancários reais
        </p>
      </div>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer ${
          dragActive
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-blue-400'
        }`}
      >
        {uploading ? (
          <div className="space-y-4 animate-in fade-in">
            {uploadSuccess ? (
              <>
                <div className="w-16 h-16 mx-auto rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <p className="text-lg font-medium text-green-600 dark:text-green-400">
                  Leitura Concluída!
                </p>
              </>
            ) : (
              <>
                <div className="relative w-16 h-16 mx-auto">
                  <div className="absolute inset-0 rounded-full border-4 border-gray-200 dark:border-gray-700"></div>
                  <svg
                    className="absolute inset-0 w-16 h-16 transform -rotate-90"
                    viewBox="0 0 64 64"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-blue-500"
                      strokeDasharray={175.93}
                      strokeDashoffset={175.93 - (175.93 * uploadProgress) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
                <div>
                  <p className="text-lg font-medium text-gray-900 dark:text-white">
                    Processando extrato bancário...
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400 mt-1 truncate max-w-xs mx-auto">
                    {uploadFileName}
                  </p>
                </div>
              </>
            )}
          </div>
        ) : (
          <label className="cursor-pointer block">
            <Upload className="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Arraste seu extrato .OFX aqui
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              ou clique para selecionar do computador
            </p>
            <span className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors">
              <File className="w-5 h-5" /> Selecionar Arquivo
            </span>
            <input type="file" accept=".ofx" onChange={handleFileInput} className="hidden" />
          </label>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Extratos Salvos</h2>
            {selectedExtratos.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-sm font-medium">
                {selectedExtratos.length} selecionado{selectedExtratos.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 mx-auto text-gray-400 animate-spin" />
            <p className="text-gray-500 dark:text-gray-400 mt-2">Carregando extratos...</p>
          </div>
        ) : extratos.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">Nenhum extrato salvo ainda</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {extratos.map((extrato) => (
              <div
                key={extrato.id}
                className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <button
                  onClick={() => toggleExtratoSelection(extrato)}
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                    extrato.selected
                      ? 'bg-blue-500 border-blue-500 text-white'
                      : 'border-gray-300 dark:border-gray-600 hover:border-blue-400'
                  }`}
                >
                  {extrato.selected && <Check className="w-4 h-4" />}
                </button>
                <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">
                    {extrato.nome_arquivo}
                  </p>
                  <div className="flex items-center gap-4 mt-1">
                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4" /> {extrato.periodo_referencia}
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      {new Date(extrato.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-6 text-sm">
                  <div className="text-right">
                    <p className="text-gray-500 dark:text-gray-400">Receitas</p>
                    <p className="font-medium text-green-600 dark:text-green-400">
                      {formatCurrency(extrato.total_receitas)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-500 dark:text-gray-400">Despesas</p>
                    <p className="font-medium text-red-600 dark:text-red-400">
                      {formatCurrency(extrato.total_despesas)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteExtrato(extrato.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700 dark:text-blue-300">
          <p className="font-medium">Dica:</p>
          <p>
            Marque os extratos salvos usando as caixas de seleção à esquerda para alimentar os
            gráficos do Dashboard.
          </p>
        </div>
      </div>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}