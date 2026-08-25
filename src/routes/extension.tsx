import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCcw, MonitorCheck } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { Button } from "@/components/ui/button";
import { listSessions, getSyncPayload } from "@/lib/automation.functions";
import type { SessionSummary } from "@/lib/automation-types";

export const Route = createFileRoute("/extension")({
  head: () => ({
    meta: [{ title: "Painel da Extensão — Cookie Vault" }],
  }),
  component: () => <AuthGate>{(email) => <ExtensionPage email={email} />}</AuthGate>,
});

function ExtensionPage({ email }: { email: string | undefined }) {
  const listFn = useServerFn(listSessions);
  const getPayloadFn = useServerFn(getSyncPayload);
  const [isSyncing, setIsSyncing] = useState(false);
  const [slot, setSlot] = useState("C1");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const sessionsQuery = useQuery<SessionSummary[]>({
    queryKey: ["sessions"],
    queryFn: () => listFn(),
    enabled: isMounted,
  });

  const sessions = sessionsQuery.data ?? [];

  // Auto-sync credentials with extension when page opens
  useEffect(() => {
    if (!isMounted) return;
    getPayloadFn()
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          window.postMessage(
            {
              type: "FLOWAKI_INJECT_COOKIES",
              slot,
              sessions: rows,
            },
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
        {
          type: "FLOWAKI_INJECT_COOKIES",
          action: "TRIGGER_SYNC",
          slot,
          sessions: rows,
        },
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

  if (!isMounted) {
    return (
      <AppShell title="Painel da Extensão" subtitle="Carregando..." {...(email !== undefined ? { email } : {})}>
        <div className="flex h-40 items-center justify-center text-muted-foreground">Carregando painel...</div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Painel da Extensão"
      subtitle="Controle a extensão conectada diretamente por aqui."
      {...(email !== undefined ? { email } : {})}
      actions={
        <Button onClick={handleSync} disabled={isSyncing} variant="outline" size="sm">
          <RefreshCcw className={`mr-2 size-4 ${isSyncing ? "animate-spin" : ""}`} />
          Sincronizar
        </Button>
      }
    >
      <div className="mx-auto max-w-xl space-y-6">

        {/* Status Card */}
        <div className="flex items-center gap-4 rounded-xl border border-green-500/20 bg-green-500/10 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20 text-green-500">
            <MonitorCheck className="size-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-green-500">Conectado</h2>
            <p className="text-sm text-green-500/80">A ponte com a extensão do navegador está ativa.</p>
          </div>
        </div>

        {/* Profile Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-lg font-bold text-primary">
                {email ? email.substring(0, 2).toUpperCase() : "U"}
              </div>
              <div>
                <p className="font-medium text-card-foreground">Workspace Member</p>
                <p className="text-sm text-muted-foreground">{email || "Usuário"}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Plano Ativo</p>
              <p className="text-xs text-muted-foreground">Trial (10 min)</p>
            </div>
          </div>
        </div>

        {/* Sessions Slot Selector */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-medium">Injetar Sessão (Slot)</h3>
            <p className="text-sm text-muted-foreground">Selecione o slot salvo que a extensão deve utilizar na próxima ação.</p>
          </div>
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:ring-2 focus:ring-ring focus:outline-none"
          >
            {sessions.length === 0 ? (
              <option value="C1">Nenhuma conta salva (Usar C1 por padrão)</option>
            ) : (
              sessions.map((s, index) => (
                <option key={s.id} value={`C${index + 1}`}>
                  {s.accountName} (Slot C{index + 1})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="default" onClick={handleSync} disabled={isSyncing} className="w-full sm:w-auto">
            {isSyncing ? "Sincronizando..." : "Force Sync Now"}
          </Button>
        </div>

      </div>
    </AppShell>
  );
}
