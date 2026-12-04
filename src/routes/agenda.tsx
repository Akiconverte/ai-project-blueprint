import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageSquare,
  Play,
  Plus,
  Scissors,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { agendgestStore, hojeISO, isHorarioPassado } from '@/lib/agendgest-store';
import type { Agendamento, Profissional, Servico, StatusAgendamento } from '@/types/agendgest';

export const Route = createFileRoute('/agenda')({
  head: () => ({
    meta: [
      { title: 'Agenda & Grade de Horários — Agendgest' },
      { name: 'description', content: 'Grade de horários por profissional com controle de conflito e status em tempo real.' },
    ],
  }),
  component: AgendaPage,
});

function AgendaPage() {
  const navigate = useNavigate();
  const [dataSelecionada, setDataSelecionada] = useState<string>(hojeISO());
  const [profissionais, setProfissionais] = useState<Profissional[]>(agendgestStore.getProfissionais());
  const [servicos, setServicos] = useState<Servico[]>(agendgestStore.getServicos());
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>(agendgestStore.getAgendamentos());
  const [filtroProfissional, setFiltroProfissional] = useState<string>('todos');

  // Modal / Drawer de Detalhes
  const [agendamentoAtivo, setAgendamentoAtivo] = useState<Agendamento | null>(null);
  const [remarcando, setRemarcando] = useState(false);
  const [modalNovo, setModalNovo] = useState<{ aberto: boolean; profissionalId?: number; horario?: string }>({
    aberto: false,
  });

  // Form Novo Agendamento
  const [formNome, setFormNome] = useState('');
  const [formTelefone, setFormTelefone] = useState('');
  const [formProfId, setFormProfId] = useState<number>(profissionais[0]?.id || 1);
  const [formServId, setFormServId] = useState<number>(servicos[0]?.id || 1);
  const [formHora, setFormHora] = useState('10:00');

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setProfissionais(agendgestStore.getProfissionais());
      setServicos(agendgestStore.getServicos());
      setAgendamentos(agendgestStore.getAgendamentos());
    });
    return () => { unsub(); };
  }, []);

  const gradeHorarios = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  ];

  const profissionaisFiltrados =
    filtroProfissional === 'todos'
      ? profissionais
      : profissionais.filter((p) => p.id === Number(filtroProfissional));

  const agendamentosDoDia = agendamentos.filter((a) => a.data === dataSelecionada);

  const getStatusBadge = (status: StatusAgendamento) => {
    switch (status) {
      case 'pendente':
        return <Badge className="bg-[#ffaa05]/10 text-[#ffaa05] border-[#ffaa05]/25 text-[10px]">Pendente</Badge>;
      case 'agendado':
        return <Badge className="bg-[#7366ff]/10 text-[#7366ff] border-[#7366ff]/25 text-[10px]">Agendado</Badge>;
      case 'confirmado':
        return <Badge className="bg-[#54ba4a]/10 text-[#54ba4a] border-[#54ba4a]/25 text-[10px]">Confirmado</Badge>;
      case 'em_atendimento':
        return <Badge className="bg-[#16c7f9]/15 text-[#16c7f9] border-[#16c7f9]/30 text-[10px] animate-pulse">Em Atendimento</Badge>;
      case 'concluido':
        return <Badge className="bg-slate-100 text-slate-600 border-slate-200 text-[10px]">Concluído</Badge>;
      case 'cancelado':
        return <Badge className="bg-rose-50 text-rose-500 border-rose-200 text-[10px]">Cancelado</Badge>;
    }
  };

  const handleSalvarNovo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim() || !formTelefone.trim()) {
      toast.error('Informe nome e telefone do cliente.');
      return;
    }
    const serv = servicos.find((s) => s.id === formServId) || servicos[0];
    const prof = profissionais.find((p) => p.id === formProfId) || profissionais[0];
    const duracao = serv?.duracao_minutos || 30;
    const horarioFim = agendgestStore.calcularHorarioFim(formHora, duracao);

    // Validação preventiva de horário passado e conflito
    const disp = agendgestStore.verificarDisponibilidadeHorario(
      prof.id,
      dataSelecionada,
      formHora,
      duracao
    );

    if (!disp.disponivel) {
      toast.error(disp.motivo || 'Horário indisponível! Por favor escolha outro horário.');
      return;
    }

    const ag = agendgestStore.addAgendamento({
      id_cliente: 'cli_' + Date.now(),
      cliente_nome: formNome,
      cliente_telefone: formTelefone,
      id_profissional: prof.id,
      profissional_nome: prof.nome,
      servicos_ids: [serv.id],
      servicos_nomes: [serv.nome],
      data: dataSelecionada,
      horario_inicio: formHora,
      horario_fim: horarioFim,
      valor_total: serv.preco,
      status: 'confirmado',
      canal: 'balcao',
    });

    if (ag) {
      toast.success(`Agendamento salvo para ${formNome}!`);
      // Disparo automático via motor WhatsApp
      agendgestStore.dispararNotificacaoWhatsApp(ag.id, 'confirmacao').then((res) => {
        if (res.ok) {
          toast.success('📱 Notificação de confirmação enviada pelo WhatsApp!');
        }
      }).catch(() => {});

      setModalNovo({ aberto: false });
      setFormNome('');
      setFormTelefone('');
    } else {
      toast.error('Conflito de horário! Este profissional já possui cliente agendado nesta faixa.');
    }
  };

  const handleAbrirComanda = (ag: Agendamento) => {
    const comanda = agendgestStore.abrirComanda(ag.cliente_nome, ag.id, Number(ag.id_cliente) || undefined);
    toast.success(`Comanda aberta com sucesso!`);
    setAgendamentoAtivo(null);
    void navigate({ to: '/comandas' });
  };

  const mudarData = (dias: number) => {
    const d = new Date(dataSelecionada + 'T12:00:00');
    d.setDate(d.getDate() + dias);
    setDataSelecionada(d.toISOString().split('T')[0]);
  };

  return (
    <AgendgestAppShell
      titulo="Agenda & Grade de Horários"
      subtitulo="Visualização de horários por profissional com proteção anti-conflito"
    >
      <div className="space-y-4">
        {/* Barra Superior de Controles */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => mudarData(-1)}
              className="h-9 w-9 p-0 rounded-xl border-[#e6edef] hover:bg-slate-50"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <div className="relative">
              <input
                type="date"
                value={dataSelecionada}
                onChange={(e) => setDataSelecionada(e.target.value)}
                className="h-9 px-3 text-xs font-bold rounded-xl border border-[#e6edef] bg-white text-[#242934] focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => mudarData(1)}
              className="h-9 w-9 p-0 rounded-xl border-[#e6edef] hover:bg-slate-50"
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDataSelecionada(hojeISO())}
              className="text-xs text-[#7366ff] hover:text-[#5e50f9] h-9 px-3 font-bold"
            >
              Hoje
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filtroProfissional}
              onChange={(e) => setFiltroProfissional(e.target.value)}
              className="h-9 px-3 text-xs font-semibold rounded-xl border border-[#e6edef] bg-white text-[#242934] focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
            >
              <option value="todos">Todos os Profissionais</option>
              {profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.cargo})
                </option>
              ))}
            </select>

            <Button
              size="sm"
              onClick={() => {
                setFormHora('09:00');
                setModalNovo({ aberto: true });
              }}
              className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 px-3.5 rounded-xl shadow-agendgest gap-1.5"
            >
              <Plus className="size-4" />
              Novo Agendamento
            </Button>
          </div>
        </div>

        {/* Grade de Horários */}
        <div className="bg-white rounded-3xl border border-[#e6edef] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e6edef] bg-slate-50/75">
                  <th className="w-20 p-3 text-center text-xs font-bold text-slate-400 border-r border-[#e6edef]">
                    Horário
                  </th>
                  {profissionaisFiltrados.map((p) => (
                    <th key={p.id} className="p-3 text-xs font-bold text-[#242934] border-r border-[#e6edef] last:border-r-0 min-w-[200px]">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.foto_url}
                          alt={p.nome}
                          className="size-8 rounded-full object-cover ring-2 ring-[#7366ff]/20"
                        />
                        <div>
                          <p className="font-bold text-[#242934] text-xs">{p.nome}</p>
                          <p className="text-[10px] text-slate-400 font-normal">{p.cargo}</p>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6edef]">
                {gradeHorarios.map((hora) => (
                  <tr key={hora} className="hover:bg-slate-50/40 transition">
                    <td className="p-2 text-center text-xs font-mono font-bold text-slate-500 border-r border-[#e6edef] bg-slate-50/40">
                      {hora}
                    </td>

                    {profissionaisFiltrados.map((p) => {
                      const ag = agendamentosDoDia.find(
                        (a) =>
                          a.id_profissional === p.id &&
                          a.status !== 'cancelado' &&
                          hora >= a.horario_inicio &&
                          hora < a.horario_fim
                      );
                      const ehInicio = ag && ag.horario_inicio === hora;

                      if (ag) {
                        if (!ehInicio) {
                          return (
                            <td
                              key={p.id}
                              className="p-1 border-r border-[#e6edef] last:border-r-0 bg-[#7366ff]/5 cursor-pointer"
                              onClick={() => setAgendamentoAtivo(ag)}
                            >
                              <div className="h-full border-l-2 border-[#7366ff]/40 px-2 flex items-center text-[10px] text-slate-400 italic">
                                ... em atendimento
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td key={p.id} className="p-1.5 border-r border-[#e6edef] last:border-r-0">
                            <div
                              onClick={() => setAgendamentoAtivo(ag)}
                              className="h-full rounded-xl border border-[#7366ff]/30 bg-gradient-to-r from-[#7366ff]/10 to-white p-2.5 cursor-pointer hover:border-[#7366ff] transition-all flex flex-col justify-between shadow-xs"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="text-xs font-bold text-[#242934] truncate">
                                    {ag.cliente_nome}
                                  </span>
                                  {getStatusBadge(ag.status)}
                                </div>
                                <p className="text-[11px] text-[#7366ff] font-semibold truncate">
                                  {ag.servicos_nomes.join(', ')}
                                </p>
                              </div>
                              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                                <span>{ag.horario_inicio} - {ag.horario_fim}</span>
                                <span className="font-bold text-[#242934]">
                                  R$ {ag.valor_total.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </td>
                        );
                      }

                      const passado = isHorarioPassado(dataSelecionada, hora);
                      if (passado) {
                        return (
                          <td
                            key={p.id}
                            className="p-1.5 border-r border-[#e6edef] last:border-r-0 bg-slate-50/70 cursor-not-allowed select-none"
                            title="Horário já passou"
                            onClick={() => toast.error('Não é possível agendar em horários que já passaram.')}
                          >
                            <div className="h-8 rounded-lg flex items-center justify-center text-[10px] text-slate-300 font-medium">
                              —
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={p.id}
                          className="p-1.5 border-r border-[#e6edef] last:border-r-0 hover:bg-[#7366ff]/5 cursor-pointer group transition"
                          onClick={() => {
                            setFormProfId(p.id);
                            setFormHora(hora);
                            setModalNovo({ aberto: true, profissionalId: p.id, horario: hora });
                          }}
                        >
                          <div className="h-8 rounded-lg border border-dashed border-transparent group-hover:border-[#7366ff]/30 flex items-center justify-center text-[11px] text-slate-300 group-hover:text-[#7366ff] font-medium">
                            <Plus className="size-3 mr-1" /> Livre
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL DETALHES DO AGENDAMENTO */}
      {agendamentoAtivo && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#e6edef]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e6edef] mb-4">
              <h3 className="font-extrabold text-base text-[#242934] flex items-center gap-2">
                <Scissors className="w-5 h-5 text-[#7366ff]" /> Detalhes do Agendamento
              </h3>
              <button
                onClick={() => setAgendamentoAtivo(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 block">Cliente</span>
                  <p className="font-bold text-sm text-[#242934]">{agendamentoAtivo.cliente_nome}</p>
                  <p className="text-slate-500">{agendamentoAtivo.cliente_telefone}</p>
                </div>
                {getStatusBadge(agendamentoAtivo.status)}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Profissional</span>
                  <p className="font-bold text-[#242934]">{agendamentoAtivo.profissional_nome}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Horário</span>
                  <p className="font-bold text-[#242934]">{agendamentoAtivo.horario_inicio} às {agendamentoAtivo.horario_fim}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#7366ff]/5 border border-[#7366ff]/20 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-slate-400 block">Serviço</span>
                  <p className="font-bold text-[#7366ff]">{agendamentoAtivo.servicos_nomes.join(', ')}</p>
                </div>
                <span className="text-base font-black text-[#242934] font-mono">
                  R$ {agendamentoAtivo.valor_total.toFixed(2)}
                </span>
              </div>

              <div className="flex gap-2 pt-2">
                {agendamentoAtivo.status !== 'em_atendimento' && agendamentoAtivo.status !== 'concluido' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      agendgestStore.updateStatusAgendamento(agendamentoAtivo.id, 'em_atendimento');
                      toast.success('Atendimento iniciado!');
                      setAgendamentoAtivo(null);
                    }}
                    className="flex-1 bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 shadow-agendgest"
                  >
                    <Play className="w-3.5 h-3.5 mr-1" /> Iniciar Atendimento
                  </Button>
                )}

                <Button
                  size="sm"
                  onClick={() => handleAbrirComanda(agendamentoAtivo)}
                  className="flex-1 bg-[#54ba4a] hover:bg-[#48a33f] text-white font-bold text-xs h-9"
                >
                  <Scissors className="w-3.5 h-3.5 mr-1" /> Abrir Comanda
                </Button>
              </div>

              {/* Cancelar / Remarcar — avisam cliente E profissional pelo WhatsApp */}
              {agendamentoAtivo.status !== 'concluido' && agendamentoAtivo.status !== 'cancelado' && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={remarcando}
                    onClick={async () => {
                      if (remarcando) return;
                      setRemarcando(true);
                      toast.loading('Remarcando e notificando...', { id: 'wa-remarca' });
                      try {
                        const novaData = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
                        const res = await agendgestStore.remarcaAgendamento(
                          agendamentoAtivo.id,
                          novaData,
                          '15:00'
                        );
                        if (res.ok) {
                          toast.success('📱 Agendamento remarcado e notificado!', { id: 'wa-remarca' });
                          setAgendamentoAtivo(null);
                        } else {
                          toast.error(res.status, { id: 'wa-remarca' });
                        }
                      } finally {
                        setRemarcando(false);
                      }
                    }}
                    className="flex-1 border-slate-200 text-slate-600 hover:text-[#7366ff] text-xs font-semibold h-9"
                  >
                    <CalendarClock className="w-3.5 h-3.5 mr-1" /> Remarcar (+1 dia)
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      toast.loading('Cancelando e notificando...', { id: 'wa-cancel' });
                      const res = await agendgestStore.cancelarAgendamento(agendamentoAtivo.id);
                      if (res.ok) {
                        toast.success('📱 Agendamento cancelado e notificado!', { id: 'wa-cancel' });
                        setAgendamentoAtivo(null);
                      } else {
                        toast.error(res.status, { id: 'wa-cancel' });
                      }
                    }}
                    className="flex-1 border-slate-200 text-slate-600 hover:text-red-500 text-xs font-semibold h-9"
                  >
                    <X className="w-3.5 h-3.5 mr-1" /> Cancelar
                  </Button>
                </div>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  toast.loading('Enviando lembrete via WhatsApp WebJS...', { id: 'wa-lembrete' });
                  const res = await agendgestStore.dispararNotificacaoWhatsApp(agendamentoAtivo.id, 'lembrete');
                  if (res.ok) {
                    toast.success('✅ Notificação enviada pelo WhatsApp!', { id: 'wa-lembrete' });
                  } else {
                    toast.info('Abrindo WhatsApp de contingência...', { id: 'wa-lembrete' });
                    const link = agendgestStore.gerarLinkWhatsApp(agendamentoAtivo.id, 'lembrete');
                    window.open(link, '_blank');
                  }
                }}
                className="w-full border-slate-200 text-slate-600 hover:text-[#54ba4a] text-xs font-semibold h-9"
              >
                <MessageSquare className="w-3.5 h-3.5 mr-1 text-[#54ba4a]" /> Notificar via WhatsApp
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVO AGENDAMENTO */}
      {modalNovo.aberto && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#e6edef]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e6edef] mb-4">
              <h3 className="font-extrabold text-base text-[#242934] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#7366ff]" /> Marcar Horário na Grade
              </h3>
              <button
                onClick={() => setModalNovo({ aberto: false })}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovo} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">Nome do Cliente</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Eduardo"
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">WhatsApp</label>
                <input
                  type="tel"
                  required
                  placeholder="(21) 99999-9999"
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#242934] mb-1">Profissional</label>
                  <select
                    value={formProfId}
                    onChange={(e) => setFormProfId(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  >
                    {profissionais.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#242934] mb-1">Serviço</label>
                  <select
                    value={formServId}
                    onChange={(e) => setFormServId(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  >
                    {servicos.map((s) => (
                      <option key={s.id} value={s.id}>{s.nome} - R$ {s.preco}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">Horário de Início</label>
                <input
                  type="time"
                  required
                  value={formHora}
                  onChange={(e) => setFormHora(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <Button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold shadow-agendgest mt-2"
              >
                Salvar Agendamento
              </Button>
            </form>
          </div>
        </div>
      )}
    </AgendgestAppShell>
  );
}
