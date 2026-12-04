import { createFileRoute } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Filter,
  Package,
  Plus,
  Receipt,
  Scissors,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { agendgestStore, hojeISO } from '@/lib/agendgest-store';
import type { ContaComissao, Profissional, TransacaoFinanceira } from '@/types/agendgest';

export const Route = createFileRoute('/financeiro')({
  head: () => ({
    meta: [
      { title: 'Financeiro & Comissões 2.0 — Agendgest' },
      { name: 'description', content: 'Controle de receitas, despesas, repasse inteligente de comissões e fluxo de caixa.' },
    ],
  }),
  component: FinanceiroPage,
});

function FinanceiroPage() {
  const [abaPrincipal, setAbaPrincipal] = useState<'fluxo' | 'comissoes'>('fluxo');

  // Fluxo de Caixa
  const [transacoes, setTransacoes] = useState<TransacaoFinanceira[]>(
    agendgestStore.getTransacoes()
  );
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  const [modalNovo, setModalNovo] = useState(false);

  // Form State Transação
  const [tipo, setTipo] = useState<'receita' | 'despesa'>('receita');
  const [categoria, setCategoria] = useState('servico');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState<number>(0);
  const [formaPagto, setFormaPagto] = useState('pix');

  // Comissões State
  const [comissoes, setComissoes] = useState<ContaComissao[]>(
    agendgestStore.getComissoes()
  );
  const [profissionais, setProfissionais] = useState<Profissional[]>(
    agendgestStore.getProfissionais()
  );
  const [filtroProfissional, setFiltroProfissional] = useState<number | 'todos'>('todos');
  const [filtroStatusComissao, setFiltroStatusComissao] = useState<'todos' | 'pendente' | 'paga'>('todos');

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setTransacoes(agendgestStore.getTransacoes());
      setComissoes(agendgestStore.getComissoes());
      setProfissionais(agendgestStore.getProfissionais());
    });
    return () => { unsub(); };
  }, []);

  // Cálculos do Fluxo
  const totalReceitas = transacoes
    .filter((t) => t.tipo === 'receita')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalDespesas = transacoes
    .filter((t) => t.tipo === 'despesa')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalComissoesPagas = transacoes
    .filter((t) => t.tipo === 'despesa' && (t.categoria as string) === 'Comissão')
    .reduce((acc, t) => acc + t.valor, 0);

  const saldoLiquido = totalReceitas - totalDespesas;

  const transacoesFiltradas = transacoes.filter((t) => {
    if (filtroTipo === 'receita') return t.tipo === 'receita';
    if (filtroTipo === 'despesa') return t.tipo === 'despesa';
    return true;
  });

  // Cálculos de Comissões
  const comissoesPendentes = comissoes.filter((c) => c.status === 'pendente');
  const totalComissaoPendente = comissoesPendentes.reduce((acc, c) => acc + c.valor_comissao, 0);
  const totalComissaoQuitada = comissoes
    .filter((c) => c.status === 'paga')
    .reduce((acc, c) => acc + c.valor_comissao, 0);

  const comissoesFiltradas = comissoes.filter((c) => {
    if (filtroProfissional !== 'todos' && c.id_profissional !== filtroProfissional) return false;
    if (filtroStatusComissao !== 'todos' && c.status !== filtroStatusComissao) return false;
    return true;
  });

  const handleSalvarTransacao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim() || valor <= 0) {
      toast.error('Informe descrição e valor válido');
      return;
    }

    agendgestStore.addTransacao({
      tipo,
      categoria: categoria as any,
      descricao,
      valor: Number(valor),
      data_vencimento: hojeISO(),
      data_pagamento: hojeISO(),
      status: 'pago',
      forma_pagamento: formaPagto as any,
    });

    toast.success('Lançamento financeiro registrado com sucesso!');
    setModalNovo(false);
    setDescricao('');
    setValor(0);
  };

  const handlePagarComissaoIndividual = (c: ContaComissao) => {
    agendgestStore.pagarComissao(c.id);
    toast.success(`Comissão de R$ ${c.valor_comissao.toFixed(2)} repassada para ${c.profissional_nome}!`);
  };

  const handlePagarTodasDoProfissional = (profId: number, nome: string) => {
    const pendentes = comissoes.filter((c) => c.id_profissional === profId && c.status === 'pendente');
    if (pendentes.length === 0) {
      toast.info(`Não há comissões pendentes para ${nome}.`);
      return;
    }
    const total = pendentes.reduce((acc, c) => acc + c.valor_comissao, 0);
    agendgestStore.pagarTodasComissoesProfissional(profId);
    toast.success(`Repasse integral de R$ ${total.toFixed(2)} liquidado para ${nome}!`);
  };

  return (
    <AgendgestAppShell
      titulo="Financeiro & Comissões 2.0"
      subtitulo="Fluxo de caixa em tempo real, DRE simplificada e repasse inteligente de comissões"
    >
      <div className="space-y-6">
        {/* ABAS SUPERIORES */}
        <div className="flex gap-2 border-b border-[#e6edef] pb-2">
          <button
            onClick={() => setAbaPrincipal('fluxo')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              abaPrincipal === 'fluxo'
                ? 'bg-[#7366ff] text-white shadow-agendgest'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Wallet className="size-4" /> Fluxo de Caixa & Lançamentos
          </button>

          <button
            onClick={() => setAbaPrincipal('comissoes')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              abaPrincipal === 'comissoes'
                ? 'bg-[#7366ff] text-white shadow-agendgest'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Scissors className="size-4" /> Gestão de Comissões 2.0
            {comissoesPendentes.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#f73164] text-white">
                {comissoesPendentes.length}
              </span>
            )}
          </button>
        </div>

        {/* ======================= ABA 1: FLUXO DE CAIXA ======================= */}
        {abaPrincipal === 'fluxo' && (
          <div className="space-y-6">
            {/* Cards de Métricas em Estilo Agendgest Oficial */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Total de Receitas
                  </CardTitle>
                  <div className="rounded-xl bg-[#54ba4a]/10 p-2 text-[#54ba4a]">
                    <ArrowUpRight className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#54ba4a] font-mono">
                    R$ {totalReceitas.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Serviços e produtos vendidos</p>
                </CardContent>
              </Card>

              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Total de Despesas
                  </CardTitle>
                  <div className="rounded-xl bg-[#f73164]/10 p-2 text-[#f73164]">
                    <ArrowDownRight className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#f73164] font-mono">
                    R$ {totalDespesas.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Custos fixos e comissões pagas</p>
                </CardContent>
              </Card>

              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Saldo Líquido em Caixa
                  </CardTitle>
                  <div className="rounded-xl bg-[#7366ff]/10 p-2 text-[#7366ff]">
                    <Wallet className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-black font-mono ${
                      saldoLiquido >= 0 ? 'text-[#7366ff]' : 'text-rose-500'
                    }`}
                  >
                    R$ {saldoLiquido.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Resultado operacional do salão</p>
                </CardContent>
              </Card>

              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Comissões Pendentes
                  </CardTitle>
                  <div className="rounded-xl bg-[#f73164]/10 p-2 text-[#f73164]">
                    <Receipt className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#f73164] font-mono">
                    R$ {totalComissaoPendente.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">A repassar aos barbeiros</p>
                </CardContent>
              </Card>
            </div>

            {/* Barra de Filtro e Novo Lançamento */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
              <div className="flex gap-2">
                <button
                  onClick={() => setFiltroTipo('todos')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    filtroTipo === 'todos'
                      ? 'bg-[#7366ff] text-white shadow-agendgest'
                      : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#7366ff]/40'
                  }`}
                >
                  Todos os Lançamentos
                </button>
                <button
                  onClick={() => setFiltroTipo('receita')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    filtroTipo === 'receita'
                      ? 'bg-[#54ba4a] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#54ba4a]/40'
                  }`}
                >
                  Entradas (Receitas)
                </button>
                <button
                  onClick={() => setFiltroTipo('despesa')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    filtroTipo === 'despesa'
                      ? 'bg-[#f73164] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#f73164]/40'
                  }`}
                >
                  Saídas (Despesas)
                </button>
              </div>

              <Button
                size="sm"
                onClick={() => setModalNovo(true)}
                className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-agendgest gap-1.5"
              >
                <Plus className="size-4" /> Novo Lançamento Manual
              </Button>
            </div>

            {/* Tabela de Transações */}
            <div className="rounded-3xl border border-[#e6edef] bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                    <tr>
                      <th className="p-4">Descrição / Origem</th>
                      <th className="p-4">Categoria</th>
                      <th className="p-4">Forma de Pagamento</th>
                      <th className="p-4">Data</th>
                      <th className="p-4 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6edef]">
                    {transacoesFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-10 text-center text-slate-400">
                          Nenhum lançamento encontrado para este filtro.
                        </td>
                      </tr>
                    ) : (
                      transacoesFiltradas.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex size-8 items-center justify-center rounded-xl font-bold ${
                                  t.tipo === 'receita'
                                    ? 'bg-[#54ba4a]/10 text-[#54ba4a]'
                                    : 'bg-[#f73164]/10 text-[#f73164]'
                                }`}
                              >
                                {t.tipo === 'receita' ? (
                                  <ArrowUpRight className="size-4" />
                                ) : (
                                  <ArrowDownRight className="size-4" />
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-[#242934] text-xs">{t.descricao}</p>
                                {t.comanda_id && (
                                  <p className="text-[10px] text-slate-400 font-mono">
                                    Ref. Comanda #{t.comanda_id}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <Badge
                              variant="outline"
                              className="text-[10px] font-bold bg-slate-50 text-slate-600 border-[#e6edef] capitalize"
                            >
                              {t.categoria}
                            </Badge>
                          </td>

                          <td className="p-4">
                            <span className="text-slate-600 font-semibold uppercase text-[11px]">
                              {t.forma_pagamento?.replace('_', ' ') || 'PIX'}
                            </span>
                          </td>

                          <td className="p-4 font-mono text-slate-500 text-[11px]">{t.data_pagamento || t.data_vencimento || t.data}</td>

                          <td className="p-4 text-right">
                            <span
                              className={`font-mono font-black text-sm ${
                                t.tipo === 'receita' ? 'text-[#54ba4a]' : 'text-[#f73164]'
                              }`}
                            >
                              {t.tipo === 'receita' ? '+' : '-'} R$ {t.valor.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================= ABA 2: COMISSÕES 2.0 ======================= */}
        {abaPrincipal === 'comissoes' && (
          <div className="space-y-6">
            {/* Cards de Métricas de Comissões */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Pendente de Pagamento
                  </CardTitle>
                  <div className="rounded-xl bg-[#f73164]/10 p-2 text-[#f73164]">
                    <Clock className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#f73164] font-mono">
                    R$ {totalComissaoPendente.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {comissoesPendentes.length} procedimentos aguardando repasse
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Total Já Repassado
                  </CardTitle>
                  <div className="rounded-xl bg-[#54ba4a]/10 p-2 text-[#54ba4a]">
                    <CheckCircle2 className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#54ba4a] font-mono">
                    R$ {totalComissaoQuitada.toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Comissões pagas e liquidadas</p>
                </CardContent>
              </Card>

              <Card className="border-[#e6edef] bg-white shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Total Acumulado
                  </CardTitle>
                  <div className="rounded-xl bg-[#7366ff]/10 p-2 text-[#7366ff]">
                    <Scissors className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-black text-[#7366ff] font-mono">
                    R$ {(totalComissaoPendente + totalComissaoQuitada).toFixed(2)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Produção geral dos profissionais
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Painel por Profissional com Liquidação Rápida */}
            <div className="bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-xs font-black text-[#242934] uppercase tracking-wider flex items-center gap-2">
                  <Users className="size-4 text-[#7366ff]" /> Resumo por Profissional & Ações Rápidas
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {profissionais.map((prof) => {
                  const pendentesDoProf = comissoes.filter(
                    (c) => c.id_profissional === prof.id && c.status === 'pendente'
                  );
                  const totalPendente = pendentesDoProf.reduce((a, b) => a + b.valor_comissao, 0);

                  return (
                    <div
                      key={prof.id}
                      className="p-3.5 rounded-2xl border border-[#e6edef] bg-slate-50 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={prof.foto_url}
                          alt={prof.nome}
                          className="size-10 rounded-xl object-cover ring-2 ring-[#7366ff]/20"
                        />
                        <div>
                          <p className="font-bold text-xs text-[#242934]">{prof.nome}</p>
                          <p className="text-[10px] text-slate-400">
                            {prof.cargo} • Comissão Base {prof.comissao_percentual}%
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <div>
                          <p className="text-[10px] text-slate-400">A Receber:</p>
                          <p className="font-black text-xs font-mono text-[#f73164]">
                            R$ {totalPendente.toFixed(2)}
                          </p>
                        </div>

                        <Button
                          size="sm"
                          disabled={pendentesDoProf.length === 0}
                          onClick={() => handlePagarTodasDoProfissional(prof.id, prof.nome)}
                          className="h-8 text-[11px] font-bold bg-[#54ba4a] hover:bg-[#48a33f] text-white rounded-xl shadow-xs gap-1 disabled:opacity-40"
                        >
                          <Check className="size-3.5" /> Pagar Repasse ({pendentesDoProf.length})
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Barra de Filtros da Tabela */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filtroProfissional}
                  onChange={(e) =>
                    setFiltroProfissional(
                      e.target.value === 'todos' ? 'todos' : Number(e.target.value)
                    )
                  }
                  className="h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                >
                  <option value="todos">Todos os Profissionais</option>
                  {profissionais.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>

                <div className="flex gap-1">
                  <button
                    onClick={() => setFiltroStatusComissao('todos')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      filtroStatusComissao === 'todos'
                        ? 'bg-[#7366ff] text-white shadow-agendgest'
                        : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#7366ff]/40'
                    }`}
                  >
                    Todas
                  </button>
                  <button
                    onClick={() => setFiltroStatusComissao('pendente')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      filtroStatusComissao === 'pendente'
                        ? 'bg-[#f73164] text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#f73164]/40'
                    }`}
                  >
                    Pendentes ({comissoesPendentes.length})
                  </button>
                  <button
                    onClick={() => setFiltroStatusComissao('paga')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      filtroStatusComissao === 'paga'
                        ? 'bg-[#54ba4a] text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#54ba4a]/40'
                    }`}
                  >
                    Pagas
                  </button>
                </div>
              </div>
            </div>

            {/* Tabela Detalhada de Comissões */}
            <div className="rounded-3xl border border-[#e6edef] bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                    <tr>
                      <th className="p-4">Profissional</th>
                      <th className="p-4">Origem / Descrição</th>
                      <th className="p-4">Cliente</th>
                      <th className="p-4 text-center">Tipo</th>
                      <th className="p-4 text-right">Valor Base</th>
                      <th className="p-4 text-center">% Comissão</th>
                      <th className="p-4 text-right">A Repassar</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6edef]">
                    {comissoesFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-10 text-center text-slate-400">
                          Nenhuma conta de comissão encontrada para este filtro.
                        </td>
                      </tr>
                    ) : (
                      comissoesFiltradas.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4 font-bold text-[#242934] text-xs">
                            {c.profissional_nome}
                          </td>

                          <td className="p-4">
                            <p className="font-bold text-[#242934]">{c.descricao}</p>
                            <p className="text-[10px] text-slate-400 font-mono">Data: {c.data_criacao}</p>
                          </td>

                          <td className="p-4 text-slate-600 font-medium">
                            {c.cliente_nome || 'Cliente Balcão'}
                          </td>

                          <td className="p-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.tipo === 'servico'
                                  ? 'bg-[#7366ff]/10 text-[#7366ff]'
                                  : 'bg-[#54ba4a]/10 text-[#54ba4a]'
                              }`}
                            >
                              {c.tipo === 'servico' ? (
                                <>
                                  <Scissors className="size-3" /> Serviço
                                </>
                              ) : (
                                <>
                                  <Package className="size-3" /> Produto
                                </>
                              )}
                            </span>
                          </td>

                          <td className="p-4 text-right font-mono text-slate-600 font-semibold">
                            R$ {c.valor_base.toFixed(2)}
                          </td>

                          <td className="p-4 text-center font-mono font-bold text-[#7366ff]">
                            {c.percentual_comissao}%
                          </td>

                          <td className="p-4 text-right font-mono font-black text-[#242934]">
                            R$ {c.valor_comissao.toFixed(2)}
                          </td>

                          <td className="p-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                c.status === 'paga'
                                  ? 'bg-[#54ba4a]/10 text-[#54ba4a] border border-[#54ba4a]/20'
                                  : 'bg-[#f73164]/10 text-[#f73164] border border-[#f73164]/20'
                              }`}
                            >
                              {c.status === 'paga' ? 'Paga' : 'Pendente'}
                            </span>
                          </td>

                          <td className="p-4 text-right">
                            {c.status === 'pendente' ? (
                              <Button
                                size="sm"
                                onClick={() => handlePagarComissaoIndividual(c)}
                                className="h-7 text-[10px] font-bold bg-[#7366ff] hover:bg-[#6254f5] text-white rounded-lg px-2.5 shadow-xs"
                              >
                                Pagar
                              </Button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-medium flex items-center justify-end gap-1">
                                <Check className="size-3 text-[#54ba4a]" /> Liquidada
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL NOVO LANÇAMENTO MANUAL */}
      <Dialog open={modalNovo} onOpenChange={setModalNovo}>
        <DialogContent className="sm:max-w-[420px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <DollarSign className="size-4 text-[#7366ff]" /> Novo Lançamento de Caixa
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Registre uma despesa (ex: aluguel, luz, reposição) ou receita avulsa.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvarTransacao} className="space-y-3 pt-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTipo('receita')}
                className={`py-2 rounded-xl text-xs font-bold transition border ${
                  tipo === 'receita'
                    ? 'bg-[#54ba4a] text-white border-[#54ba4a]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                + Receita (Entrada)
              </button>
              <button
                type="button"
                onClick={() => setTipo('despesa')}
                className={`py-2 rounded-xl text-xs font-bold transition border ${
                  tipo === 'despesa'
                    ? 'bg-[#f73164] text-white border-[#f73164]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                - Despesa (Saída)
              </button>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-600">Descrição do Lançamento</Label>
              <Input
                required
                placeholder="Ex: Compra de lâminas e toalhas descartáveis"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Valor (R$)</Label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={valor}
                  onChange={(e) => setValor(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Forma de Pagamento</Label>
                <select
                  value={formaPagto}
                  onChange={(e) => setFormaPagto(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                >
                  <option value="pix">PIX</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="cartao_debito">Cartão Débito</option>
                  <option value="cartao_credito">Cartão Crédito</option>
                </select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                Salvar Lançamento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
