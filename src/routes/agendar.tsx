import { createFileRoute } from '@tanstack/react-router';
import {
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Scissors,
  Star,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { agendgestStore, hojeISO, isHorarioPassado } from '../lib/agendgest-store';
import type { Empresa, Profissional, Servico } from '../types/agendgest';

export const Route = createFileRoute('/agendar')({
  component: AgendarPage,
});

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

function AgendarPage() {
  const [empresa] = useState<Empresa>(agendgestStore.getEmpresa());
  const [profissionais] = useState<Profissional[]>(agendgestStore.getProfissionais());
  const [servicos] = useState<Servico[]>(agendgestStore.getServicos());
  const [etapa, setEtapa] = useState(1);
  const [servicosSelecionados, setServicosSelecionados] = useState<Servico[]>([]);
  const [profissionalSelecionado, setProfissionalSelecionado] = useState<Profissional | null>(null);
  const [dataSelecionada, setDataSelecionada] = useState('');
  const [horarioSelecionado, setHorarioSelecionado] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [agendamentoConcluido, setAgendamentoConcluido] = useState(false);
  const hoje = hojeISO();
  const today = new Date();
  const [mesCalendario, setMesCalendario] = useState(today.getMonth());
  const [anoCalendario, setAnoCalendario] = useState(today.getFullYear());

  const categorias = [...new Set(servicos.map((s) => s.categoria))];
  const servicosFiltrados = categoriaFiltro
    ? servicos.filter((s) => s.categoria === categoriaFiltro)
    : servicos;

  const toggleServico = (s: Servico) => {
    setServicosSelecionados((prev) => {
      const existe = prev.some((item) => item.id === s.id);
      if (existe) {
        return prev.filter((item) => item.id !== s.id);
      } else {
        return [...prev, s];
      }
    });
  };

  const duracaoTotal = servicosSelecionados.reduce((acc, s) => acc + s.duracao_minutos, 0);
  const valorTotal = servicosSelecionados.reduce((acc, s) => acc + s.preco, 0);

  const profAtivo = profissionalSelecionado || profissionais[0];
  const horariosComStatus = dataSelecionada && profAtivo
    ? agendgestStore.getHorariosDisponiveisComStatus(
        profAtivo.id,
        dataSelecionada,
        duracaoTotal || 30,
        empresa.id
      )
    : [];

  const diasNoMes = new Date(anoCalendario, mesCalendario + 1, 0).getDate();
  const primeiroDiaSemana = new Date(anoCalendario, mesCalendario, 1).getDay();

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !telefone.trim()) {
      toast.error('Informe seu nome e WhatsApp');
      return;
    }
    if (servicosSelecionados.length === 0 || !horarioSelecionado || !dataSelecionada) {
      toast.error('Selecione ao menos um serviço, data e horário antes de confirmar.');
      return;
    }

    const prof = profissionalSelecionado || profissionais[0];

    // Validação rigorosa de horário no passado e conflitos de agenda
    const disp = agendgestStore.verificarDisponibilidadeHorario(
      prof.id,
      dataSelecionada,
      horarioSelecionado,
      duracaoTotal || 30,
      undefined,
      empresa.id
    );

    if (!disp.disponivel) {
      toast.error(disp.motivo || 'Horário indisponível! Por favor escolha outro horário.');
      return;
    }

    const nomesServicos = servicosSelecionados.map((s) => s.nome).join(' + ');

    const novoAg = agendgestStore.addAgendamento({
      id_cliente: 0,
      cliente_nome: nome,
      cliente_telefone: telefone,
      id_profissional: prof.id,
      profissional_nome: prof.nome,
      servicos_ids: servicosSelecionados.map((s) => s.id),
      servicos_nomes: servicosSelecionados.map((s) => s.nome),
      data: dataSelecionada,
      horario_inicio: horarioSelecionado,
      horario_fim: agendgestStore.calcularHorarioFim(horarioSelecionado, duracaoTotal || 30),
      valor_total: valorTotal,
      status: 'pendente',
      canal: 'online',
      observacao: `Serviços: ${nomesServicos} (${duracaoTotal} min)${email ? ` | Email: ${email}` : ''}`,
    });

    if (!novoAg) {
      toast.error('Não foi possível concluir o agendamento neste horário. Escolha outro horário.');
      return;
    }

    if (novoAg) {
      // Disparo automático via motor WhatsApp WebJS
      agendgestStore.dispararNotificacaoWhatsApp(novoAg.id, 'confirmacao').catch((err) => {
        console.warn('Falha no envio automático de notificação:', err);
      });
    }

    setAgendamentoConcluido(true);
  };

  if (agendamentoConcluido) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#f7f8f9' }}>
        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.08)] max-w-sm w-full p-8 text-center border border-[#e6edef]">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#7366ff]/10 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-9 h-9 text-[#7366ff]" />
          </div>
          <h2 className="text-xl font-black text-[#242934] mb-1">Agendado com sucesso!</h2>
          <p className="text-xs text-slate-500 mb-6">
            <span className="font-semibold text-[#7366ff]">{servicosSelecionados.map((s) => s.nome).join(', ')}</span> com{' '}
            <span className="font-semibold">{profissionalSelecionado?.nome || profissionais[0]?.nome}</span><br/>
            <span className="font-semibold">{dataSelecionada}</span> às{' '}
            <span className="font-semibold">{horarioSelecionado}</span>
          </p>
          <p className="text-xs text-slate-400 mb-6">
            Em breve você receberá uma confirmação no WhatsApp <span className="font-semibold text-[#242934]">{telefone}</span>.
          </p>
          <a
            href={`https://wa.me/${empresa.whatsapp?.replace(/\D/g, '')}?text=Ol%C3%A1%21+Agendei+${encodeURIComponent(servicosSelecionados.map((s) => s.nome).join(', '))}+para+${dataSelecionada}+%C3%A0s+${horarioSelecionado}.+Aguardo+a+confirma%C3%A7%C3%A3o.`}
            target="_blank"
            rel="noreferrer"
            className="block w-full py-3 rounded-xl bg-[#25d366] text-white text-xs font-bold shadow-[0_4px_12px_rgba(37,211,102,0.3)] hover:opacity-90 transition flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            Confirmar pelo WhatsApp
          </a>
          <button
            onClick={() => { setAgendamentoConcluido(false); setEtapa(1); setServicosSelecionados([]); setProfissionalSelecionado(null); setDataSelecionada(''); setHorarioSelecionado(''); setNome(''); setTelefone(''); setEmail(''); }}
            className="mt-3 text-xs text-slate-400 hover:text-slate-600"
          >
            Fazer outro agendamento
          </button>
        </div>
      </div>
    );
  }

  const etapaLabel = ['Serviço', 'Profissional', 'Horário', 'Seus Dados'];
  const progresso = ((etapa - 1) / 4) * 100;

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: '#f7f8f9', color: '#242934' }}>
      {/* Hero Card */}
      <div className="w-full max-w-md">
        {/* Hero Banner */}
        <div
          className="relative w-full h-44 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #242934 0%, #1d222e 100%)' }}
        >
          <div className="absolute inset-0 opacity-20"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, #7366ff 0%, transparent 70%)' }}
          />
          {empresa.banner_url && (
            <img src={empresa.banner_url} alt={empresa.nome} className="w-full h-full object-cover opacity-30" />
          )}
          <div className="absolute inset-0 flex items-end p-4 bg-gradient-to-t from-black/70 to-transparent">
            <h2 className="text-xl font-black text-white drop-shadow">{empresa.nome}</h2>
          </div>
        </div>

        {/* Salon Info Card */}
        <div className="mx-4 -mt-6 relative z-10 bg-white rounded-2xl border border-[#e6edef] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.08)] flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#7366ff]/10 shrink-0 flex items-center justify-center">
            {empresa.logo_url ? (
              <img src={empresa.logo_url} alt={empresa.nome} className="w-full h-full object-cover" />
            ) : (
              <Scissors className="w-7 h-7 text-[#7366ff]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-[#242934] truncate">{empresa.nome}</p>
            {empresa.cidade && (
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-[#f73164] shrink-0" />
                {empresa.cidade}, {empresa.uf}
              </p>
            )}
            <div className="flex items-center gap-2 mt-1 text-[11px]">
              <div className="flex items-center gap-1 text-[#ffaa05] font-bold">
                <Star className="w-3 h-3 fill-[#ffaa05]" />
                4.9
              </div>
              <span className="text-slate-300">•</span>
              <span className="text-slate-400">Aberto agora</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{empresa.telefone}</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mx-4 mt-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-2">
            {etapaLabel.map((l, i) => (
              <span key={l} className={etapa >= i + 1 ? 'text-[#7366ff] font-bold' : ''}>{`${i + 1}. ${l}`}</span>
            ))}
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progresso}%`, background: 'linear-gradient(90deg, #7366ff, #f73164)' }}
            />
          </div>
        </div>

        {/* Steps Content */}
        <div className="mx-4 mt-4 space-y-3 pb-24">

          {/* ETAPA 1: Serviços */}
          {etapa === 1 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Scissors className="w-4 h-4 text-[#7366ff]" />
                <span className="text-sm font-bold text-[#242934]">Escolha o Serviço</span>
              </div>
              {/* Category filter pills */}
              <div className="flex gap-2 overflow-x-auto pb-1 mb-3">
                <button
                  onClick={() => setCategoriaFiltro(null)}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition ${
                    categoriaFiltro === null
                      ? 'bg-[#7366ff] text-white shadow-[0_2px_8px_rgba(115,102,255,0.35)]'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  Todos
                </button>
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoriaFiltro(cat === categoriaFiltro ? null : (cat || null))}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition ${
                      categoriaFiltro === cat
                        ? 'bg-[#7366ff] text-white shadow-[0_2px_8px_rgba(115,102,255,0.35)]'
                        : 'bg-white text-slate-500 border border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="space-y-2 mb-4">
                {servicosFiltrados.map((s) => {
                  const isSelected = servicosSelecionados.some((item) => item.id === s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => toggleServico(s)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#7366ff] bg-[#7366ff]/5 shadow-[0_2px_12px_rgba(115,102,255,0.18)] ring-1 ring-[#7366ff]'
                          : 'border-[#e6edef] bg-white hover:border-[#7366ff]/40 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div
                            className={`size-4 rounded-md flex items-center justify-center border text-[10px] transition ${
                              isSelected
                                ? 'bg-[#7366ff] border-[#7366ff] text-white font-bold'
                                : 'border-slate-300 bg-white text-transparent'
                            }`}
                          >
                            ✓
                          </div>
                          <p className={`text-sm font-bold truncate ${isSelected ? 'text-[#7366ff]' : 'text-[#242934]'}`}>
                            {s.nome}
                          </p>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 pl-6 line-clamp-1">{s.descricao}</p>
                        <div className="flex items-center gap-3 mt-1 pl-6 text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#7366ff]" /> {s.duracao_minutos} min
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-extrabold text-[#7366ff] font-mono">
                          {empresa.moeda || 'Bs.'} {s.preco.toFixed(2)}
                        </p>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md font-semibold mt-1 inline-block ${
                            isSelected ? 'bg-[#7366ff] text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isSelected ? 'Selecionado' : '+ Adicionar'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {servicosSelecionados.length > 0 && (
                <div className="sticky bottom-3 z-30 p-3 bg-white/95 backdrop-blur-md border border-[#7366ff]/30 rounded-2xl shadow-[0_8px_20px_rgba(115,102,255,0.2)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#242934] flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5 text-[#7366ff]" />
                      {servicosSelecionados.length} {servicosSelecionados.length === 1 ? 'serviço' : 'serviços'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      ⏱️ {duracaoTotal} min • <span className="text-[#7366ff] font-bold">{empresa.moeda || 'Bs.'} {valorTotal.toFixed(2)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setEtapa(2)}
                    className="px-4 py-2 bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold rounded-xl shadow-[0_3px_10px_rgba(115,102,255,0.35)] flex items-center gap-1.5 transition active:scale-95"
                  >
                    Avançar <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ETAPA 2: Profissional */}
          {etapa === 2 && (
            <div>
              <button
                onClick={() => setEtapa(1)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#7366ff] mb-3"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Voltar aos Serviços
              </button>

              {servicosSelecionados.length > 0 && (
                <div className="p-3 rounded-2xl border border-[#7366ff]/20 bg-[#7366ff]/5 text-xs mb-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-bold text-[#242934]">Serviços Escolhidos ({servicosSelecionados.length})</span>
                    <span className="text-[#7366ff] font-bold font-mono">
                      {empresa.moeda || 'Bs.'} {valorTotal.toFixed(2)} ({duracaoTotal} min)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {servicosSelecionados.map((s) => (
                      <span key={s.id} className="px-2 py-0.5 bg-white border border-[#7366ff]/20 rounded-lg text-[10px] font-semibold text-[#7366ff]">
                        {s.nome}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-[#7366ff]" />
                <span className="text-sm font-bold text-[#242934]">Escolha o Profissional</span>
              </div>

              {/* Sem preferência */}
              <button
                onClick={() => { setProfissionalSelecionado(null); setEtapa(3); }}
                className="w-full mb-2 p-4 rounded-2xl border border-[#e6edef] bg-white hover:border-[#7366ff]/60 hover:shadow-[0_2px_12px_rgba(115,102,255,0.12)] transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#7366ff]/10 flex items-center justify-center">
                    <Scissors className="w-5 h-5 text-[#7366ff]" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-[#242934]">Primeiro disponível</p>
                    <p className="text-xs text-slate-400">Qualquer profissional livre</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>

              {profissionais.filter((p) => p.ativo).map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setProfissionalSelecionado(p); setEtapa(3); }}
                  className="w-full mb-2 p-4 rounded-2xl border border-[#e6edef] bg-white hover:border-[#7366ff]/60 hover:shadow-[0_2px_12px_rgba(115,102,255,0.12)] transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#242934] ring-2 ring-[#e6edef]">
                      {p.foto_url ? (
                        <img src={p.foto_url} alt={p.nome} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm">
                          {p.nome.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-[#242934]">{p.nome}</p>
                      <p className="text-xs text-[#7366ff]/80">{p.cargo}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </button>
              ))}
            </div>
          )}

          {/* ETAPA 3: Data e Horário */}
          {etapa === 3 && (
            <div>
              <button
                onClick={() => setEtapa(2)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#7366ff] mb-3"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Voltar
              </button>

              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-[#7366ff]" />
                <span className="text-sm font-bold text-[#242934]">Escolha a Data</span>
              </div>

              {/* Calendar */}
              <div className="bg-white rounded-2xl border border-[#e6edef] p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <button
                    onClick={() => { if (mesCalendario === 0) { setMesCalendario(11); setAnoCalendario(a => a - 1); } else setMesCalendario(m => m - 1); }}
                    className="p-1 rounded-lg hover:bg-slate-100"
                  >
                    <ChevronLeft className="w-4 h-4 text-slate-400" />
                  </button>
                  <span className="text-xs font-bold text-[#242934]">
                    {MESES[mesCalendario]} {anoCalendario}
                  </span>
                  <button
                    onClick={() => { if (mesCalendario === 11) { setMesCalendario(0); setAnoCalendario(a => a + 1); } else setMesCalendario(m => m + 1); }}
                    className="p-1 rounded-lg hover:bg-slate-100"
                  >
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {DIAS_SEMANA.map((d) => (
                    <div key={d} className="text-[10px] font-semibold text-slate-400 py-1">{d}</div>
                  ))}
                  {Array(primeiroDiaSemana).fill(null).map((_, i) => (
                    <div key={`e${i}`} />
                  ))}
                  {Array(diasNoMes).fill(null).map((_, i) => {
                    const dia = i + 1;
                    const dateStr = `${anoCalendario}-${String(mesCalendario + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
                    const isToday = dateStr === hoje;
                    const isPast = dateStr < hoje;
                    const isSelected = dateStr === dataSelecionada;
                    const isDomingo = new Date(anoCalendario, mesCalendario, dia).getDay() === 0;
                    return (
                      <button
                        key={dia}
                        disabled={isPast || isDomingo}
                        onClick={() => {
                          setDataSelecionada(dateStr);
                          setHorarioSelecionado('');
                        }}
                        className={`w-7 h-7 mx-auto rounded-full text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-[#7366ff] text-white shadow-[0_2px_8px_rgba(115,102,255,0.4)]'
                            : isToday
                            ? 'border-2 border-[#7366ff] text-[#7366ff] font-bold'
                            : isPast || isDomingo
                            ? 'text-slate-300 cursor-not-allowed bg-slate-50'
                            : 'hover:bg-[#7366ff]/10 text-[#242934]'
                        }`}
                      >
                        {dia}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Horários */}
              {dataSelecionada && (
                <>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#7366ff]" />
                      <span className="text-sm font-bold text-[#242934]">Escolha o Horário</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {dataSelecionada === hoje ? 'Hoje' : dataSelecionada.split('-').reverse().join('/')}
                    </span>
                  </div>

                  {horariosComStatus.filter((s) => s.disponivel).length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xs text-slate-500 mb-4">
                      ⚠️ Não há mais horários disponíveis para esta data. Por favor selecione outro dia no calendário acima.
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 mb-4">
                      {horariosComStatus.map((item) => (
                        <button
                          key={item.horario}
                          disabled={!item.disponivel}
                          title={item.motivo || ''}
                          onClick={() => setHorarioSelecionado(item.horario)}
                          className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                            horarioSelecionado === item.horario
                              ? 'bg-[#7366ff] text-white shadow-[0_2px_8px_rgba(115,102,255,0.35)]'
                              : !item.disponivel
                              ? 'bg-slate-100 text-slate-300 border border-slate-200/50 cursor-not-allowed line-through'
                              : 'bg-white border border-[#e6edef] text-[#242934] hover:border-[#7366ff]/50 hover:text-[#7366ff]'
                          }`}
                        >
                          {item.horario}
                        </button>
                      ))}
                    </div>
                  )}
                  {horarioSelecionado && (
                    <button
                      onClick={() => setEtapa(4)}
                      className="w-full py-3 rounded-xl text-xs font-bold text-white shadow-[0_4px_12px_rgba(115,102,255,0.35)] flex items-center justify-center gap-2 hover:opacity-90 transition"
                      style={{ background: 'linear-gradient(135deg, #7366ff 0%, #a26cf8 100%)' }}
                    >
                      Continuar →
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* ETAPA 4: Dados do Cliente */}
          {etapa === 4 && (
            <div>
              <button
                onClick={() => setEtapa(3)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#7366ff] mb-3"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Voltar
              </button>

              {/* Resumo */}
              <div className="bg-[#7366ff]/5 border border-[#7366ff]/20 rounded-2xl p-4 mb-4 text-xs">
                <p className="font-bold text-[#242934] mb-2 text-sm">Resumo do Agendamento</p>
                <div className="space-y-1.5 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Serviços ({servicosSelecionados.length}):</span>
                    <span className="font-semibold text-[#242934] text-right">
                      {servicosSelecionados.map((s) => s.nome).join(', ')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Duração Total:</span>
                    <span className="font-semibold text-[#242934]">{duracaoTotal} minutos</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Profissional:</span>
                    <span className="font-semibold text-[#242934]">{profissionalSelecionado?.nome || 'Primeiro disponível'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Data:</span>
                    <span className="font-semibold text-[#242934]">{dataSelecionada.split('-').reverse().join('/')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Horário:</span>
                    <span className="font-semibold text-[#7366ff]">{horarioSelecionado}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#7366ff]/20 pt-1.5 mt-1.5">
                    <span className="text-slate-500 font-semibold">Valor Total:</span>
                    <span className="text-[#7366ff] font-extrabold font-mono text-sm">
                      {empresa.moeda || 'Bs.'} {valorTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleConfirmar} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#242934] mb-1.5">
                    <User className="w-3.5 h-3.5 inline mr-1 text-[#7366ff]" />Seu Nome
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Eduardo"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#242934] mb-1.5">
                    <Phone className="w-3.5 h-3.5 inline mr-1 text-[#7366ff]" />WhatsApp (com DDD)
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ex: (21) 99999-1234"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#242934] mb-1.5">
                    E-mail (opcional)
                  </label>
                  <input
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl text-sm font-extrabold text-white shadow-[0_4px_15px_rgba(115,102,255,0.4)] flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all"
                  style={{ background: 'linear-gradient(135deg, #7366ff 0%, #a26cf8 100%)' }}
                >
                  <CalendarCheck2 className="w-5 h-5" />
                  Confirmar Agendamento!
                </button>
                <p className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Heart className="w-3 h-3 text-[#f73164]" />
                  {empresa.nome} — Pagamento realizado no local
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
