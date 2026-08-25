import { Link, useNavigate } from "@tanstack/react-router";
import { Activity, KeyRound, LogOut, ShieldCheck, Terminal, Puzzle } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

import { MASTER_ADMIN_EMAIL, isAdmin } from "@/lib/auth-helpers";

export type AppShellProps = {
  title?: string;
  subtitle?: string;
  email?: string | undefined;
  actions?: ReactNode;
  children: ReactNode;
};

export function AppShell({ title, subtitle, email, actions, children }: AppShellProps) {
  const navigate = useNavigate();
  const isMaster = isAdmin(email);

  const signOut = async () => {
    // Limpa bridge da extensão
    const bridge = document.getElementById("aki-auth-bridge");
    if (bridge) {
      bridge.setAttribute("data-logged-in", "0");
      window.dispatchEvent(new CustomEvent("AKI_AUTH_CHANGED", { detail: { isLoggedIn: false } }));
    }
    
    // Força a limpeza das chaves locais antes de redirecionar
    localStorage.removeItem("aki_pro_supabase_auth_token");
    localStorage.removeItem("sb_aki_pro_token");
    
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

  const navItems = [
    { to: "/", label: "Dashboard", icon: Activity },
    ...(isMaster
      ? [
          { to: "/users", label: "Gerenciar Usuários", icon: ShieldCheck },
          { to: "/accounts", label: "Contas Google Flow", icon: KeyRound },
        ]
      : []),
    { to: "/extension", label: "Painel da Extensão", icon: Puzzle },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      {/* Bridge Invisível de Comunicação com a Extensão Aki Pro */}
      <div
        id="aki-auth-bridge"
        style={{ display: "none" }}
        data-logged-in={email ? "1" : "0"}
        data-email={email || ""}
        data-role={isMaster ? "admin" : "user"}
        data-plan={isMaster ? "Master Lifetime" : "Solo Pro"}
        data-days={isMaster ? "3650" : "30"}
        data-time-display={isMaster ? "Vitalício" : "30d 0h 00m"}
      />
      <aside className="flex shrink-0 flex-col gap-6 border-b border-border bg-sidebar px-4 py-5 md:w-64 md:border-r md:border-b-0 md:px-5 md:py-7">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
            <Terminal className="size-4.5" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-semibold tracking-tight text-sidebar-foreground">
              Aki Pro
            </p>
            <p className="text-[11px] text-muted-foreground">
              {isMaster ? "Painel Master" : "Workspace"}
            </p>
          </div>
        </div>

        <nav className="flex gap-1.5 md:flex-col" aria-label="Navegação principal">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="group flex flex-1 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto hidden gap-2 rounded-lg border border-border/60 bg-card/40 p-3 md:flex">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Cookies ficam apenas no backend. O navegador nunca recebe os valores salvos.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 md:px-8 md:py-6">
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl font-semibold tracking-tight text-foreground md:text-2xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {actions}
            {email ? (
              <span className="hidden max-w-[180px] truncate rounded-md border border-border bg-card px-2.5 py-1.5 font-mono text-xs text-muted-foreground sm:inline">
                {email}
              </span>
            ) : null}
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair da conta">
              <LogOut className="size-4" aria-hidden />
            </Button>
          </div>
        </header>

        <main className={cn("flex-1 px-4 py-6 md:px-8 md:py-8")}>{children}</main>
      </div>
      
      {/* Extension Bridge: The browser extension reads this to know if the user is logged in */}
      <div 
        id="flowdoverz-auth-bridge" 
        data-logged-in={email ? "1" : "0"} 
        data-email={email || ""} 
        data-days="999" 
        style={{ display: "none" }} 
      />
    </div>
  );
}
