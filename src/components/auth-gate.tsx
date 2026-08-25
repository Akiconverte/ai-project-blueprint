import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/hooks/useAuth";

/**
 * UX-level gate. The real security boundary is `requireSupabaseAuth` on every
 * server function plus row-level policies in the database.
 */
export function AuthGate({ children }: { children: (email: string | undefined) => ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Carregando" />
      </div>
    );
  }

  return <>{children(user.email)}</>;
}
