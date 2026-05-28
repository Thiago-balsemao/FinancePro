import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Verifica de forma segura se as credenciais reais do Supabase estão preenchidas
export const isRealSupabase = 
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'undefined' && 
  supabaseUrl.trim() !== '';

let supabase: SupabaseClient;

if (isRealSupabase) {
  // Conexão com o banco de dados real na nuvem
  supabase = createClient(supabaseUrl, supabaseAnonKey);
} else {
  console.warn('⚠️ Supabase URL ou Anon Key não encontradas. O aplicativo está rodando em MODO DEMO/SIMULAÇÃO.');
  
  const mockResponse = { data: null, error: null };

  // Cria um esqueleto (mock) para evitar que a aplicação quebre visualmente
  supabase = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({ error: new Error('Modo demo ativo. Configure as variáveis de ambiente.') }),
      signUp: async () => ({ error: new Error('Modo demo ativo. Configure as variáveis de ambiente.') }),
      signInWithOAuth: async () => ({ error: new Error('Modo demo ativo. Configure as variáveis de ambiente.') }),
      signOut: async () => {},
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            maybeSingle: async () => mockResponse,
            single: async () => mockResponse,
          }),
          single: async () => mockResponse,
        }),
        order: async () => mockResponse,
        maybeSingle: async () => mockResponse,
      }),
      insert: () => ({
        select: () => ({
          single: async () => mockResponse,
        }),
      }),
      update: () => ({
        eq: () => mockResponse,
      }),
      delete: () => ({
        eq: () => mockResponse,
      }),
    }),
  } as unknown as SupabaseClient;
}

export { supabase };