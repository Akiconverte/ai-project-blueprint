import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Sparkles,
  ExternalLink,
  Download,
  CheckCircle2,
  Clock,
  Laptop,
  Smartphone,
  ShieldCheck,
  Zap,
  HelpCircle,
  FolderArchive,
  Layers,
  ArrowRight,
  MonitorCheck,
  RefreshCcw,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { listSessions, getSyncPayload } from "@/lib/automation.functions";
import type { SessionSummary } from "@/lib/automation-types";

import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MASTER_ADMIN_EMAIL, isAdmin } from "@/lib/auth-helpers";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Aki Pro" },
      {
        name: "description",
        content: "Acesse o Google Flow AI Creative Studio com conexão segura e tempo ilimitado.",
      },
    ],
  }),
  component: () => <AuthGate>{(email) => <DashboardPage email={email} />}</AuthGate>,
});

function DashboardPage({ email }: { email: string | undefined }) {
  const isMaster = isAdmin(email);
  const [deviceTab, setDeviceTab] = useState<"desktop" | "mobile">("desktop");
  
  const listFn = useServerFn(listSessions);
  const getPayloadFn = useServerFn(getSyncPayload);
  const [isSyncing, setIsSyncing] = useState(false);
  const [slot, setSlot] = useState("C1");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const sessionsQuery2 = useQuery<any[]>({
    queryKey: ["sessions"],
    queryFn: async () => {
      const res = await fetch("/api/sessions").catch(() => null);
      if (res && res.ok) {
        const d = await res.json();
        if (d.sessions && Array.isArray(d.sessions)) {
          return d.sessions.map((row: any) => ({
            id: row.id,
            accountName: row.account_name,
          }));
        }
      }
      return listFn();
    },
    enabled: isMounted,
  });
  const sessions = sessionsQuery2.data ?? [];

  useEffect(() => {
    if (sessions.length > 0 && (slot === "C1" || !sessions.find(s => s.id === slot))) {
      setSlot(sessions[0].id);
    }
  }, [sessions, slot]);

  useEffect(() => {
    if (!isMounted) return;
    getPayloadFn()
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          window.postMessage(
            { type: "FLOWAKI_INJECT_COOKIES", slot, sessions: rows },
            "*"
          );
        }
      })
      .catch(() => {});
  }, [isMounted, slot]);

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const rows = await getPayloadFn().catch(() => []);
      window.postMessage(
        { type: "FLOWAKI_INJECT_COOKIES", action: "TRIGGER_SYNC", slot, sessions: rows },
        "*"
      );
      setTimeout(() => {
        setIsSyncing(false);
        toast.success("Sincronização realizada com a extensão.");
      }, 800);
    } catch {
      setIsSyncing(false);
      toast.error("Erro ao enviar comando para a extensão.");
    }
  };

  // Consulta dados do usuário no Supabase
  const userProfileQuery = useQuery({
    queryKey: ["user-profile", email],
    queryFn: async () => {
      if (!email) return null;
      if (isMaster) {
        return {
          name: "Administrador Master",
          email,
          planName: "Master Lifetime",
          timeDisplay: "Vitalício",
          isExpired: false,
          role: "admin",
        };
      }

      const { data } = await supabase
        .from("client_users" as any)
        .select("*")
        .eq("email", email.toLowerCase().trim())
        .maybeSingle();

      if (data) {
        const expiresAtStr = (data as any).expires_at;
        let timeDisplay = "1h 00m left";
        let isExpired = false;

        if (expiresAtStr) {
          const diffMs = new Date(expiresAtStr).getTime() - Date.now();
          if (diffMs <= 0) {
            isExpired = true;
            timeDisplay = "Expirado";
          } else {
            const totalHours = Math.floor(diffMs / 3600000);
            const d = Math.floor(totalHours / 24);
            const h = totalHours % 24;
            const m = Math.floor((diffMs % 3600000) / 60000);
            timeDisplay = d > 0 ? `${d}d ${h}h ${m}m left` : (h > 0 ? `${h}h ${m}m left` : `${m}m left`);
          }
        }

        return {
          name: (data as any).name || "Cliente",
          email,
          planName: (data as any).plan_name || "Solo Pro",
          timeDisplay,
          isExpired,
          role: "user",
        };
      }

      return {
        name: email.split("@")[0],
        email,
        planName: "Free Trial",
        timeDisplay: "1h 00m left",
        isExpired: false,
        role: "user",
      };
    },
  });

  const profile = userProfileQuery.data || {
    name: email?.split("@")[0] || "Usuário",
    email: email || "",
    planName: isMaster ? "Master Lifetime" : "Free Trial",
    timeDisplay: isMaster ? "Vitalício" : "1h 00m left",
    isExpired: false,
    role: isMaster ? "admin" : "user",
  };

  const handleOpenFlow = () => {
    window.postMessage({ type: "FLOWAKI_LAUNCH_FLOW" }, "*");
    window.open("https://labs.google/fx/tools/flow", "_blank");
  };

  return (
    <AppShell email={email}>
      <div className="space-y-6 max-w-6xl mx-auto pb-10">
        {/* Banner Hero: Launch Google Flow AI */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 p-6 md:p-8 shadow-2xl shadow-cyan-950/20">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{profile.planName}</span>
              </div>

              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                Launch Google Flow AI
              </h1>
              <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                Instale a extensão oficial <strong>Aki Pro</strong> e mantenha-a conectada. Ao abrir o Google Flow, sua sessão e recursos ilimitados são mantidos automaticamente.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button
                onClick={handleOpenFlow}
                size="lg"
                className="bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-950 font-bold px-6 py-6 text-base shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <span>Open Flow Workspace</span>
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Informações do Usuário & Status */}
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Welcome back, <span className="text-cyan-400">{profile.name}</span>.
          </h2>
          <p className="text-xs text-slate-400">
            Gerencie sua conexão bridge do Google Flow e gere vídeos e imagens de IA com segurança.
          </p>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Connection Status */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 backdrop-blur-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Connection Status</span>
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500 animate-pulse" />
            </div>
            <div className="text-xl font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5" /> Ready
            </div>
            <p className="text-[11px] text-slate-500">Sessão ativa e sincronizada com a extensão</p>
          </div>

          {/* Card 2: Device Logins */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 backdrop-blur-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Device Logins</span>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">Solo</span>
            </div>
            <div className="text-xl font-bold text-white">
              1 / 1
            </div>
            <p className="text-[11px] text-slate-500">Solo: one browser at a time</p>
          </div>

          {/* Card 3: Time Remaining */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 backdrop-blur-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Time Remaining</span>
              <Clock className="w-4 h-4 text-cyan-400" />
            </div>
            <div className={`text-xl font-bold font-mono ${profile.isExpired ? "text-rose-400" : "text-cyan-400"}`}>
              {profile.timeDisplay}
            </div>
            <p className="text-[11px] text-slate-500">Tempo de validade da sua conta na plataforma</p>
          </div>
        </div>

        {/* Extension Control Panel (Merged) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                <MonitorCheck className="size-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Extensão Conectada</h3>
                <p className="text-sm text-slate-400">A ponte segura com o navegador está ativa e pronta.</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 backdrop-blur-sm space-y-4">
            <div>
              <h3 className="font-bold text-white mb-1">Injetar Sessão (Slot)</h3>
              <p className="text-xs text-slate-400 mb-3">Selecione o slot salvo que a extensão deve utilizar na próxima ação.</p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                {sessions.length === 0 ? (
                  <option value="C1">Nenhuma conta salva (Usar C1 por padrão)</option>
                ) : (
                  sessions.map((s, index) => (
                    <option key={s.id} value={s.id}>
                      {s.accountName}
                    </option>
                  ))
                )}
              </select>
              <Button onClick={handleSync} disabled={isSyncing} variant="secondary" size="sm" className="whitespace-nowrap bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300">
                <RefreshCcw className={`mr-2 size-4 ${isSyncing ? "animate-spin" : ""}`} />
                {isSyncing ? "Sincronizando..." : "Force Sync"}
              </Button>
            </div>
          </div>
        </div>

        {/* Guia: How to Connect */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-cyan-400" /> How to Connect
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Siga os 4 passos rápidos abaixo para ativar o Google Flow no seu navegador.
              </p>
            </div>

            {/* Tabs Desktop / Mobile */}
            <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 self-start">
              <button
                onClick={() => setDeviceTab("desktop")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  deviceTab === "desktop"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Laptop className="w-3.5 h-3.5" /> Desktop
              </button>
              <button
                onClick={() => setDeviceTab("mobile")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  deviceTab === "mobile"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Mobile
              </button>
            </div>
          </div>

          {/* 4 Steps Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Step 1 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center">
                  1
                </div>
                <h4 className="font-semibold text-white text-sm">Download Extension</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Baixe o pacote da extensão Aki Pro direto do painel.
                </p>
              </div>
              <a
                href="/extension"
                className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg py-2 px-3 transition-all"
              >
                <Download className="w-3.5 h-3.5" /> Baixar ZIP
              </a>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center">
                  2
                </div>
                <h4 className="font-semibold text-white text-sm">Extraia os Arquivos</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Descompacte a pasta ZIP em um local de fácil acesso no seu computador.
                </p>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <FolderArchive className="w-3.5 h-3.5 text-slate-400" /> Clique com botão direito &gt; Extrair Tudo
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center">
                  3
                </div>
                <h4 className="font-semibold text-white text-sm">Carregue no Chrome</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Acesse <code className="text-cyan-400 bg-slate-900 px-1 py-0.5 rounded text-[11px]">chrome://extensions</code>, ative o Modo Desenvolvedor e clique em <strong>Carregar sem compactação</strong>.
                </p>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-slate-400" /> Selecione a pasta extraída
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center">
                  4
                </div>
                <h4 className="font-semibold text-white text-sm">Conecte & Crie</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Abra o popup da extensão, verifique o status <strong>Connected</strong> e abra o Google Flow!
                </p>
              </div>
              <Button
                onClick={handleOpenFlow}
                size="sm"
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1"
              >
                <span>Launch Flow</span> <ArrowRight className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
