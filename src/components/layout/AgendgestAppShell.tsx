import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  Flame,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Scissors,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { MASTER_ADMIN_EMAIL, isAdmin } from '@/lib/auth-helpers';
import { agendgestStore } from '../../lib/agendgest-store';
import type { Empresa, Profissional, Servico } from '../../types/agendgest';

interface AgendgestAppShellProps {
  children: React.ReactNode;
  titulo?: string;
  subtitulo?: string;
}

export function AgendgestAppShell({ children, titulo, subtitulo }: AgendgestAppShellProps) {
  const routerState = useRouterState();
  const navigate = useNavigate();
  const currentPath = routerState.location.pathname;

  const { user, loading } = useAuth();
  const isMasterAdmin = isAdmin(user?.email);

  useEffect(() => {
    if (!loading && !user) {
      void navigate({ to: '/auth', replace: true });
    }
  }, [loading, user, navigate]);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('aki_pro_supabase_auth_token');
    } catch (_e) {}
    try {
      await supabase.auth.signOut();
    } catch (_e) {}
    toast.info('Sessão encerrada.');
    void navigate({ to: '/auth', replace: true });
  };

  const [empresa, setEmpresa] = useState<Empresa>(agendgestStore.getEmpresa());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalNovoAgendamento, setModalNovoAgendamento] = useState(false);

  // Form states for new appointment
  const [profissionais, setProfissionais] = useState<Profissional[]>(agendgestStore.getProfissionais());
  const [servicos, setServicos] = useState<Servico[]>(agendgestStore.getServicos());
  const [formNomeCliente, setFormNomeCliente] = useState('');
  const [formTelefoneCliente, setFormTelefoneCliente] = useState('');
  const [formProfissionalId, setFormProfissionalId] = useState(profissionais[0]?.id || 1);
  const [formServicoId, setFormServicoId] = useState(servicos[0]?.id || 1);
  const [formData, setFormData] = useState(new Date().toISOString().split('T')[0]);
  const [formHorario, setFormHorario] = useState('10:00');

  useEffect(() => {
    const unsubscribe = agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      setProfissionais(agendgestStore.getProfissionais());
      setServicos(agendgestStore.getServicos());
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const navItems = [
    { label: 'Visão Geral', href: '/', icon: LayoutDashboard },
    { label: 'Agenda & Horários', href: '/agenda', icon: Calendar },
    { label: 'Comandas & PDV', href: '/comandas', icon: DollarSign },
    { label: 'Clientes (CRM)', href: '/clientes', icon: Users },
    { label: 'Serviços & Preços', href: '/servicos', icon: Scissors },
    { label: 'Equipe & Barbeiros', href: '/equipe', icon: Sparkles },
    { label: 'Produtos & Estoque', href: '/produtos', icon: Package },
    { label: 'Financeiro & Caixa', href: '/financeiro', icon: Wallet },
    { label: 'Configurações & VPS', href: '/configuracoes', icon: Settings },
  ];

  const clientLinks = [
    { label: 'Vitrine do Salão', href: '/vitrine', icon: Globe, badge: 'Site' },
    { label: 'Loja de Produtos', href: '/loja', icon: ShoppingBag, badge: 'Vendas' },
    { label: 'Bio Link (Linktree)', href: '/bio', icon: Share2, badge: 'Social' },
    { label: 'Agendamento Online', href: '/agendar', icon: CalendarCheck, badge: 'Cliente' },
  ];

  const handleSalvarAgendamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNomeCliente.trim() || !formTelefoneCliente.trim()) {
      toast.error('Informe o nome e o WhatsApp do cliente');
      return;
    }

    const servico = servicos.find((s) => s.id === Number(formServicoId)) || servicos[0];
    const prof = profissionais.find((p) => p.id === Number(formProfissionalId)) || profissionais[0];
    const horarioFim = agendgestStore.calcularHorarioFim(formHorario, servico?.duracao_minutos || 30);

    const ag = agendgestStore.addAgendamento({
      id_cliente: 'cli_' + Date.now(),
      cliente_nome: formNomeCliente,
      cliente_telefone: formTelefoneCliente,
      id_profissional: prof.id,
      profissional_nome: prof.nome,
      servicos_ids: [servico.id],
      servicos_nomes: [servico.nome],
      data: formData,
      horario_inicio: formHorario,
      horario_fim: horarioFim,
      valor_total: servico.preco,
      status: 'agendado',
      canal: 'balcao',
    });

    if (ag) {
      toast.success(`Agendamento criado com sucesso para ${formNomeCliente}!`);
      setModalNovoAgendamento(false);
      setFormNomeCliente('');
      setFormTelefoneCliente('');
    } else {
      toast.error('Horário conflitante com outro agendamento para este profissional!');
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090c14] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#7366ff] border-t-transparent" />
          <span className="text-xs text-slate-400">Verificando sessão...</span>
        </div>
      </div>
    );
  }

  const userInitials = (user.email?.slice(0, 2) || 'AG').toUpperCase();

  return (
    <div className="flex h-screen bg-[#f7f8f9] text-[#242934] overflow-hidden font-sans">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#242934] text-white border-r border-[#2e374b] shrink-0">
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#2e374b]">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/assets/logo-sem-fundo.png"
              alt="Agendgest"
              className="h-8 max-w-[140px] object-contain drop-shadow"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#7366ff]/20 text-[#a26cf8] border border-[#7366ff]/30">
              v2.0
            </span>
          </Link>
        </div>

        {/* Seletor Multi-Tenant de Estabelecimento SaaS */}
        {isMasterAdmin ? (
          <div className="mx-3 mt-3 p-2.5 rounded-xl bg-[#1d222e] border border-[#2e374b]">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
              <span>Estabelecimento</span>
              <span className="text-[#7366ff] font-mono text-[9px] font-extrabold bg-[#7366ff]/20 px-1.5 py-0.2 rounded">
                Admin Master
              </span>
            </div>
            <select
              value={empresa.id}
              onChange={(e) => {
                const newId = Number(e.target.value);
                agendgestStore.setEmpresaAtiva(newId);
                toast.success(
                  `Alternado para: ${newId === 1 ? '💈 Imperio Barbershop' : '💅 Luminary Studio'}`
                );
              }}
              className="w-full bg-[#242934] text-xs font-bold text-white py-1.5 px-2 rounded-lg border border-[#2e374b] focus:outline-none focus:ring-1 focus:ring-[#7366ff] cursor-pointer"
            >
              <option value={1}>💈 Imperio Barbershop (Barbearia)</option>
              <option value={2}>💅 Luminary Studio (Salão)</option>
            </select>
            <div className="text-[10px] text-slate-400 mt-1.5 flex items-center justify-between">
              <span>{empresa.cidade}</span>
              <span className="text-emerald-400 font-bold">{empresa.moeda || 'Bs.'}</span>
            </div>
          </div>
        ) : (
          <div className="mx-3 mt-3 p-2.5 rounded-xl bg-[#1d222e] border border-[#2e374b]">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">
              Estabelecimento Conectado
            </div>
            <div className="text-xs font-bold text-white">
              {empresa.nome}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
              <span>{empresa.cidade}</span>
              <span className="text-emerald-400 font-bold">{empresa.moeda || 'Bs.'}</span>
            </div>
          </div>
        )}

        {/* Status WhatsApp */}
        <div className="mx-3 mt-2 p-2.5 rounded-xl bg-[#1d222e] border border-[#2e374b] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#54ba4a] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#54ba4a]"></span>
            </span>
            <span className="text-[11px] font-medium text-slate-300">WhatsApp: Pronto</span>
          </div>
          <Link
            to="/configuracoes"
            className="p-1 rounded text-slate-400 hover:text-[#7366ff] transition"
            title="Configurar WhatsApp"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-1 pt-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            Gestão do Salão
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.href);

            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7366ff] text-white shadow-[0_4px_12px_rgba(115,102,255,0.35)]'
                    : 'text-slate-300 hover:bg-[#2d3545] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
              </Link>
            );
          })}

          <div className="px-3 pb-1 pt-4 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            Canais do Cliente
          </div>
          {clientLinks.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7366ff] text-white shadow-[0_4px_12px_rgba(115,102,255,0.35)]'
                    : 'text-slate-300 hover:bg-[#2d3545] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                  {item.badge}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-[#2e374b] flex items-center justify-between bg-[#1d222e]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#7366ff]/20 text-[#7366ff] border border-[#7366ff]/40 flex items-center justify-center font-bold text-xs">
              {userInitials}
            </div>
            <div className="text-xs max-w-[130px] truncate">
              <p className="font-semibold text-slate-200 truncate">{user.email}</p>
              <p className="text-[10px] text-slate-400">{isMasterAdmin ? 'Admin Master' : 'Gestor'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="text-slate-400 hover:text-rose-400 transition p-1.5"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative flex flex-col w-72 bg-[#242934] text-white h-full z-10 border-r border-[#2e374b]">
            <div className="h-16 flex items-center justify-between px-5 border-b border-[#2e374b]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7366ff] to-[#a26cf8] flex items-center justify-center">
                  <Scissors className="w-5 h-5 text-white" />
                </div>
                <span className="font-extrabold text-base text-white">Agendgest</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#2d3545] hover:text-white"
                >
                  <item.icon className="w-4 h-4 text-slate-400" />
                  <span>{item.label}</span>
                </Link>
              ))}

              <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-slate-500 uppercase">Canais Públicos</div>
              {clientLinks.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#2d3545] hover:text-white"
                >
                  <item.icon className="w-4 h-4 text-slate-400" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#e6edef] px-6 flex items-center justify-between z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-extrabold text-[#242934]">{titulo || empresa.nome}</h1>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {empresa.tipo_negocio === 'barbearia' ? '💈 Barbearia' : '💅 Salão de Beleza'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  {subtitulo || `${empresa.bairro}, ${empresa.cidade} • ${empresa.pais || 'Bolívia'} (${empresa.moeda || 'Bs.'})`}
                </p>
              </div>

              {/* Seletor Rápido de Estabelecimento no Header */}
              <div className="hidden xl:flex items-center pl-3 border-l border-slate-200">
                <select
                  value={empresa.id}
                  onChange={(e) => {
                    const newId = Number(e.target.value);
                    agendgestStore.setEmpresaAtiva(newId);
                    toast.success(
                      `Alternado para: ${newId === 1 ? '💈 Imperio Barbershop (Bolívia)' : '💅 Luminary Salón (Bolívia)'}`
                    );
                  }}
                  className="bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 py-1.5 px-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]/20 cursor-pointer shadow-xs transition"
                  title="Trocar estabelecimento ativo no SaaS"
                >
                  <option value={1}>💈 Imperio Barbershop (Equipetrol - SC)</option>
                  <option value={2}>💅 Luminary Studio & Salón (Las Palmas - SC)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/bio"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e6edef] text-xs font-bold text-slate-700 hover:border-[#7366ff] hover:text-[#7366ff] transition"
              title="Abrir Bio Link / Linktree do Salão"
            >
              <Share2 className="w-3.5 h-3.5 text-[#7366ff]" />
              Bio Link
            </Link>
            <Link
              to="/loja"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e6edef] text-xs font-bold text-slate-700 hover:border-[#f73164] hover:text-[#f73164] transition"
              title="Abrir Loja de Produtos"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#f73164]" />
              Loja Virtual
            </Link>
            <Link
              to="/vitrine"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e6edef] text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              title="Ver Site do Salão"
            >
              <Globe className="w-3.5 h-3.5 text-[#7366ff]" />
              Ver Site
            </Link>

            <button
              onClick={() => setModalNovoAgendamento(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7366ff] hover:bg-[#5e50f9] text-white text-xs font-bold shadow-[0_4px_12px_rgba(115,102,255,0.35)] transition"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Agendamento</span>
            </button>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* MODAL NOVO AGENDAMENTO RÁPIDO */}
      {modalNovoAgendamento && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#e6edef]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-[#242934] flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#7366ff]" /> Novo Agendamento
              </h3>
              <button
                onClick={() => setModalNovoAgendamento(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarAgendamento} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">Nome do Cliente</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rodrigo Alcantara"
                  value={formNomeCliente}
                  onChange={(e) => setFormNomeCliente(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">WhatsApp (com DDD)</label>
                <input
                  type="tel"
                  required
                  placeholder="(21) 99999-9999"
                  value={formTelefoneCliente}
                  onChange={(e) => setFormTelefoneCliente(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#242934] mb-1">Profissional</label>
                  <select
                    value={formProfissionalId}
                    onChange={(e) => setFormProfissionalId(Number(e.target.value))}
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
                    value={formServicoId}
                    onChange={(e) => setFormServicoId(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  >
                    {servicos.map((s) => (
                      <option key={s.id} value={s.id}>{s.nome} - R$ {s.preco}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#242934] mb-1">Data</label>
                  <input
                    type="date"
                    required
                    value={formData}
                    onChange={(e) => setFormData(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#242934] mb-1">Horário</label>
                  <input
                    type="time"
                    required
                    value={formHorario}
                    onChange={(e) => setFormHorario(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold transition shadow-agendgest mt-2"
              >
                Confirmar Agendamento
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
