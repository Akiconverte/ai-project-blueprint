import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles, Loader2, ShieldCheck, ArrowRight, Lock, Mail } from "lucide-react";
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
        const { error, data } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;

        // Cria registro com 1h de teste na tabela client_users se ainda não existir
        try {
          const expiresAt = new Date(Date.now() + 3600000).toISOString();
          await supabase.from("client_users" as any).insert({
            name: cleanEmail.split("@")[0],
            email: cleanEmail,
            plan_name: "Free Trial (1h)",
            role: "user",
            expires_at: expiresAt,
            is_active: true,
          } as any);
        } catch (_e) {}

        toast.success("Conta criada com sucesso! Faça login para continuar.");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            throw new Error("E-mail ou senha incorretos. Verifique suas credenciais.");
          }
          throw error;
        }

        toast.success("Login realizado com sucesso!");

        // Notifica ponte da extensão
        window.postMessage({ type: "AKI_AUTH_CHANGED", detail: { isLoggedIn: true, email: cleanEmail } }, "*");

        // Redirecionamento garantido para o Dashboard
        setTimeout(() => {
          window.location.href = "/";
        }, 400);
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
            Acesse o Google Flow AI Creative Studio com sua conta oficial.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <Tabs value={mode} onValueChange={(value) => setMode(value as "signin" | "signup")}>
            <TabsList className="grid w-full grid-cols-2 bg-slate-950 border border-slate-800 p-1">
              <TabsTrigger
                value="signin"
                className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 font-semibold text-xs"
              >
                Entrar
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 font-semibold text-xs"
              >
                Criar Conta (1h Teste)
              </TabsTrigger>
            </TabsList>

            <TabsContent value={mode} className="mt-5">
              <form onSubmit={submit} className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="email" className="text-xs text-slate-300 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-cyan-400" /> E-mail
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seuemail@gmail.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    autoComplete="email"
                    disabled={busy}
                    className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:border-cyan-500"
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="password" className="text-xs text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" /> Senha
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    disabled={busy}
                    className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:border-cyan-500"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-950 font-bold py-5 text-sm shadow-lg shadow-cyan-500/25 mt-2"
                >
                  {busy ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" /> Processando...
                    </>
                  ) : mode === "signin" ? (
                    <span className="flex items-center justify-center gap-1.5">
                      Entrar no Workspace <ArrowRight className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1.5">
                      Criar Conta & Iniciar Teste <Sparkles className="w-4 h-4" />
                    </span>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Conexão criptografada de ponta a ponta</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
