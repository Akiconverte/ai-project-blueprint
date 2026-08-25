import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Activity, PlayCircle, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { LogPanel } from "@/components/log-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LogEntry, SessionSummary } from "@/lib/automation-types";
import {
  clearLogs,
  listLogs,
  listSessions,
  runValidation,
} from "@/lib/automation.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Cookie Vault" },
      {
        name: "description",
        content:
          "Dispare validações e automações usando cookies de sessão armazenados apenas no backend.",
      },
      { property: "og:title", content: "Dashboard — Cookie Vault" },
      {
        property: "og:description",
        content: "Painel de controle de sessões autenticadas e logs de requisições.",
      },
    ],
  }),
  component: () => <AuthGate>{(email) => <Dashboard email={email} />}</AuthGate>,
});

function Dashboard({ email }: { email: string | undefined }) {
  const queryClient = useQueryClient();
  const sessionsFn = useServerFn(listSessions);
  const logsFn = useServerFn(listLogs);
  const validateFn = useServerFn(runValidation);
  const clearFn = useServerFn(clearLogs);

  const sessionsQuery = useQuery<SessionSummary[]>({
    queryKey: ["sessions"],
    queryFn: () => sessionsFn(),
  });
  const logsQuery = useQuery<LogEntry[]>({
    queryKey: ["logs"],
    queryFn: () => logsFn(),
    refetchInterval: 4000,
  });

  const validateAll = useMutation({
    mutationFn: () => validateFn({ data: { sessionId: null } }),
    onSuccess: (result) => {
      toast.success(`${result.active}/${result.checked} sessões ativas.`);
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Falha ao executar validação."),
  });

  const clearLogsMutation = useMutation({
    mutationFn: () => clearFn(),
    onSuccess: () => {
      toast.success("Logs limpos.");
      void queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
  });

  const sessions = sessionsQuery.data ?? [];
  const activeCount = sessions.filter((session) => session.status === "active").length;
  const expiredCount = sessions.filter((session) => session.status === "expired").length;

  return (
    <AppShell
      title="Dashboard"
      subtitle="Gerencie suas contas e lance o Google Flow Workspace com cookies sincronizados."
      {...(email !== undefined ? { email } : {})}
      actions={
        <div className="flex items-center gap-2">
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition-all"
            onClick={() => {
              window.postMessage({ type: "FLOWAKI_LAUNCH_FLOW" }, "*");
              setTimeout(() => {
                window.open("https://labs.google/fx/tools/flow", "_blank");
              }, 300);
            }}
          >
            <PlayCircle className="mr-2 size-4" aria-hidden />
            Abrir Flow Workspace
          </Button>
          <Button variant="outline" onClick={() => validateAll.mutate()} disabled={validateAll.isPending}>
            Validar todas
          </Button>
        </div>
      }
    >
      {/* Hero Card: Open Flow Workspace */}
      <Card className="mb-6 border-emerald-500/20 bg-gradient-to-r from-emerald-950/30 via-card/80 to-card border">
        <CardContent className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Extensão FlowAki Pronta
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Google Flow AI Workspace
            </h2>
            <p className="text-sm text-muted-foreground max-w-xl">
              Clique para abrir o Google Flow. A extensão interceptará a navegação, aplicará os cookies da sessão ativa e exibirá o painel orquestrado com créditos e slots de conta.
            </p>
          </div>
          <Button
            size="lg"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-950/50"
            onClick={() => {
              window.postMessage({ type: "FLOWAKI_LAUNCH_FLOW" }, "*");
              setTimeout(() => {
                window.open("https://labs.google/fx/tools/flow", "_blank");
              }, 300);
            }}
          >
            <PlayCircle className="mr-2 size-5" />
            Open Flow Workspace
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Contas cadastradas" value={sessions.length} hint="Limite de 5" />
        <StatCard label="Ativas" value={activeCount} hint="Última validação" tone="primary" />
        <StatCard label="Expiradas" value={expiredCount} hint="Precisa de cookies novos" tone="destructive" />
      </div>

      <Card className="mt-6 border-border/70 bg-card/60">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="font-display flex items-center gap-2 text-base">
              <Activity className="size-4 text-primary" aria-hidden />
              Log em tempo real
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Atualiza a cada 4 segundos. Somente resposta e status — nenhum cookie é exibido.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["logs"] })}
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Atualizar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => clearLogsMutation.mutate()}
              disabled={clearLogsMutation.isPending || (logsQuery.data?.length ?? 0) === 0}
            >
              <Trash2 className="size-3.5" aria-hidden />
              Limpar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <LogPanel entries={logsQuery.data ?? []} />
        </CardContent>
      </Card>
    </AppShell>
  );
}

type StatCardProps = {
  label: string;
  value: number;
  hint: string;
  tone?: "primary" | "destructive" | "default";
};

function StatCard({ label, value, hint, tone = "default" }: StatCardProps) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "destructive"
        ? "text-destructive"
        : "text-foreground";
  return (
    <Card className="border-border/70 bg-card/60">
      <CardContent className="pt-6">
        <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className={`font-display mt-2 text-3xl font-semibold ${toneClass}`}>{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
