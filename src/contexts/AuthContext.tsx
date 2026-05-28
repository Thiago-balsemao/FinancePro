import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  email: string;
  nome: string;
  avatar_url: string | null;
}

interface AuthContextType {
  user: UserProfile | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, nome?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to map Supabase user + profile row to UserProfile
  const mapToUserProfile = (id: string | null, email: string | null, nome?: string | null, avatar_url?: string | null) => {
    if (!id || !email) return null;
    return {
      id,
      email,
      nome: nome || email.split('@')[0],
      avatar_url: avatar_url || null,
    } as UserProfile;
  };

  // Fetch profile row from `usuarios` table if exists
  const fetchProfile = async (userId: string | null, email: string | null) => {
    if (!userId || !email) return null;
    try {
      const { data, error } = await supabase.from('usuarios').select('nome,avatar_url').eq('id', userId).maybeSingle();
      if (error) {
        console.warn('Could not fetch profile row:', error);
      }
      const nome = (data && (data as any).nome) || null;
      const avatar_url = (data && (data as any).avatar_url) || null;
      return mapToUserProfile(userId, email, nome, avatar_url);
    } catch (err) {
      console.error('Error fetching profile:', err);
      return mapToUserProfile(userId, email);
    }
  };

  // Initialize session and listen for changes
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const sessionRes: any = await supabase.auth.getSession();
        const session = sessionRes?.data?.session || null;
        const supUser = session?.user || null;
        if (supUser && mounted) {
          const p = await fetchProfile(supUser.id, supUser.email || '');
          setUser(p);
          setProfile(p);
        }
      } catch (err) {
        console.warn('No active session or supabase unavailable', err);
      } finally {
        setLoading(false);
      }
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((event: any, session: any) => {
      const supUser = session?.user || null;
      (async () => {
        if (supUser) {
          const p = await fetchProfile(supUser.id, supUser.email || '');
          setUser(p);
          setProfile(p);
        } else {
          setUser(null);
          setProfile(null);
        }
      })();
    }) as any;

    return () => {
      mounted = false;
      try {
        listener?.subscription?.unsubscribe?.();
      } catch {}
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const supUser = data?.user || null;
      const p = await fetchProfile(supUser?.id || null, supUser?.email || null);
      setUser(p);
      setProfile(p);
    } catch (err) {
      console.error('Sign in error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, nome?: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      const supUser = data?.user || null;

      // Optionally create profile row in `usuarios`
      if (supUser && nome) {
        try {
          await supabase.from('usuarios').insert({ id: supUser.id, nome }).select();
        } catch (e) {
          console.warn('Could not create profile row:', e);
        }
      }

      const p = await fetchProfile(supUser?.id || null, supUser?.email || null);
      setUser(p);
      setProfile(p);
    } catch (err) {
      console.error('Sign up error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google' as any });
      if (error) throw error;
      // If an URL is provided, redirect or open popup
      const url = data?.url;
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
