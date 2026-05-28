import { useState, Component, ReactNode, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthPage } from './components/AuthPage';
import { Sidebar, Page } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ExtratosPage } from './components/ExtratosPage';
import { CategoriasPage } from './components/CategoriasPage';
import { MetasPage } from './components/MetasPage';
import { ConfiguracoesPage } from './components/ConfiguracoesPage';
import { AIChatbot } from './components/AIChatbot';
import { Extrato } from './types/database';
import { supabase } from './lib/supabase';
import { Loader2 } from 'lucide-react';

// Error Boundary Component
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl font-bold text-red-500">!</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Algo deu errado</h2>
            <p className="text-gray-600 mb-4">Ocorreu um erro inesperado na renderização do painel. Por favor, recarregue a página.</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-md"
            >
              Recarregar Sistema
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const { user, loading, signInWithGoogle } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [selectedExtratos, setSelectedExtratos] = useState<Extrato[]>([]);

  // NOVO: Carrega os extratos padrão automaticamente se o usuário não selecionou nenhum ainda
  useEffect(() => {
    if (user && selectedExtratos.length === 0) {
      const fetchDefaultExtratos = async () => {
        try {
          const { data, error } = await supabase
            .from('extratos')
            .select('*')
            .order('data_inicio', { ascending: false });

          if (error) {
            console.error('Erro ao buscar extratos iniciais:', error);
            return;
          }

          if (data && data.length > 0) {
            console.log('Fron-end carregou extratos automaticamente para o Dashboard:', data);
            setSelectedExtratos(data);
          }
        } catch (err) {
          console.error('Erro no fluxo de buscar extratos padrões:', err);
        }
      };

      fetchDefaultExtratos();
    }
  }, [user]);

  // Vincula o clique do botão diretamente ao login REAL do Supabase + Google
  useEffect(() => {
    (window as any).handleGoogleLoginNative = async () => {
      try {
        if (signInWithGoogle) {
          await signInWithGoogle();
        } else {
          const { supabase: supabaseClient } = await import('./lib/supabase');
          await supabaseClient.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: window.location.origin,
              queryParams: {
                access_type: 'offline',
                prompt: 'select_account'
              }
            }
          });
        }
      } catch (error) {
        console.error('Erro ao conectar com o Google:', error);
      }
    };
  }, [signInWithGoogle]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center flex-col gap-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-gray-600 dark:text-gray-400 font-medium">Carregando dados do usuário...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard selectedExtratos={selectedExtratos} onNavigate={() => setCurrentPage('extratos')} />;
      case 'extratos':
        return <ExtratosPage selectedExtratos={selectedExtratos} onSelectionChange={setSelectedExtratos} />;
      case 'categorias':
        return <CategoriasPage selectedExtratos={selectedExtratos} />;
      case 'metas':
        return <MetasPage />;
      case 'configuracoes':
        return <ConfiguracoesPage />;
      default:
        return <Dashboard selectedExtratos={selectedExtratos} onNavigate={() => setCurrentPage('extratos')} />;
    }
  };

  const userName = user.user_metadata?.full_name || user.user_metadata?.nome || user.email?.split('@')[0] || 'Usuário';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 overflow-auto">
        {renderPage()}
      </main>
      <AIChatbot selectedExtratos={selectedExtratos} userName={userName} />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;