import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Plus,
  Clock,
  User,
  Shield,
  Trash2,
  CalendarPlus,
  CheckCircle2,
  AlertCircle,
  Zap,
  Lock,
  Unlock,
  KeyRound,
  ShieldAlert,
  Search,
} from "lucide-react";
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
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);

  // Form states - Default: 1 Hora de Teste
  const [name, setName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [planName, setPlanName] = useState("Solo Pro");
  const [durationValue, setDurationValue] = useState(1);
  const [durationUnit, setDurationUnit] = useState<"minutes" | "hours" | "days" | "months">("hours");

  // Renew states
  const [renewValue, setRenewValue] = useState(30);
  const [renewUnit, setRenewUnit] = useState<"minutes" | "hours" | "days" | "months">("days");

  // Fetch users via API server-side (usa service key que bypassa RLS)
  const usersQuery = useQuery<UserItem[]>({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const resp = await fetch("/api/admin/users/list");
      const result = await resp.json();
      if (!result.success || !Array.isArray(result.users)) return [];

      return result.users.map((row: any) => {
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
        const isActive = row.is_active !== false;

        let display = "Expirado";
        if (!isActive) {
          display = "Bloqueado";
        } else if (!isExpired) {
          const totalMins = Math.floor(diffMs / 60000);
          const days = Math.floor(totalMins / 1440);
          const hours = Math.floor((totalMins % 1440) / 60);
          const mins = totalMins % 60;
          display = days > 0 ? `${days}d ${hours}h ${mins}m` : (hours > 0 ? `${hours}h ${mins}m` : `${mins}m`);
        }

        return {
          id: row.id,
          name: row.name || "Cliente",
          email: row.email,
          planName: row.plan_name || "Solo Pro",
          timeDisplay: display,
          isExpired,
          isActive,
          role: row.role || "user",
          expiresAt: expiresAtStr,
        };
      });
    },
  });

  // Create User Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: {
      name: string;
      email: string;
      password: string;
      planName: string;
      value: number;
      unit: "minutes" | "hours" | "days" | "months";
    }) => {
      const resp = await fetch("/api/admin/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!data.success) throw new Error(data.error || "Erro ao cadastrar usuário.");
      return data;
    },
    onSuccess: () => {
      toast.success("Cliente cadastrado com sucesso!");
      setCreateOpen(false);
      setName("");
      setUserEmail("");
      setPassword("123456");
      setDurationValue(1);
      setDurationUnit("hours");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao criar usuário.");
    },
  });

  // Toggle Block/Unblock Mutation
  const toggleBlockMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const resp = await fetch("/api/admin/users/toggle-block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, is_active: isActive }),
      });
      const data = await resp.json();
      if (!data.success) throw new Error(data.error || "Erro ao alterar status.");
      return data;
    },
    onSuccess: (_, vars) => {
      toast.success(vars.isActive ? "Usuário desbloqueado com sucesso!" : "Usuário bloqueado imediatamente!");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar status do usuário.");
    },
  });

  // Renew Time Mutation
  const renewMutation = useMutation({
    mutationFn: async ({
      id,
      value,
      unit,
    }: {
      id: string;
      value: number;
      unit: "minutes" | "hours" | "days" | "months";
    }) => {
      const resp = await fetch("/api/admin/users/renew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, value, unit }),
      });
      const data = await resp.json();
      if (!data.success) throw new Error(data.error || "Erro ao renovar tempo.");
      return data;
    },
    onSuccess: () => {
      toast.success("Tempo de acesso renovado e ativado!");
      setRenewOpen(false);
      setSelectedUser(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao renovar tempo.");
    },
  });

  // Delete User Mutation — via API server-side com service key (bypassa RLS)
  const deleteMutation = useMutation({
    mutationFn: async ({ id, email: userEmail }: { id: string; email: string }) => {
      const resp = await fetch("/api/admin/users/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, email: userEmail }),
      });
      const data = await resp.json();
      if (!data.success) throw new Error(data.error || "Erro ao excluir usuário.");
      return data;
    },
    onSuccess: () => {
      toast.success("Usuário removido com sucesso do banco de dados.");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir usuário.");
    },
  });

  const users = (usersQuery.data || []).filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell email={email} title="Gerenciar Usuários & Prazos">
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800 backdrop-blur-xl">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-white">Controle de Usuários & Prazos</h1>
              <span className="bg-cyan-500/10 text-cyan-400 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-cyan-500/20">
                Admin Master
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Cadastre clientes com senha, defina prazos flexíveis (minutos, horas, dias ou meses) e bloqueie acessos em tempo real.
            </p>
          </div>

          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold gap-2 shadow-lg shadow-cyan-500/20"
          >
            <Plus className="size-4" />
            <span>Cadastrar Cliente</span>
          </Button>
        </div>

        {/* Search & Stats */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-3 size-4 text-slate-500" />
            <Input
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-900 border-slate-800 pl-9 text-white placeholder:text-slate-500 h-10"
            />
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Total: <span className="text-white font-bold">{users.length}</span> usuários
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/80 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4 font-semibold">Usuário</th>
                  <th className="px-6 py-4 font-semibold">Plano</th>
                  <th className="px-6 py-4 font-semibold">Tempo Restante</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                      Nenhum usuário cadastrado até o momento.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isMasterUser = u.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

                    return (
                      <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-xs">
                              {u.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-semibold text-white flex items-center gap-1.5">
                                {u.name}
                                {isMasterUser && (
                                  <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.2 rounded font-bold">
                                    MASTER
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-800 text-cyan-300 border border-slate-700">
                            {u.planName}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-4 text-cyan-400" />
                            <span
                              className={`font-semibold text-xs ${
                                isMasterUser
                                  ? "text-cyan-400"
                                  : !u.isActive
                                  ? "text-red-400"
                                  : u.isExpired
                                  ? "text-red-400"
                                  : "text-emerald-400"
                              }`}
                            >
                              {u.timeDisplay}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          {isMasterUser ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400">
                              <CheckCircle2 className="size-3.5" /> Ativo Vitalício
                            </span>
                          ) : !u.isActive ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                              <Lock className="size-3.5" /> Bloqueado
                            </span>
                          ) : u.isExpired ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                              <AlertCircle className="size-3.5" /> Expirado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              <CheckCircle2 className="size-3.5" /> Ativo
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          {!isMasterUser && (
                            <div className="flex items-center justify-end gap-2">
                              {/* Botão de Bloquear / Desbloquear */}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => toggleBlockMutation.mutate({ id: u.id, isActive: !u.isActive })}
                                className={`h-8 text-xs font-semibold ${
                                  u.isActive
                                    ? "border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                                    : "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                                }`}
                              >
                                {u.isActive ? (
                                  <>
                                    <Lock className="size-3.5 mr-1" />
                                    <span>Bloquear</span>
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="size-3.5 mr-1" />
                                    <span>Desbloquear</span>
                                  </>
                                )}
                              </Button>

                              {/* Botão de Renovar Prazo */}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedUser(u);
                                  setRenewOpen(true);
                                }}
                                className="h-8 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-xs font-semibold"
                              >
                                <CalendarPlus className="size-3.5 mr-1" />
                                <span>Renovar</span>
                              </Button>

                              {/* Botão de Excluir */}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (confirm(`Tem certeza que deseja excluir ${u.name}?`)) {
                                    deleteMutation.mutate({ id: u.id, email: u.email });
                                  }
                                }}
                                className="h-8 text-slate-500 hover:text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Cadastrar Novo Cliente */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Plus className="size-5 text-cyan-400" />
                Cadastrar Novo Cliente
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs">
                Crie o acesso com senha e defina o tempo de teste ou assinatura.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">Nome do Cliente</Label>
                <Input
                  placeholder="Ex: João da Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">E-mail de Acesso</Label>
                <Input
                  type="email"
                  placeholder="cliente@exemplo.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                  <KeyRound className="size-3.5 text-cyan-400" />
                  Senha de Acesso
                </Label>
                <Input
                  type="text"
                  placeholder="Ex: 123456"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white h-10 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">Plano</Label>
                <Input
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-white h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">Tempo de Acesso</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={durationValue}
                    onChange={(e) => setDurationValue(Number(e.target.value))}
                    className="bg-slate-950 border-slate-800 text-white h-10"
                  />
                  <select
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded-md text-white px-3 text-xs h-10 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="minutes">Minuto(s)</option>
                    <option value="hours">Hora(s)</option>
                    <option value="days">Dia(s)</option>
                    <option value="months">Mês(es)</option>
                  </select>
                </div>

                {/* Presets rápidos */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => { setDurationValue(15); setDurationUnit("minutes"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-cyan-400 border border-slate-800 px-2 py-1 rounded"
                  >
                    15 Min
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDurationValue(1); setDurationUnit("hours"); }}
                    className="text-[11px] bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-2 py-1 rounded font-bold"
                  >
                    1h (Teste Padrão)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDurationValue(24); setDurationUnit("hours"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 px-2 py-1 rounded"
                  >
                    24h
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDurationValue(7); setDurationUnit("days"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 px-2 py-1 rounded"
                  >
                    7 Dias
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDurationValue(1); setDurationUnit("months"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 px-2 py-1 rounded"
                  >
                    1 Mês
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button variant="ghost" onClick={() => setCreateOpen(false)} className="text-slate-400">
                Cancelar
              </Button>
              <Button
                disabled={createMutation.isPending || !userEmail.trim()}
                onClick={() =>
                  createMutation.mutate({
                    name: name.trim() || userEmail.split("@")[0],
                    email: userEmail.trim(),
                    password: password.trim() || "123456",
                    planName,
                    value: durationValue,
                    unit: durationUnit,
                  })
                }
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
              >
                {createMutation.isPending ? "Cadastrando..." : "Cadastrar Cliente"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal: Renovar Tempo de Acesso */}
        <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <CalendarPlus className="size-5 text-cyan-400" />
                Renovar Tempo de Acesso
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs">
                Adicione mais tempo para <span className="text-white font-semibold">{selectedUser?.name}</span> ({selectedUser?.email}).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300 font-medium">Tempo a Adicionar</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={renewValue}
                    onChange={(e) => setRenewValue(Number(e.target.value))}
                    className="bg-slate-950 border-slate-800 text-white h-10"
                  />
                  <select
                    value={renewUnit}
                    onChange={(e) => setRenewUnit(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded-md text-white px-3 text-xs h-10 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="minutes">Minuto(s)</option>
                    <option value="hours">Hora(s)</option>
                    <option value="days">Dia(s)</option>
                    <option value="months">Mês(es)</option>
                  </select>
                </div>

                {/* Presets rápidos */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => { setRenewValue(30); setRenewUnit("minutes"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-cyan-400 border border-slate-800 px-2 py-1 rounded"
                  >
                    +30 Min
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRenewValue(1); setRenewUnit("hours"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-cyan-400 border border-slate-800 px-2 py-1 rounded"
                  >
                    +1 Hora
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRenewValue(7); setRenewUnit("days"); }}
                    className="text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 px-2 py-1 rounded"
                  >
                    +7 Dias
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRenewValue(1); setRenewUnit("months"); }}
                    className="text-[11px] bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-2 py-1 rounded font-bold"
                  >
                    +1 Mês
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button variant="ghost" onClick={() => setRenewOpen(false)} className="text-slate-400">
                Cancelar
              </Button>
              <Button
                disabled={renewMutation.isPending || !selectedUser}
                onClick={() =>
                  selectedUser &&
                  renewMutation.mutate({
                    id: selectedUser.id,
                    value: renewValue,
                    unit: renewUnit,
                  })
                }
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
              >
                {renewMutation.isPending ? "Renovando..." : "Confirmar Renovação"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
