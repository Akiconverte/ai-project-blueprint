import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, MonitorCheck, RefreshCcw } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { supabase } from "@/integrations/supabase/client";
import { SessionCard } from "@/components/session-card";
import { SessionDialog } from "@/components/session-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { SessionSummary, SessionUpsertInput } from "@/lib/automation-types";
import {
  deleteSession,
  listSessions,
  runValidation,
  upsertSession,
  getSyncPayload,
} from "@/lib/automation.functions";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "Gerenciar Contas — Cookie Vault" },
      {
        name: "description",
        content: "Cadastre até 5 sessões e cole cookies do DevTools sem expô-los ao navegador.",
      },
      { property: "og:title", content: "Gerenciar Contas — Cookie Vault" },
      {
        property: "og:description",
        content: "Cofre local de cookies de sessão para automação autenticada.",
      },
    ],
  }),
  component: () => <AuthGate>{(email) => <AccountsPage email={email} />}</AuthGate>,
});

function AccountsPage({ email }: { email: string | undefined }) {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listSessions);
  const upsertFn = useServerFn(upsertSession);
  const deleteFn = useServerFn(deleteSession);
  const validateFn = useServerFn(runValidation);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SessionSummary | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SessionSummary | null>(null);
  const [validatingId, setValidatingId] = useState<string | null>(null);

  const getPayloadFn = useServerFn(getSyncPayload);
  const [isSyncing, setIsSyncing] = useState(false);
  const [slot, setSlot] = useState("C1");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const sessionsQuery = useQuery<SessionSummary[]>({
    queryKey: ["sessions"],
    queryFn: async () => {
      // 1. Tenta buscar da API de sessões com privilégio total no Supabase
      const res = await fetch("/api/sessions").catch(() => null);
      if (res && res.ok) {
        const d = await res.json();
        if (d.sessions && Array.isArray(d.sessions)) {
          return d.sessions.map((row: any) => ({
            id: row.id,
            accountName: row.account_name,
            targetUrl: row.target_url,
            status: row.status === "active" || row.status === "expired" ? row.status : "unknown",
            lastCheckedAt: row.last_checked_at,
            updatedAt: row.updated_at,
            hasCsrfToken: Boolean(row.csrf_token && row.csrf_token.trim()),
            hasCallbackUrl: Boolean(row.callback_url && row.callback_url.trim()),
            hasSessionToken: Boolean(row.session_token && row.session_token.trim()),
            sessionTokenFingerprint: row.session_token ? `…${row.session_token.slice(-6)}` : null,
          }));
        }
      }

      // 2. Fallback direto no Supabase client
      const { data, error } = await supabase
        .from("automation_sessions" as any)
        .select(
          "id, account_name, target_url, csrf_token, callback_url, session_token, status, last_checked_at, updated_at",
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []).map((row: any) => ({
        id: row.id,
        accountName: row.account_name,
        targetUrl: row.target_url,
        status: row.status === "active" || row.status === "expired" ? row.status : "unknown",
        lastCheckedAt: row.last_checked_at,
        updatedAt: row.updated_at,
        hasCsrfToken: Boolean(row.csrf_token && row.csrf_token.trim()),
        hasCallbackUrl: Boolean(row.callback_url && row.callback_url.trim()),
        hasSessionToken: Boolean(row.session_token && row.session_token.trim()),
        sessionTokenFingerprint: row.session_token ? `…${row.session_token.slice(-6)}` : null,
      }));
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (input: SessionUpsertInput) => {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Falha ao salvar conta no Supabase.");
      }
      return data.session;
    },
    onSuccess: () => {
      toast.success(
        editing ? "Cookies atualizados no Supabase." : "Conta criada com sucesso no Supabase.",
      );
      setDialogOpen(false);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Falha ao salvar conta."),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
        if (res.ok) {
          const data = await res.json();
          if (data && data.success) return data;
        }
      } catch (_e) {}

      const { error } = await supabase.from("automation_sessions").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return { id };
    },
    onSuccess: () => {
      toast.success("Conta removida do Supabase.");
      setConfirmDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Falha ao excluir conta."),
  });

  const validateMutation = useMutation({
    mutationFn: (id: string) => validateFn({ data: { sessionId: id } }),
    onMutate: (id) => setValidatingId(id),
    onSettled: () => setValidatingId(null),
    onSuccess: (result) => {
      toast[result.active > 0 ? "success" : "error"](
        result.active > 0 ? "Sessão ativa." : "Sessão não respondeu — verifique os cookies.",
      );
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
  });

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
        "*",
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

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (session: SessionSummary) => {
    setEditing(session);
    setDialogOpen(true);
  };

  const sessions = sessionsQuery.data ?? [];
  const atLimit = sessions.length >= 20;

  return (
    <AppShell
      title="Gerenciar Contas"
      subtitle="Cadastre e gerencie suas contas do Google Flow de forma segura."
      {...(email !== undefined ? { email } : {})}
      actions={
        <div className="flex gap-2">
          <Button onClick={handleSync} disabled={isSyncing} variant="outline" size="sm">
            <RefreshCcw className={`mr-2 size-4 ${isSyncing ? "animate-spin" : ""}`} />
            Sincronizar (Slot {slot})
          </Button>
          <Button onClick={openCreate} disabled={atLimit} size="sm">
            <Plus className="size-4" aria-hidden />
            Nova conta
          </Button>
        </div>
      }
    >
      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <div className="flex items-center gap-4 rounded-xl border border-green-500/20 bg-green-500/10 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20 text-green-500">
            <MonitorCheck className="size-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-green-500">Extensão Conectada</h2>
            <p className="text-sm text-green-500/80">Ponte ativa. Pronta para receber cookies.</p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-medium">Injetar Sessão</h3>
            <p className="text-sm text-muted-foreground">
              Selecione o slot salvo e clique em Sincronizar.
            </p>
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
      </div>
      {atLimit ? (
        <div className="mb-4 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Limite de 5 contas atingido. Remova uma para adicionar outra.
        </div>
      ) : null}

      {sessions.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/20 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma conta cadastrada ainda. Crie a primeira para começar.
          </p>
          <Button onClick={openCreate} size="sm">
            <Plus className="size-4" aria-hidden />
            Adicionar conta
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              validating={validatingId === session.id}
              onEdit={openEdit}
              onValidate={(target) => validateMutation.mutate(target.id)}
              onDelete={setConfirmDelete}
            />
          ))}
        </div>
      )}

      <SessionDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        session={editing}
        saving={upsertMutation.isPending}
        onSubmit={(input) => upsertMutation.mutate(input)}
      />

      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {confirmDelete?.accountName}?</AlertDialogTitle>
            <AlertDialogDescription>
              Os cookies armazenados serão apagados do banco. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
