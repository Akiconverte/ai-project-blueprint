import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles, Loader2, ShieldCheck, ArrowRight, Lock, Mail, UserPlus, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Aki Pro Workspace" },
      {
        name: "description",
        content: "Acesse sua conta para conectar a extensão e gerar vídeos ilimitados no Google Flow.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      void navigate({ to: "/", replace: true });
    }
  }, [loading, user, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const cleanEmail = email.trim().toLowerCase();

    try {
      if (mode === "signup") {
        // Cadastro direto com 1h de Teste Padrão
        const regResp = await fetch("/api/admin/users/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim() || cleanEmail.split("@")[0],
            email: cleanEmail,
            password,
            planName: "Free Trial (1h)",
            value: 1,
            unit: "hours",
          }),
        });

        const regData = await regResp.json();
        if (!regData.success) {
          throw new Error(regData.error || "Falha ao criar conta.");
        }

        // Tenta também registrar no Supabase Auth
        try {
          await supabase.auth.signUp({ email: cleanEmail, password });
        } catch (_e) {}

        toast.success("Conta de Teste (1h) criada com sucesso! Faça login para começar.");
        setMode("signin");
      } else {
        // Tentativa 1: Login via Supabase Auth
        let loggedIn = false;
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!error && data?.user) {
            loggedIn = true;
          }
        } catch (_e) {}

        // Tentativa 2: Autenticação direta e validação de regras/bloqueio via /api/auth/login
        const authResp = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password }),
        });

        const authData = await authResp.json();
        if (!authData.success) {
          throw new Error(authData.error || "E-mail ou senha incorretos.");
        }

        // Grava sessão segura para o bridge da extensão
        const sessionPayload = {
          user: authData.user,
          currentSession: { user: authData.user },
          token: `token_${Date.now()}`,
        };
        localStorage.setItem("aki_pro_supabase_auth_token", JSON.stringify(sessionPayload));

        toast.success(`Bem-vindo, ${authData.user.name || "Cliente"}!`);

        // Notifica extensão em tempo real
        window.postMessage({ type: "AKI_AUTH_CHANGED", detail: { isLoggedIn: true, email: cleanEmail } }, "*");

        // Redireciona para o Dashboard
        setTimeout(() => {
          window.location.href = "/";
        }, 300);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha na autenticação.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <Card className="w-full max-w-md bg-slate-900/90 border-slate-800 backdrop-blur-xl shadow-2xl relative z-10">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-lg shadow-cyan-500/20 mb-2">
            <Sparkles className="size-6" />
          </div>
          <CardTitle className="text-2xl font-extrabold tracking-tight text-white">Aki Pro</CardTitle>
          <CardDescription className="text-slate-400 text-xs">
            Google Flow AI Creative Studio & Bridge
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <Tabs value={mode} onValueChange={(v) => setMode(v as "signin" | "signup")} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-slate-950 border border-slate-800 mb-6">
              <TabsTrigger value="signin" className="data-[state=active]:bg-cyan-500 data-[state=active]:text-black font-semibold text-xs">
                Entrar
              </TabsTrigger>
              <TabsTrigger value="signup" className="data-[state=active]:bg-cyan-500 data-[state=active]:text-black font-semibold text-xs">
                Criar Conta (1h Teste)
              </TabsTrigger>
            </TabsList>

            <form onSubmit={submit} className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-300 font-medium">Seu Nome</Label>
                  <div className="relative">
                    <Input
                      placeholder="Ex: João Silva"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-slate-950/80 border-slate-800 focus:border-cyan-500 text-white pl-9 h-11"
                    />
                    <UserPlus className="absolute left-3 top-3.5 size-4 text-slate-500" />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">E-mail</Label>
                <div className="relative">
                  <Input
                    type="email"
                    required
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-slate-950/80 border-slate-800 focus:border-cyan-500 text-white pl-9 h-11"
                  />
                  <Mail className="absolute left-3 top-3.5 size-4 text-slate-500" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">Senha</Label>
                <div className="relative">
                  <Input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-slate-950/80 border-slate-800 focus:border-cyan-500 text-white pl-9 h-11"
                  />
                  <Lock className="absolute left-3 top-3.5 size-4 text-slate-500" />
                </div>
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="w-full bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold h-11 mt-2 shadow-lg shadow-cyan-500/20"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin mr-2" />
                ) : (
                  <>
                    <span>{mode === "signin" ? "Acessar Plataforma" : "Iniciar Teste Grátis (1h)"}</span>
                    <ArrowRight className="size-4 ml-2" />
                  </>
                )}
              </Button>
            </form>
          </Tabs>

          <div className="mt-6 pt-4 border-t border-slate-800/80 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="size-3.5 text-cyan-400" />
              <span>Conexão Segura & Criptografia Ponta a Ponta</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
