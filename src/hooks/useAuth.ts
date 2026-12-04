import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    loading: true,
  });

  useEffect(() => {
    // 1. Tenta recuperar sessão salva no localStorage (fallback rápido para evitar blank screen)
    try {
      const raw = localStorage.getItem("aki_pro_supabase_auth_token");
      if (raw) {
        const parsed = JSON.parse(raw);
        const storedUser = parsed?.user || parsed?.currentSession?.user;
        if (storedUser?.email) {
          setState({
            session: parsed.currentSession || null,
            user: storedUser as User,
            loading: false,
          });
        }
      }
    } catch (_e) {}

    // 2. Registra listener oficial do Supabase Auth
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setState({ session, user: session.user, loading: false });
      } else {
        // Se deslogou pelo Supabase, verifica se ainda há token local antes de limpar
        try {
          const raw = localStorage.getItem("aki_pro_supabase_auth_token");
          if (!raw) {
            setState({ session: null, user: null, loading: false });
          }
        } catch (_e) {
          setState({ session: null, user: null, loading: false });
        }
      }
    });

    // 3. Lê sessão inicial do Supabase
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setState({ session: data.session, user: data.session.user, loading: false });
      } else {
        // Mantém o estado se já tiver recuperado do localStorage
        setState((prev) => (prev.user ? prev : { session: null, user: null, loading: false }));
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  return state;
}
