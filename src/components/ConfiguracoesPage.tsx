import { useState, useEffect } from 'react';
import {
  User,
  Bell,
  Shield,
  HelpCircle,
  ChevronRight,
  Moon,
  Sun,
  Save,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { Toast } from './Toast';

interface UserProfile {
  nome: string;
  email: string;
}

export function ConfiguracoesPage() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<UserProfile>({
    nome: '',
    email: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(
    null,
  );
  const [notifications, setNotifications] = useState({
    email: true,
    metas: true,
    orcamentos: true,
  });

  useEffect(() => {
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    setProfile({
      nome: (user as any).nome || user.user_metadata?.nome || '',
      email: user.email || '',
    });
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);

    try {
      await supabase.auth.updateUser({
        data: { nome: profile.nome },
      });

      setToast({ message: 'Perfil atualizado!', type: 'success' });
    } catch (error) {
      console.error('Error saving profile:', error);
      setToast({ message: 'Erro ao salvar perfil', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const menuItems = [
    {
      icon: Bell,
      title: 'Notificações',
      description: 'Gerencie suas preferências de notificação',
      action: () => {},
    },
    {
      icon: Shield,
      title: 'Segurança',
      description: 'Configurações de senha e autenticação',
      action: () => {},
    },
    {
      icon: HelpCircle,
      title: 'Ajuda e Suporte',
      description: 'FAQ, tutoriais e contato',
      action: () => {},
    },
  ];

  return (
    <div className="max-w-3xl space-y-8 mx-auto"> {/* Adicionado mx-auto aqui */}
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">Configurações</h1>
        <p className="text-sm text-text-secondary">
          Gerencie seu perfil, notificações e preferências da conta
        </p>
      </header>

      {/* Seções principais */}
      <div className="space-y-6">
        {/* Perfil + Tema */}
        <section className="bg-surface rounded-xl border border-border p-5 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">Perfil</h2>
                <p className="text-xs text-text-secondary">
                  Informações básicas da sua conta
                </p>
              </div>
            </div>

            {/* Tema claro/escuro */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border text-xs text-text-secondary hover:bg-primary-light/10 hover:text-primary transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Tema claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Tema escuro</span>
                </>
              )}
            </button>
          </div>

          <div className="grid gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Nome
              </label>
              <input
                type="text"
                value={profile.nome}
                onChange={(e) => setProfile({ ...profile, nome: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-border bg-layout text-text-primary text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none" // Alterado bg-background para bg-layout
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-3 py-2.5 rounded-lg border border-border bg-layout text-text-secondary text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </section>

        {/* Notificações */}
        <section className="bg-surface rounded-xl border border-border p-5 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <Bell className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Notificações</h2>
              <p className="text-xs text-text-secondary">
                Escolha quais alertas você quer receber
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 hover:bg-layout/70 transition-colors">
              <div>
                <p className="text-sm font-medium text-text-primary">Alertas de email</p>
                <p className="text-xs text-text-secondary">
                  Receba resumos periódicos por email
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifications.email}
                onChange={(e) =>
                  setNotifications({ ...notifications, email: e.target.checked })
                }
                className="w-5 h-5 rounded text-primary focus:ring-primary"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 hover:bg-layout/70 transition-colors">
              <div>
                <p className="text-sm font-medium text-text-primary">
                  Lembretes de metas
                </p>
                <p className="text-xs text-text-secondary">
                  Alertas sobre o progresso das suas metas
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifications.metas}
                onChange={(e) =>
                  setNotifications({ ...notifications, metas: e.target.checked })
                }
                className="w-5 h-5 rounded text-primary focus:ring-primary"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 hover:bg-layout/70 transition-colors">
              <div>
                <p className="text-sm font-medium text-text-primary">
                  Alertas de orçamento
                </p>
                <p className="text-xs text-text-secondary">
                  Quando uma categoria ultrapassar o limite
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifications.orcamentos}
                onChange={(e) =>
                  setNotifications({
                    ...notifications,
                    orcamentos: e.target.checked,
                  })
                }
                className="w-5 h-5 rounded text-primary focus:ring-primary"
              />
            </label>
          </div>
        </section>

        {/* Atalhos / Outras configurações */}
        <section className="bg-surface rounded-xl border border-border divide-y divide-border">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={item.action}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-layout/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-layout flex items-center justify-center">
                  <item.icon className="w-4 h-4 text-text-secondary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    {item.title}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-secondary" />
            </button>
          ))}
        </section>

        {/* Sair */}
        <section className="flex justify-between items-center pt-2">
          <div className="text-xs text-text-secondary">
            Conectado como{' '}
            <span className="font-medium text-text-primary">{profile.email}</span>
          </div>
          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/40 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sair da conta
          </button>
        </section>
      </div>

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