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
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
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
      nome: user.nome || '',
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
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Configurações
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Gerencie suas preferências e conta
        </p>
      </div>

      {/* Profile Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Perfil
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Informações básicas da sua conta
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nome
            </label>
            <input
              type="text"
              value={profile.nome}
              onChange={(e) =>
                setProfile({ ...profile, nome: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="Seu nome"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
            />
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
            {theme === 'light' ? (
              <Sun className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            ) : (
              <Moon className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            )}
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Aparência
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Personalize a aparência do aplicativo
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Tema
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Atual: {theme === 'light' ? 'Claro' : 'Escuro'}
              </p>
            </div>
            <button
              onClick={toggleTheme}
              className="relative w-14 h-8 rounded-full bg-gray-200 dark:bg-gray-700 transition-colors"
            >
              <div
                className={`absolute top-1 w-6 h-6 rounded-full bg-white dark:bg-gray-300 shadow transition-transform ${
                  theme === 'dark' ? 'left-7' : 'left-1'
                }`}
              >
                <div className="flex items-center justify-center w-full h-full">
                  {theme === 'light' ? (
                    <Sun className="w-4 h-4 text-yellow-500" />
                  ) : (
                    <Moon className="w-4 h-4 text-blue-500" />
                  )}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <Bell className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Notificações
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Configure quando deseja receber alertas
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Alertas de Email
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Receba resumos periódicos por email
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifications.email}
              onChange={(e) =>
                setNotifications({ ...notifications, email: e.target.checked })
              }
              className="w-5 h-5 rounded text-blue-500 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Lembretes de Metas
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Alertas sobre o progresso das metas
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifications.metas}
              onChange={(e) =>
                setNotifications({ ...notifications, metas: e.target.checked })
              }
              className="w-5 h-5 rounded text-blue-500 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Alertas de Orçamento
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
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
              className="w-5 h-5 rounded text-blue-500 focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      {/* Menu Items */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {menuItems.map((item, index) => (
          <button
            key={index}
            onClick={item.action}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                <item.icon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  {item.title}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {item.description}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        ))}
      </div>

      {/* Sign Out */}
      <button
        onClick={handleSignOut}
        className="w-full flex items-center justify-center gap-2 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
      >
        <LogOut className="w-5 h-5" />
        Sair da Conta
      </button>

      {/* Toast */}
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
