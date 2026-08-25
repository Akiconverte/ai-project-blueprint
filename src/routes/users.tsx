import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Clock, User, Shield, Trash2, CalendarPlus, CheckCircle2, AlertCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { MASTER_ADMIN_EMAIL, isAdmin } from "@/lib/auth-helpers";

interface UserItem {
  id: string;
  name: string;
  email: string;
  planName: string;
  daysRemaining: number;
  timeDisplay: string;
  isExpired: boolean;
  isActive: boolean;
  role: string;
}

export const Route = createFileRoute("/users")({
  head: () => ({
    meta: [
      { title: "Gerenciar Usuários & Prazos — Aki Pro" },
      { name: "description", content: "Cadastre clientes e defina o tempo de acesso na extensão Aki Pro." },
    ],
  }),
  component: () => <AuthGate>{(email) => <UsersManagementPage email={email} />}</AuthGate>,
});

function UsersManagementPage({ email }: { email: string | undefined }) {
  const isMaster = isAdmin(email);
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [planName, setPlanName] = useState("Solo Pro");
  const [days, setDays] = useState(30);
  const [daysToAdd, setDaysToAdd] = useState(30);

  // Fetch users direto do Supabase client_users
  const usersQuery = useQuery<UserItem[]>({
    queryKey: ["admin-users"],
    queryFn: async () => {
      // 1. Tenta buscar direto da tabela client_users do Supabase
      const { data, error } = await supabase
        .from("client_users" as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        return (data as any[]).map((row) => {
          const expiresAtStr = row.expires_at || new Date(Date.now() + 30 * 86400000).toISOString();
          const diffMs = new Date(expiresAtStr).getTime() - Date.now();
          const days = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
          const hours = Math.max(0, Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)));
          const minutes = Math.max(0, Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000)));
          const isExpired = diffMs <= 0;

          return {
            id: row.id,
            name: row.name || "Cliente",
            email: row.email,
            planName: row.plan_name || "Solo Pro",
            daysRemaining: days,
            timeDisplay: isExpired ? "Expirado" : `${days}d ${hours}h ${minutes}m`,
            isExpired,
            isActive: row.is_active ?? true,
            role: row.role || "user",
          };
        });
      }

      // Fallback para API local
      const res = await fetch("/api/admin/users").catch(() => null);
      if (res && res.ok) {
        const d = await res.json();
        return d.users || [];
      }
      return [];
    },
  });

  // Create User Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; email: string; planName: string; days: number }) => {
      const expiresAt = new Date(Date.now() + payload.days * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await supabase.from("client_users" as any).insert({
        name: payload.name,
        email: payload.email.toLowerCase().trim(),
        plan_name: payload.planName,
        role: "user",
        expires_at: expiresAt,
        is_active: true,
      } as any);

      if (error) {
        // Fallback local API
        await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      return { success: true };
    },
    onSuccess: () => {
      toast.success("Usuário criado com sucesso!");
      setCreateOpen(false);
      setName("");
      setUserEmail("");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao criar usuário.");
    },
  });

  // Renew Days Mutation
  const renewMutation = useMutation({
    mutationFn: async ({ id, daysToAdd }: { id: string; daysToAdd: number }) => {
      const target = (usersQuery.data || []).find((u) => u.id === id);
      const baseTime = Date.now();
      const nextExpiresAt = new Date(baseTime + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

      await supabase
        .from("client_users" as any)
        .update({ expires_at: nextExpiresAt } as any)
        .eq("id", id);

      // Fallback local API
      await fetch(`/api/admin/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysToAdd }),
      }).catch(() => null);

      return { success: true };
    },
    onSuccess: () => {
      toast.success("Tempo de acesso renovado!");
      setRenewOpen(false);
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  // Delete User Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("client_users" as any).delete().eq("id", id);
      await fetch(`/api/admin/users/${id}`, { method: "DELETE" }).catch(() => null);
      return { success: true };
    },
    onSuccess: () => {
      toast.success("Usuário removido.");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail) return toast.error("Informe o e-mail.");
    createMutation.mutate({ name, email: userEmail, password, planName, days });
  };

  const handleRenew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    renewMutation.mutate({ id: selectedUser.id, daysToAdd });
  };

  const users = usersQuery.data || [];

  if (!isMaster) {
    return (
      <AppShell email={email}>
        <div className="max-w-md mx-auto my-12 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Acesso Restrito ao Administrador</h2>
          <p className="text-sm text-slate-400">
            Apenas o Administrador Master (<span className="text-cyan-400 font-mono">{MASTER_ADMIN_EMAIL}</span>) tem permissão para cadastrar e gerenciar contas de clientes.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell email={email}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Shield className="w-6 h-6 text-cyan-400" /> Gerenciamento de Usuários
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Painel de Administrador: Crie acessos de clientes e controle o tempo de expiração na extensão.
            </p>
          </div>
          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Novo Cliente
          </Button>
        </div>

        {/* Lista de Usuários */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-slate-900/70 border border-slate-800 hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between backdrop-blur-sm transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center font-bold text-cyan-400 text-sm">
                      {u.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-base leading-tight">{u.name}</h3>
                      <p className="text-xs text-cyan-400/90 font-mono mt-0.5">{u.email}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full ${
                      u.isExpired
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    }`}
                  >
                    {u.isExpired ? "Expirado" : "Ativo"}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">Plano</span>
                    <span className="text-slate-200 font-medium">{u.planName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tempo Restante</span>
                    <span
                      className={`font-mono font-medium flex items-center gap-1 ${
                        u.isExpired ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {u.timeDisplay}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedUser(u);
                    setRenewOpen(true);
                  }}
                  className="border-slate-700 hover:bg-slate-800 text-xs text-slate-300"
                >
                  <CalendarPlus className="w-3.5 h-3.5 mr-1 text-cyan-400" /> Renovar Dias
                </Button>
                {u.role !== "admin" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Remover o acesso de ${u.email}?`)) {
                        deleteMutation.mutate(u.id);
                      }
                    }}
                    className="text-slate-400 hover:text-rose-400 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Criar Cliente */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Acesso de Cliente</DialogTitle>
            <DialogDescription className="text-slate-400">
              Cadastre o cliente e defina a quantidade de dias que ele poderá usar o Google Flow.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Nome do Cliente</Label>
              <Input
                placeholder="Ex: Maicon Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-950 border-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">E-mail do Cliente</Label>
              <Input
                type="email"
                placeholder="cliente@gmail.com"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="bg-slate-950 border-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Plano</Label>
                <Input
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="bg-slate-950 border-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Dias de Acesso</Label>
                <Input
                  type="number"
                  min="1"
                  max="365"
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="bg-slate-950 border-slate-800 font-mono"
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
              >
                {createMutation.isPending ? "Criando..." : "Salvar Cliente"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Renovar Dias */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Renovar Dias de Acesso</DialogTitle>
            <DialogDescription className="text-slate-400">
              Adicione mais dias de validade para {selectedUser?.name} ({selectedUser?.email}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRenew} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Adicionar Dias de Acesso</Label>
              <Input
                type="number"
                min="1"
                max="365"
                value={daysToAdd}
                onChange={(e) => setDaysToAdd(Number(e.target.value))}
                className="bg-slate-950 border-slate-800 font-mono text-base"
                required
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRenewOpen(false)}
                className="text-slate-400"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={renewMutation.isPending}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
              >
                {renewMutation.isPending ? "Renovando..." : "Confirmar Renovação"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
