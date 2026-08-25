import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Clock, User, Shield, Trash2, CalendarPlus, CheckCircle2, AlertCircle, Zap } from "lucide-react";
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
import { supabase } from "@/integrations/supabase/client";
import { MASTER_ADMIN_EMAIL, isAdmin } from "@/lib/auth-helpers";

interface UserItem {
  id: string;
  name: string;
  email: string;
  planName: string;
  timeDisplay: string;
  isExpired: boolean;
  isActive: boolean;
  role: string;
  expiresAt: string;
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

  // Form states - Default: 1 Hora (Teste Gratuito)
  const [name, setName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [planName, setPlanName] = useState("Solo Pro");
  const [durationValue, setDurationValue] = useState(1);
  const [durationUnit, setDurationUnit] = useState<"hours" | "days">("hours");

  // Renew states
  const [renewValue, setRenewValue] = useState(30);
  const [renewUnit, setRenewUnit] = useState<"hours" | "days">("days");

  // Fetch users direto do Supabase client_users
  const usersQuery = useQuery<UserItem[]>({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_users" as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        return (data as any[]).map((row) => {
          const isUserAdmin = row.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
          if (isUserAdmin) {
            return {
              id: row.id,
              name: "Administrador Master",
              email: row.email,
              planName: "Master Lifetime",
              timeDisplay: "Vitalício",
              isExpired: false,
              isActive: true,
              role: "admin",
              expiresAt: row.expires_at,
            };
          }

          const expiresAtStr = row.expires_at || new Date(Date.now() + 3600000).toISOString();
          const diffMs = new Date(expiresAtStr).getTime() - Date.now();
          const isExpired = diffMs <= 0;

          let display = "Expirado";
          if (!isExpired) {
            const totalHours = Math.floor(diffMs / 3600000);
            const days = Math.floor(totalHours / 24);
            const hours = totalHours % 24;
            const minutes = Math.floor((diffMs % 3600000) / 60000);

            if (days > 0) {
              display = `${days}d ${hours}h ${minutes}m`;
            } else if (hours > 0) {
              display = `${hours}h ${minutes}m`;
            } else {
              display = `${minutes}m`;
            }
          }

          return {
            id: row.id,
            name: row.name || "Cliente",
            email: row.email,
            planName: row.plan_name || "Solo Pro",
            timeDisplay: display,
            isExpired,
            isActive: row.is_active ?? true,
            role: row.role || "user",
            expiresAt: row.expires_at,
          };
        });
      }
      return [];
    },
  });

  // Create User Mutation (Padrão 1 hora de teste se não alterado)
  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; email: string; planName: string; value: number; unit: "hours" | "days" }) => {
      const ms = payload.unit === "hours" ? payload.value * 3600000 : payload.value * 86400000;
      const expiresAt = new Date(Date.now() + ms).toISOString();

      const { error } = await supabase.from("client_users" as any).insert({
        name: payload.name,
        email: payload.email.toLowerCase().trim(),
        plan_name: payload.planName,
        role: "user",
        expires_at: expiresAt,
        is_active: true,
      } as any);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast.success("Cliente cadastrado com sucesso!");
      setCreateOpen(false);
      setName("");
      setUserEmail("");
      setDurationValue(1);
      setDurationUnit("hours");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao criar usuário.");
    },
  });

  // Renew Time Mutation
  const renewMutation = useMutation({
    mutationFn: async ({ id, value, unit }: { id: string; value: number; unit: "hours" | "days" }) => {
      const target = (usersQuery.data || []).find((u) => u.id === id);
      const baseTime = (target && !target.isExpired && target.expiresAt)
        ? new Date(target.expiresAt).getTime()
        : Date.now();

      const ms = unit === "hours" ? value * 3600000 : value * 86400000;
      const nextExpiresAt = new Date(baseTime + ms).toISOString();

      const { error } = await supabase
        .from("client_users" as any)
        .update({ expires_at: nextExpiresAt } as any)
        .eq("id", id);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast.success("Tempo de acesso renovado!");
      setRenewOpen(false);
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao renovar tempo.");
    },
  });

  // Delete User Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("client_users" as any).delete().eq("id", id);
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
    createMutation.mutate({ name, email: userEmail, planName, value: durationValue, unit: durationUnit });
  };

  const handleRenew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    renewMutation.mutate({ id: selectedUser.id, value: renewValue, unit: renewUnit });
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
              Controle de acessos e tempo de validade dos clientes na extensão Aki Pro.
            </p>
          </div>
          <Button
            onClick={() => {
              setDurationValue(1);
              setDurationUnit("hours");
              setCreateOpen(true);
            }}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Novo Cliente (1h Teste Padrão)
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
                      <h3 className="font-semibold text-white text-base leading-tight flex items-center gap-1.5">
                        {u.name}
                        {u.role === "admin" && (
                          <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] px-1.5 py-0.5 rounded font-bold">ADMIN</span>
                        )}
                      </h3>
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
                    <span className="text-slate-500 uppercase font-semibold text-[10px] block">Plano</span>
                    <span className="text-slate-200 font-medium">{u.planName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase font-semibold text-[10px] block">Tempo Restante</span>
                    <span className={`font-mono font-semibold ${u.isExpired ? "text-rose-400" : "text-cyan-400"}`}>
                      {u.timeDisplay}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ações */}
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                {u.role !== "admin" && (
                  <Button
                    onClick={() => {
                      setSelectedUser(u);
                      setRenewValue(30);
                      setRenewUnit("days");
                      setRenewOpen(true);
                    }}
                    variant="outline"
                    size="sm"
                    className="flex-1 bg-slate-800/60 border-slate-700 hover:bg-cyan-500/10 hover:border-cyan-500/40 text-cyan-300 text-xs"
                  >
                    <Clock className="w-3.5 h-3.5 mr-1.5" /> Ajustar Tempo
                  </Button>
                )}
                {u.role !== "admin" && (
                  <Button
                    onClick={() => {
                      if (confirm(`Remover o acesso de ${u.name}?`)) {
                        deleteMutation.mutate(u.id);
                      }
                    }}
                    variant="ghost"
                    size="sm"
                    className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 px-2.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Criar Cliente com 1 Hora Teste Padrão */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Acesso de Cliente</DialogTitle>
            <DialogDescription className="text-slate-400">
              Novas contas iniciam por padrão com <strong>1 Hora de Teste Gratuito</strong> ou o tempo que você definir.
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

            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Plano</Label>
              <Input
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="bg-slate-950 border-slate-800"
              />
            </div>

            {/* Presets Rápidos de Tempo */}
            <div className="space-y-2">
              <Label className="text-xs text-slate-300">Tempo de Acesso</Label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setDurationValue(1); setDurationUnit("hours"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 1 && durationUnit === "hours"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  ⚡ 1 Hora (Teste)
                </button>
                <button
                  type="button"
                  onClick={() => { setDurationValue(24); setDurationUnit("hours"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 24 && durationUnit === "hours"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🕒 24 Horas
                </button>
                <button
                  type="button"
                  onClick={() => { setDurationValue(7); setDurationUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 7 && durationUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📅 7 Dias
                </button>
                <button
                  type="button"
                  onClick={() => { setDurationValue(30); setDurationUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 30 && durationUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  💎 30 Dias (1 Mês)
                </button>
                <button
                  type="button"
                  onClick={() => { setDurationValue(60); setDurationUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 60 && durationUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🚀 60 Dias
                </button>
                <button
                  type="button"
                  onClick={() => { setDurationValue(365); setDurationUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    durationValue === 365 && durationUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  👑 1 Ano
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                <Input
                  type="number"
                  min="1"
                  value={durationValue}
                  onChange={(e) => setDurationValue(Number(e.target.value))}
                  className="bg-slate-950 border-slate-800 font-mono w-2/3"
                  required
                />
                <select
                  value={durationUnit}
                  onChange={(e) => setDurationUnit(e.target.value as "hours" | "days")}
                  className="bg-slate-950 border border-slate-800 text-white rounded-md px-3 text-xs w-1/3 outline-none"
                >
                  <option value="hours">Horas</option>
                  <option value="days">Dias</option>
                </select>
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

      {/* Modal Ajustar / Renovar Tempo */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajustar Tempo de Acesso</DialogTitle>
            <DialogDescription className="text-slate-400">
              Defina o tempo adicional de validade para {selectedUser?.name} ({selectedUser?.email}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRenew} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs text-slate-300">Escolha o Prazo</Label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setRenewValue(1); setRenewUnit("hours"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 1 && renewUnit === "hours"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  ⚡ 1 Hora
                </button>
                <button
                  type="button"
                  onClick={() => { setRenewValue(24); setRenewUnit("hours"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 24 && renewUnit === "hours"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  🕒 24 Horas
                </button>
                <button
                  type="button"
                  onClick={() => { setRenewValue(7); setRenewUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 7 && renewUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  📅 7 Dias
                </button>
                <button
                  type="button"
                  onClick={() => { setRenewValue(30); setRenewUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 30 && renewUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  💎 30 Dias
                </button>
                <button
                  type="button"
                  onClick={() => { setRenewValue(60); setRenewUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 60 && renewUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  🚀 60 Dias
                </button>
                <button
                  type="button"
                  onClick={() => { setRenewValue(365); setRenewUnit("days"); }}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-all ${
                    renewValue === 365 && renewUnit === "days"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  👑 1 Ano
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                <Input
                  type="number"
                  min="1"
                  value={renewValue}
                  onChange={(e) => setRenewValue(Number(e.target.value))}
                  className="bg-slate-950 border-slate-800 font-mono w-2/3"
                  required
                />
                <select
                  value={renewUnit}
                  onChange={(e) => setRenewUnit(e.target.value as "hours" | "days")}
                  className="bg-slate-950 border border-slate-800 text-white rounded-md px-3 text-xs w-1/3 outline-none"
                >
                  <option value="hours">Horas</option>
                  <option value="days">Dias</option>
                </select>
              </div>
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
                {renewMutation.isPending ? "Salvando..." : "Confirmar Alteração"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
