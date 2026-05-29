import {
  LayoutDashboard,
  Wallet,
  Tag,
  Target,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';
import clsx from 'clsx';

export type Page =
  | 'dashboard'
  | 'extratos'
  | 'categorias'
  | 'metas'
  | 'configuracoes';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (value: boolean) => void;
}

export function Sidebar({
  currentPage,
  onNavigate,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
}: SidebarProps) {
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigationItems = [
    { name: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' as Page },
    { name: 'Extratos', icon: Wallet, page: 'extratos' as Page },
    { name: 'Categorias', icon: Tag, page: 'categorias' as Page },
    { name: 'Metas', icon: Target, page: 'metas' as Page },
    { name: 'Configurações', icon: Settings, page: 'configuracoes' as Page },
  ];

  const handleSignOut = async () => {
    await signOut();
  };

  const userName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.nome ||
    user?.email?.split('@')[0] ||
    'Usuário';

  return (
    <>
      {/* Botão para abrir/fechar menu mobile */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-lg bg-surface border border-border text-text-primary"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 bg-sidebar border-r border-border flex flex-col transition-all duration-300 ease-in-out',
          {
            'w-64': !isSidebarCollapsed, // expandida
            'w-13': isSidebarCollapsed,  // recolhida
            'translate-x-0': isMobileMenuOpen,
            '-translate-x-full lg:translate-x-0': !isMobileMenuOpen,
          },
        )}
      >
        {/* Topo - Área do Logo e Botão de Expandir/Recolher */}
        <div
          className={clsx(
            'p-4 flex items-center border-b border-border transition-all duration-300 ease-in-out',
            {
              'justify-between': !isSidebarCollapsed, // Expandida: logo à esquerda, botão à direita
              'justify-center relative group': isSidebarCollapsed, // Colapsada: ícone centralizado, botão de hover aparece
            },
          )}
        >
          {!isSidebarCollapsed ? (
            // --- Estado Expandido ---
            <>
              <img
                src="src\imgs\gatinho.png"
                alt="Seu Logo"
                className="h-8 w-auto"
              />
              {/* Botão para recolher (visível quando expandido, apenas desktop) */}
              <button
                onClick={() => setIsSidebarCollapsed(true)}
                className="hidden lg:flex p-1 rounded-full text-text-secondary hover:bg-surface hover:text-text-primary transition-colors"
                title="Recolher menu"
              >
                <ChevronLeft size={32} />
              </button>
            </>
          ) : (
            // --- Estado Colapsado ---
            <>
              <img
                src="src\imgs\gatinho.png"
                alt="Logo"
                className="h-10 w-10" // <--- ALTERADO AQUI: de h-9 w-9 para h-10 w-10
              />
              {/* Botão para expandir (aparece no hover quando colapsado, apenas desktop) */}
              <button
                onClick={() => setIsSidebarCollapsed(false)}
                className="hidden lg:flex absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 // Posicionado na borda direita
                           w-10 h-10 rounded-full bg-primary/80 text-white flex items-center justify-center
                           opacity-0 group-hover:opacity-100 transition-opacity duration-200
                           focus:opacity-100 focus:ring-2 focus:ring-primary/50" // focus para acessibilidade
                title="Expandir menu"
              >
                <ChevronRight size={20} /> {/* Ícone um pouco maior para o botão */}
              </button>
            </>
          )}
        </div>

        {/* Navegação */}
        <nav className="flex-1 px-2 py-4 space-y-2">
          {navigationItems.map((item) => {
            const isActive = currentPage === item.page;
            return (
              <button
                key={item.page}
                onClick={() => {
                  onNavigate(item.page);
                  setIsMobileMenuOpen(false);
                }}
                className={clsx(
                  // Aumentei padding vertical para dar espaço pros ícones grandes
                  'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors',
                  {
                    'bg-primary-light text-primary border border-primary/20': isActive,
                    'text-text-secondary hover:bg-surface hover:text-text-primary': !isActive,
                    'justify-center': isSidebarCollapsed, // Centraliza quando colapsado
                  },
                )}
                title={isSidebarCollapsed ? item.name : ''}
              >
                {/* Ícones maiores (38px) quando colapsado */}
                <item.icon
                  size={isSidebarCollapsed ? 18 : 22} // 38px quando colapsado, 22px quando expandido
                  className={clsx({
                    'mr-2': !isSidebarCollapsed, // Margem à direita quando expandido
                  })}
                />
                {!isSidebarCollapsed && <span>{item.name}</span>}
              </button>
            );
          })}
        </nav>

        {/* Rodapé (usuário + sair) */}
        <div className="p-4 border-t border-border">
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-primary font-semibold">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-text-primary">{userName}</p>
                <p className="text-xs text-text-secondary">{user?.email}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleSignOut}
            className={clsx(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-danger hover:bg-danger/10 transition-colors',
              { 'justify-center': isSidebarCollapsed },
            )}
            title={isSidebarCollapsed ? 'Sair' : ''}
          >
            {/* Ícone de LogOut maior (38px) quando colapsado */}
            <LogOut size={isSidebarCollapsed ? 18 : 22} />
            {!isSidebarCollapsed && <span>Sair</span>}
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
}