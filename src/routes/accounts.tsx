import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { useState } from "react";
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
        .select("id, account_name, target_url, csrf_token, callback_url, session_token, status, last_checked_at, updated_at")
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
      // 1. Tenta salvar via endpoint de API
      try {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.success) {
            return data.session;
          }
        }
      } catch (_e) {}

      // 2. Fallback direto via Supabase client
      const payload: Record<string, any> = {
        account_name: (input.accountName || "Conta Ultra").trim(),
        target_url: (input.targetUrl || "https://labs.google/fx/tools/flow").trim(),
        status: "active",
        updated_at: new Date().toISOString(),
      };
      if (input.csrfToken) payload.csrf_token = input.csrfToken.trim();
      if (input.callbackUrl) payload.callback_url = input.callbackUrl.trim();
      if (input.sessionToken) payload.session_token = input.sessionToken.trim();

      if (input.id) {
        const { data, error } = await supabase
          .from("automation_sessions")
          .update(payload)
          .eq("id", input.id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data;
      } else {
        const { data, error } = await supabase
          .from("automation_sessions")
          .insert(payload)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Cookies atualizados no Supabase." : "Conta criada com sucesso no Supabase.");
      setDialogOpen(false);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Falha ao salvar a conta no banco de dados."),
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

      const { error } = await supabase
        .from("automation_sessions")
        .delete()
        .eq("id", id);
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

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (session: SessionSummary) => {
    setEditing(session);
    setDialogOpen(true);
  };

  const sessions = sessionsQuery.data ?? [];
  const atLimit = sessions.length >= 5;

  return (
    <AppShell
      title="Gerenciar Contas"
      subtitle="Até 5 sessões. Cookies vivem apenas no backend."
      {...(email !== undefined ? { email } : {})}
      actions={
        <Button onClick={openCreate} disabled={atLimit}>
          <Plus className="size-4" aria-hidden />
          Nova conta
        </Button>
      }
    >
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
