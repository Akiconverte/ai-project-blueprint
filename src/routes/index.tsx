import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  MessageSquare,
  Package,
  Play,
  Scissors,
  Share2,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { agendgestStore, hojeISO } from '@/lib/agendgest-store';
import type { Agendamento, Empresa, StatusAgendamento } from '@/types/agendgest';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Painel de Gestão — Agendgest Barbearia' },
      { name: 'description', content: 'Visão geral do estabelecimento, métricas em tempo real e agendamentos de hoje.' },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState<Empresa>(agendgestStore.getEmpresa());
  const [metrics, setMetrics] = useState(agendgestStore.getDashboardMetrics());

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      setMetrics(agendgestStore.getDashboardMetrics());
    });
    return () => { unsub(); };
  }, []);

  const handleAtualizarStatus = (id: number, status: StatusAgendamento) => {
    agendgestStore.updateStatusAgendamento(id, status);
    toast.success(`Status alterado para "${status}" com sucesso!`);
  };

  const handleAbrirComanda = (ag: Agendamento) => {
    agendgestStore.abrirComanda(ag.cliente_nome, ag.id, Number(ag.id_cliente) || undefined);
    toast.success(`Comanda aberta com sucesso!`);
    void navigate({ to: '/comandas' });
  };

  const handleWhatsApp = (ag: Agendamento, tipo: 'confirmacao' | 'lembrete') => {
    const link = agendgestStore.gerarLinkWhatsApp(ag.id, tipo);
    window.open(link, '_blank');
    toast.success('Abrindo conversa do WhatsApp...');
  };

  const statusBadges: Record<StatusAgendamento, { label: string; className: string }> = {
    pendente: { label: 'Pendente', className: 'bg-[#ffaa05]/10 text-[#ffaa05] border-[#ffaa05]/25' },
    agendado: { label: 'Agendado', className: 'bg-[#7366ff]/10 text-[#7366ff] border-[#7366ff]/25' },
    confirmado: { label: 'Confirmado', className: 'bg-[#54ba4a]/10 text-[#54ba4a] border-[#54ba4a]/25' },
    em_atendimento: { label: 'Em Atendimento', className: 'bg-[#16c7f9]/15 text-[#16c7f9] border-[#16c7f9]/30 animate-pulse' },
    concluido: { label: 'Concluído', className: 'bg-slate-100 text-slate-600 border-slate-200' },
    cancelado: { label: 'Cancelado', className: 'bg-rose-50 text-rose-500 border-rose-200' },
  };

  return (
    <AgendgestAppShell
      titulo="Visão Geral do Estabelecimento"
      subtitulo="Acompanhe o movimento e métricas da barbearia em tempo real"
    >
      <div className="space-y-6">
        {/* Banner de Boas-Vindas Agendgest */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#242934] via-[#1d222e] to-[#242934] p-6 text-white shadow-md">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7366ff]/20 px-3 py-1 text-xs font-bold text-[#7366ff] border border-[#7366ff]/30">
                <Sparkles className="size-3.5" />
                Painel Agendgest • {empresa.nome}
              </span>
              <h2 className="text-xl font-black text-white sm:text-2xl">{empresa.nome}</h2>
              <p className="text-xs text-slate-300 max-w-xl">
                Seu link público de agendamento online e vitrine de produtos estão sincronizados em tempo real.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/agendar" target="_blank">
                <Button
                  size="sm"
                  className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold gap-1.5 shadow-agendgest h-9 text-xs"
                >
                  <ExternalLink className="size-3.5" />
                  Agendamento Online
                </Button>
              </Link>
              <Link to="/bio" target="_blank">
                <Button
                  size="sm"
                  className="bg-[#f73164] hover:bg-[#e02656] text-white font-bold gap-1.5 h-9 text-xs shadow-xs"
                >
                  <Share2 className="size-3.5" />
                  Bio Link (Linktree)
                </Button>
              </Link>
              <Link to="/agenda">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 gap-1.5 h-9 text-xs"
                >
                  <Calendar className="size-3.5 text-[#7366ff]" />
                  Grade de Hoje
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Cards de Métricas em Estilo Agendgest Oficial */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-[#e6edef] bg-white shadow-xs hover:border-[#7366ff]/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Faturamento Hoje
              </CardTitle>
              <div className="rounded-xl bg-[#54ba4a]/10 p-2 text-[#54ba4a]">
                <DollarSign className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-[#242934] font-mono">
                {empresa.moeda || 'Bs.'} {metrics?.faturamentoHoje?.toFixed(2) || '0.00'}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                <span className="text-[#54ba4a] font-bold">+18%</span> em relação a ontem
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#e6edef] bg-white shadow-xs hover:border-[#7366ff]/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Agendamentos Hoje
              </CardTitle>
              <div className="rounded-xl bg-[#7366ff]/10 p-2 text-[#7366ff]">
                <CalendarCheck className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-[#242934]">{metrics?.totalHoje || 0}</div>
              <p className="mt-1 text-[11px] text-slate-400">
                {metrics?.concluidosHoje || 0} concluídos, {(metrics?.totalHoje || 0) - (metrics?.concluidosHoje || 0)} pendentes
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#e6edef] bg-white shadow-xs hover:border-[#7366ff]/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Ticket Médio
              </CardTitle>
              <div className="rounded-xl bg-[#f73164]/10 p-2 text-[#f73164]">
                <TrendingUp className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-[#242934] font-mono">
                {empresa.moeda || 'Bs.'} {metrics?.ticketMedio?.toFixed(2) || '0.00'}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Por cliente atendido</p>
            </CardContent>
          </Card>

          <Card className="border-[#e6edef] bg-white shadow-xs hover:border-[#7366ff]/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Estoque Crítico
              </CardTitle>
              <div className="rounded-xl bg-[#ffaa05]/10 p-2 text-[#ffaa05]">
                <Package className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-[#242934]">
                {metrics?.produtosBaixoEstoque || 0} itens
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Precisando de reposição</p>
            </CardContent>
          </Card>
        </div>

        {/* Fila de Atendimentos de Hoje */}
        <Card className="border-[#e6edef] bg-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#e6edef] pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                <Clock className="size-4 text-[#7366ff]" />
                Atendimentos de Hoje ({hojeISO()})
              </CardTitle>
              <p className="text-xs text-slate-400">
                Acompanhe o status e despache ações rápidas para os clientes.
              </p>
            </div>
            <Link to="/agenda">
              <Button variant="ghost" size="sm" className="text-xs text-[#7366ff] hover:text-[#5e50f9]">
                Ver Grade Completa →
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            {(!metrics?.agendamentosHojeList || metrics.agendamentosHojeList.length === 0) ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Nenhum agendamento marcado para hoje.
              </div>
            ) : (
              <div className="divide-y divide-[#e6edef]">
                {metrics.agendamentosHojeList.map((ag) => {
                  const badge = statusBadges[ag.status] || { label: ag.status, className: 'bg-slate-100 text-slate-600' };
                  const servicosDesc = ag.servicos_nomes?.join(', ') || (ag as any).servico_nome || 'Serviço Agendado';
                  return (
                    <div
                      key={ag.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/80 transition"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex size-11 flex-col items-center justify-center rounded-2xl bg-[#7366ff]/10 text-center">
                          <span className="text-xs font-black text-[#7366ff]">
                            {ag.horario_inicio}
                          </span>
                          <span className="text-[9px] text-slate-400">{ag.horario_fim}</span>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#242934]">{ag.cliente_nome}</h4>
                            <Badge variant="outline" className={`text-[10px] font-bold ${badge.className}`}>
                              {badge.label}
                            </Badge>
                            {ag.canal === 'online' && (
                              <span className="rounded-md bg-[#f73164]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#f73164]">
                                Online
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              {servicosDesc}
                            </span>{' '}
                            com{' '}
                            <span className="text-[#7366ff] font-semibold">{ag.profissional_nome}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#242934] mr-2">
                          {empresa.moeda || 'Bs.'} {Number(ag.valor_total || (ag as any).valor || 0).toFixed(2)}
                        </span>

                        {ag.status === 'agendado' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAtualizarStatus(ag.id, 'confirmado')}
                            className="h-8 border-[#54ba4a]/30 text-[#54ba4a] hover:bg-[#54ba4a]/10 text-xs font-bold gap-1"
                          >
                            <CheckCircle2 className="size-3.5" /> Confirmar
                          </Button>
                        )}

                        {ag.status === 'confirmado' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAtualizarStatus(ag.id, 'em_atendimento')}
                            className="h-8 border-[#7366ff]/30 text-[#7366ff] hover:bg-[#7366ff]/10 text-xs font-bold gap-1"
                          >
                            <Play className="size-3.5" /> Iniciar
                          </Button>
                        )}

                        {ag.status === 'em_atendimento' && (
                          <Button
                            size="sm"
                            onClick={() => handleAbrirComanda(ag)}
                            className="h-8 bg-[#54ba4a] hover:bg-[#48a33f] text-white font-bold gap-1 text-xs"
                          >
                            <Scissors className="size-3.5" /> Abrir Comanda
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleWhatsApp(ag, 'lembrete')}
                          className="h-8 text-slate-500 hover:text-[#54ba4a] text-xs gap-1"
                          title="Enviar lembrete via WhatsApp"
                        >
                          <MessageSquare className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AgendgestAppShell>
  );
}
