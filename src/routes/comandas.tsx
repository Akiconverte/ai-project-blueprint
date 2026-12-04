import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Check,
  CheckCircle2,
  DollarSign,
  Lock,
  Plus,
  Printer,
  Receipt,
  Scissors,
  Search,
  ShoppingBag,
  Trash2,
  Unlock,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { agendgestStore } from '@/lib/agendgest-store';
import type { CaixaSessao, Comanda, Produto, Profissional, Servico } from '@/types/agendgest';

export const Route = createFileRoute('/comandas')({
  head: () => ({
    meta: [
      { title: 'Comandas & PDV — Agendgest' },
      { name: 'description', content: 'Gestão de comandas, adição de serviços e produtos e fechamento de conta.' },
    ],
  }),
  component: ComandasPage,
});

function ComandasPage() {
  const [empresa, setEmpresa] = useState(agendgestStore.getEmpresa());
  const [comandas, setComandas] = useState<Comanda[]>(agendgestStore.getComandas());
  const [profissionais, setProfissionais] = useState<Profissional[]>(agendgestStore.getProfissionais());
  const [servicos, setServicos] = useState<Servico[]>(agendgestStore.getServicos());
  const [produtos, setProdutos] = useState<Produto[]>(agendgestStore.getProdutos());

  const moeda = empresa.moeda || 'Bs.';

  const [comandaAtivaId, setComandaAtivaId] = useState<number | null>(comandas[0]?.id || null);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('aberta');

  // Caixa PDV State
  const [caixa, setCaixa] = useState<CaixaSessao | null>(agendgestStore.getCaixaAtual());
  const [modalAbrirCaixa, setModalAbrirCaixa] = useState(false);
  const [saldoInicialInput, setSaldoInicialInput] = useState('200');
  const [modalSangria, setModalSangria] = useState(false);
  const [modalSuprimento, setModalSuprimento] = useState(false);
  const [movValor, setMovValor] = useState('');
  const [movMotivo, setMovMotivo] = useState('');
  const [modalFecharCaixa, setModalFecharCaixa] = useState(false);
  const [saldoInformadoInput, setSaldoInformadoInput] = useState('');
  const [obsFechamento, setObsFechamento] = useState('');

  // Modais Comanda
  const [modalNovaComanda, setModalNovaComanda] = useState(false);
  const [nomeClienteNovo, setNomeClienteNovo] = useState('');

  const [modalFechar, setModalFechar] = useState(false);
  const [formaPagto, setFormaPagto] = useState<string>('pix');
  const [desconto, setDesconto] = useState<number>(0);

  // Form adicionar item
  const [tipoItem, setTipoItem] = useState<'servico' | 'produto'>('servico');
  const [itemId, setItemId] = useState<string>('');
  const [profissionalId, setProfissionalId] = useState<string>('');
  const [qtd, setQtd] = useState<number>(1);

  useEffect(() => {
    return agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      const lista = agendgestStore.getComandas();
      setComandas(lista);
      setProfissionais(agendgestStore.getProfissionais());
      setServicos(agendgestStore.getServicos());
      setProdutos(agendgestStore.getProdutos());
      setCaixa(agendgestStore.getCaixaAtual());
      if (comandaAtivaId && !lista.some((c) => c.id === comandaAtivaId)) {
        setComandaAtivaId(lista[0]?.id || null);
      }
    });
  }, [comandaAtivaId]);

  const comandaAtiva = comandas.find((c) => c.id === comandaAtivaId);

  const comandasFiltradas = comandas.filter((c) => {
    const matchBusca =
      (c.cliente_nome || '').toLowerCase().includes(busca.toLowerCase()) ||
      String(c.numero || c.id || '').toLowerCase().includes(busca.toLowerCase());
    const matchStatus = filtroStatus === 'todos' || c.status === filtroStatus;
    return matchBusca && matchStatus;
  });

  const handleAbrirNovaComanda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeClienteNovo.trim()) {
      toast.error('Informe o nome do cliente');
      return;
    }
    const c = agendgestStore.abrirComanda(nomeClienteNovo);
    toast.success(`Comanda #${c.numero} aberta com sucesso!`);
    setComandaAtivaId(c.id);
    setNomeClienteNovo('');
    setModalNovaComanda(false);
  };

  const handleAdicionarItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comandaAtiva || comandaAtiva.status !== 'aberta') return;
    if (!itemId) {
      toast.error('Selecione um serviço ou produto');
      return;
    }

    if (tipoItem === 'servico') {
      const serv = servicos.find((s) => s.id === Number(itemId));
      if (!serv) return;
      const prof = profissionais.find((p) => p.id === Number(profissionalId)) || profissionais[0];
      agendgestStore.addItemComanda(comandaAtiva.id, {
        id: 'item_' + Date.now(),
        tipo: 'servico',
        item_id: serv.id,
        nome: serv.nome,
        quantidade: 1,
        preco_unitario: serv.preco,
        subtotal: serv.preco,
        profissional_id: prof.id,
        profissional_nome: prof.nome,
      });
      toast.success(`${serv.nome} adicionado à comanda!`);
    } else {
      const prod = produtos.find((p) => p.id === Number(itemId));
      if (!prod) return;
      if (prod.estoque_atual < qtd) {
        toast.error(`Estoque insuficiente. Restam apenas ${prod.estoque_atual} unidades.`);
        return;
      }
      agendgestStore.addItemComanda(comandaAtiva.id, {
        id: 'item_' + Date.now(),
        tipo: 'produto',
        item_id: prod.id,
        nome: prod.nome,
        quantidade: qtd,
        preco_unitario: prod.preco_venda,
        subtotal: prod.preco_venda * qtd,
      });
      toast.success(`${qtd}x ${prod.nome} adicionado!`);
    }

    setItemId('');
    setQtd(1);
  };

  const handleRemoverItem = (itemId: string) => {
    if (!comandaAtiva || comandaAtiva.status !== 'aberta') return;
    agendgestStore.removeItemComanda(comandaAtiva.id, itemId);
    toast.success('Item removido da comanda.');
  };

  const handleFecharComanda = () => {
    if (!comandaAtiva) return;
    agendgestStore.fecharComanda(comandaAtiva.id, formaPagto, Number(desconto) || 0);
    toast.success(`Comanda #${comandaAtiva.numero} recebida e finalizada com sucesso!`);
    setModalFechar(false);
  };

  const handleAbrirCaixa = () => {
    const val = Number(saldoInicialInput) || 0;
    agendgestStore.abrirCaixa(val, 'Abertura de caixa pelo operador');
    toast.success(`Caixa aberto com fundo inicial de ${moeda} ${val.toFixed(2)}!`);
    setModalAbrirCaixa(false);
  };

  const handleRegistrarMov = (tipo: 'sangria' | 'suprimento') => {
    const val = Number(movValor) || 0;
    if (val <= 0 || !movMotivo.trim()) {
      toast.error('Informe um valor válido e o motivo da movimentação.');
      return;
    }
    const res = agendgestStore.registrarMovimentacaoCaixa(tipo, val, movMotivo);
    if (res) {
      toast.success(`${tipo === 'sangria' ? 'Sangria (Retirada)' : 'Suprimento (Aporte)'} registrado!`);
      setMovValor('');
      setMovMotivo('');
      setModalSangria(false);
      setModalSuprimento(false);
    } else {
      toast.error('O caixa precisa estar aberto para registrar movimentações.');
    }
  };

  const handleConfirmarFecharCaixa = () => {
    const informado = Number(saldoInformadoInput) || 0;
    const res = agendgestStore.fecharCaixa(informado, obsFechamento);
    if (res) {
      toast.success('Caixa fechado com sucesso! Relatório gerado.');
      setModalFecharCaixa(false);
    }
  };

  const saldoGavetaEsperado = caixa
    ? caixa.saldo_inicial + caixa.total_dinheiro + caixa.total_suprimentos - caixa.total_sangrias
    : 0;

  return (
    <AgendgestAppShell
      titulo="Comandas & Ponto de Venda (PDV)"
      subtitulo="Lançamento de procedimentos, venda de produtos e fechamento integrado de caixa"
    >
      {/* BARRA DE CAIXA DIÁRIO (PDV) */}
      <div className="mb-6 p-4 rounded-2xl border border-[#e6edef] bg-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${caixa ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
              <Wallet className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#242934]">Caixa do Dia</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${caixa ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {caixa ? '● ABERTO' : '○ FECHADO'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {caixa ? `Aberto às ${caixa.data_abertura.split(' ')[1] || '08:30'} • Fundo: ${moeda} ${caixa.saldo_inicial.toFixed(2)}` : 'Abra o caixa para operar pagamentos e gaveta'}
              </p>
            </div>
          </div>

          {caixa && (
            <div className="flex flex-wrap items-center gap-2 text-xs border-l border-slate-200 pl-4">
              <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Gaveta (Dinheiro)</span>
                <span className="font-extrabold text-[#242934] font-mono">{moeda} {saldoGavetaEsperado.toFixed(2)}</span>
              </div>
              <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block font-medium">Cartões & PIX</span>
                <span className="font-extrabold text-[#7366ff] font-mono">
                  {moeda} {(caixa.total_pix + caixa.total_cartao_debito + caixa.total_cartao_credito).toFixed(2)}
                </span>
              </div>
              {caixa.total_sangrias > 0 && (
                <div className="bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100">
                  <span className="text-[10px] text-rose-500 block font-medium">Sangrias</span>
                  <span className="font-extrabold text-rose-600 font-mono">-{moeda} {caixa.total_sangrias.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {caixa ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalSangria(true)}
                className="h-8 text-xs font-semibold rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <ArrowDownRight className="size-3.5 mr-1" /> Sangria
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalSuprimento(true)}
                className="h-8 text-xs font-semibold rounded-xl text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              >
                <ArrowUpRight className="size-3.5 mr-1" /> Suprimento
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setSaldoInformadoInput(String(saldoGavetaEsperado));
                  setModalFecharCaixa(true);
                }}
                className="h-8 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-900 text-white"
              >
                <Lock className="size-3.5 mr-1" /> Fechar Caixa
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => setModalAbrirCaixa(true)}
              className="h-8 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              <Unlock className="size-3.5 mr-1" /> Abrir Caixa Diário
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUNA ESQUERDA: LISTA DE COMANDAS */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#242934] flex items-center gap-2">
              <Receipt className="size-4 text-[#7366ff]" /> Comandas do Dia
            </h2>
            <Button
              size="sm"
              onClick={() => setModalNovaComanda(true)}
              className="h-8 bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold gap-1 text-xs rounded-xl shadow-agendgest"
            >
              <Plus className="size-3.5" /> Nova Comanda
            </Button>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar cliente ou comanda..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#e6edef] bg-white focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
              />
            </div>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-xl border border-[#e6edef] bg-white font-semibold text-[#242934]"
            >
              <option value="aberta">Abertas</option>
              <option value="paga">Pagas</option>
              <option value="todos">Todas</option>
            </select>
          </div>

          <div className="space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
            {comandasFiltradas.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-2xl border border-[#e6edef]">
                Nenhuma comanda encontrada.
              </div>
            ) : (
              comandasFiltradas.map((c) => {
                const ativa = c.id === comandaAtivaId;
                return (
                  <div
                    key={c.id}
                    onClick={() => setComandaAtivaId(c.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      ativa
                        ? 'border-[#7366ff] bg-[#7366ff]/5 shadow-xs ring-1 ring-[#7366ff]/30'
                        : 'border-[#e6edef] bg-white hover:border-[#7366ff]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-black text-[#7366ff] font-mono">
                        #{c.numero}
                      </span>
                      <Badge
                        className={`text-[10px] font-bold ${
                          c.status === 'aberta'
                            ? 'bg-[#7366ff]/10 text-[#7366ff] border-[#7366ff]/20'
                            : 'bg-[#54ba4a]/10 text-[#54ba4a] border-[#54ba4a]/20'
                        }`}
                      >
                        {c.status === 'aberta' ? 'Aberta' : 'Paga'}
                      </Badge>
                    </div>

                    <p className="text-xs font-bold text-[#242934] truncate mb-1">
                      {c.cliente_nome}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{c.itens.length} {c.itens.length === 1 ? 'item' : 'itens'}</span>
                      <span className="font-mono font-black text-[#242934] text-xs">
                        {moeda} {c.valor_total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* COLUNA DIREITA: DETALHES DA COMANDA ATIVA */}
        <div className="lg:col-span-8">
          {comandaAtiva ? (
            <div className="space-y-4 rounded-3xl border border-[#e6edef] bg-white p-6 shadow-xs">
              {/* Header Comanda */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e6edef]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#7366ff]/10 px-2 py-0.5 font-mono text-xs font-black text-[#7366ff]">
                      #{comandaAtiva.numero}
                    </span>
                    <h3 className="text-base font-extrabold text-[#242934]">
                      {comandaAtiva.cliente_nome}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Aberta em: {comandaAtiva.dt_abertura} {comandaAtiva.hr_abertura || ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {comandaAtiva.status === 'aberta' ? (
                    <Button
                      onClick={() => setModalFechar(true)}
                      className="bg-[#54ba4a] hover:bg-[#48a33f] text-white font-bold text-xs h-9 rounded-xl shadow-xs gap-1.5"
                    >
                      <CheckCircle2 className="size-4" /> Fechar & Receber
                    </Button>
                  ) : (
                    <Badge className="bg-[#54ba4a]/15 text-[#54ba4a] text-xs font-bold px-3 py-1">
                      Comanda Paga ({comandaAtiva.forma_pagamento?.toUpperCase()})
                    </Badge>
                  )}
                </div>
              </div>

              {/* Adicionar Itens se a comanda estiver aberta */}
              {comandaAtiva.status === 'aberta' && (
                <form onSubmit={handleAdicionarItem} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#242934] flex items-center gap-1.5">
                      <Plus className="size-3.5 text-[#7366ff]" /> Adicionar à Comanda
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => { setTipoItem('servico'); setItemId(''); }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition ${
                          tipoItem === 'servico' ? 'bg-[#7366ff] text-white' : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Serviço
                      </button>
                      <button
                        type="button"
                        onClick={() => { setTipoItem('produto'); setItemId(''); }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition ${
                          tipoItem === 'produto' ? 'bg-[#7366ff] text-white' : 'text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Produto Físico
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <select
                        value={itemId}
                        onChange={(e) => setItemId(e.target.value)}
                        className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                      >
                        <option value="">Selecione o {tipoItem === 'servico' ? 'serviço' : 'produto'}...</option>
                        {tipoItem === 'servico'
                          ? servicos.map((s) => (
                              <option key={s.id} value={s.id}>{s.nome} — {moeda} {s.preco.toFixed(2)}</option>
                            ))
                          : produtos.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nome} — {moeda} {p.preco_venda.toFixed(2)} ({p.estoque_atual} em estoque)
                              </option>
                            ))}
                      </select>
                    </div>

                    {tipoItem === 'servico' ? (
                      <div>
                        <select
                          value={profissionalId}
                          onChange={(e) => setProfissionalId(e.target.value)}
                          className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                        >
                          <option value="">Barbeiro executor...</option>
                          {profissionais.map((p) => (
                            <option key={p.id} value={p.id}>{p.nome}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          value={qtd}
                          onChange={(e) => setQtd(Number(e.target.value))}
                          className="w-20 h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white text-center font-bold"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          className="flex-1 bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold h-9 rounded-xl shadow-agendgest"
                        >
                          Inserir
                        </Button>
                      </div>
                    )}
                  </div>

                  {tipoItem === 'servico' && (
                    <Button
                      type="submit"
                      size="sm"
                      className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold h-9 rounded-xl shadow-agendgest"
                    >
                      Adicionar Procedimento
                    </Button>
                  )}
                </form>
              )}

              {/* Tabela de Itens Lançados */}
              <div className="rounded-2xl border border-[#e6edef] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                    <tr>
                      <th className="p-3">Item / Descrição</th>
                      <th className="p-3">Tipo</th>
                      <th className="p-3">Executor</th>
                      <th className="p-3 text-center">Qtd</th>
                      <th className="p-3 text-right">Unitário</th>
                      <th className="p-3 text-right">Subtotal</th>
                      {comandaAtiva.status === 'aberta' && <th className="p-3 w-8"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6edef]">
                    {comandaAtiva.itens.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">
                          Nenhum item lançado nesta comanda.
                        </td>
                      </tr>
                    ) : (
                      comandaAtiva.itens.map((it) => (
                        <tr key={it.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-[#242934]">{it.nome}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              it.tipo === 'servico' ? 'bg-[#7366ff]/10 text-[#7366ff]' : 'bg-[#f73164]/10 text-[#f73164]'
                            }`}>
                              {it.tipo === 'servico' ? 'Serviço' : 'Produto'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{it.profissional_nome || '—'}</td>
                          <td className="p-3 text-center font-bold">{it.quantidade}</td>
                          <td className="p-3 text-right font-mono text-slate-500">
                            {moeda} {it.preco_unitario.toFixed(2)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-[#242934]">
                            {moeda} {it.subtotal.toFixed(2)}
                          </td>
                          {comandaAtiva.status === 'aberta' && (
                            <td className="p-3 text-center">
                              <button
                                onClick={() => handleRemoverItem(it.id)}
                                className="text-slate-400 hover:text-rose-500 transition"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Resumo Financeiro da Comanda */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="text-xs text-slate-400">
                  {comandaAtiva.desconto > 0 && (
                    <p>Desconto concedido: {moeda} {comandaAtiva.desconto.toFixed(2)}</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Total a Pagar</span>
                  <span className="text-2xl font-black text-[#7366ff] font-mono">
                    {moeda} {comandaAtiva.valor_total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-16 text-center text-xs text-slate-400 bg-white rounded-3xl border border-[#e6edef]">
              Selecione uma comanda na lista para visualizar ou lançar itens.
            </div>
          )}
        </div>
      </div>

      {/* MODAL NOVA COMANDA */}
      <Dialog open={modalNovaComanda} onOpenChange={setModalNovaComanda}>
        <DialogContent className="sm:max-w-[400px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Receipt className="size-4 text-[#7366ff]" /> Abrir Nova Comanda
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Inicie uma comanda no balcão para lançamento de serviços e produtos.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAbrirNovaComanda} className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Nome do Cliente</Label>
              <Input
                required
                placeholder="Ex: Marcus Vinicius"
                value={nomeClienteNovo}
                onChange={(e) => setNomeClienteNovo(e.target.value)}
                className="text-xs h-9 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                Abrir Comanda
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL FECHAR COMANDA */}
      <Dialog open={modalFechar} onOpenChange={setModalFechar}>
        <DialogContent className="sm:max-w-[420px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="size-4 text-[#54ba4a]" /> Receber & Fechar Comanda
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Escolha a forma de pagamento e registre a receita no financeiro.
            </DialogDescription>
          </DialogHeader>

          {comandaAtiva && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-slate-400 block">Total da Comanda</span>
                  <span className="text-xl font-black text-[#242934] font-mono">
                    {moeda} {(comandaAtiva.subtotal - (desconto || 0)).toFixed(2)}
                  </span>
                </div>
                <Badge className="bg-[#54ba4a]/10 text-[#54ba4a] font-bold">Pronto para receber</Badge>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-600">Forma de Pagamento</Label>
                <select
                  value={formaPagto}
                  onChange={(e) => setFormaPagto(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                >
                  <option value="pix">QR / Transferência Bancária</option>
                  <option value="cartao_debito">Cartão de Débito</option>
                  <option value="cartao_credito">Cartão de Crédito</option>
                  <option value="dinheiro">Efetivo / Dinheiro</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-600">Desconto em {moeda}</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={desconto}
                  onChange={(e) => setDesconto(Number(e.target.value))}
                  className="text-xs h-9 rounded-xl font-mono"
                />
              </div>

              <DialogFooter>
                <Button
                  onClick={handleFecharComanda}
                  className="w-full bg-[#54ba4a] hover:bg-[#48a33f] text-white font-bold text-xs h-9 rounded-xl shadow-xs"
                >
                  Confirmar Pagamento e Finalizar
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL ABRIR CAIXA */}
      <Dialog open={modalAbrirCaixa} onOpenChange={setModalAbrirCaixa}>
        <DialogContent className="sm:max-w-[380px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Unlock className="size-4 text-emerald-600" /> Abertura de Caixa Diário
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Informe o fundo de troco inicial disponível na gaveta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Fundo Inicial ({moeda})</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={saldoInicialInput}
                onChange={(e) => setSaldoInicialInput(e.target.value)}
                placeholder="200.00"
                className="text-sm font-mono h-9 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button
                onClick={handleAbrirCaixa}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 rounded-xl"
              >
                Confirmar e Abrir Caixa
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL SANGRIA */}
      <Dialog open={modalSangria} onOpenChange={setModalSangria}>
        <DialogContent className="sm:max-w-[380px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2 text-rose-600">
              <ArrowDownRight className="size-4" /> Registrar Sangria (Retirada)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Saída de dinheiro físico da gaveta do caixa.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Valor da Retirada ({moeda})</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={movValor}
                onChange={(e) => setMovValor(e.target.value)}
                placeholder="Ex: 50.00"
                className="text-sm font-mono h-9 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Motivo / Destino</Label>
              <Input
                type="text"
                value={movMotivo}
                onChange={(e) => setMovMotivo(e.target.value)}
                placeholder="Ex: Compra de materiais de limpeza"
                className="text-xs h-9 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button
                onClick={() => handleRegistrarMov('sangria')}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs h-9 rounded-xl"
              >
                Registrar Sangria
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL SUPRIMENTO */}
      <Dialog open={modalSuprimento} onOpenChange={setModalSuprimento}>
        <DialogContent className="sm:max-w-[380px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2 text-emerald-600">
              <ArrowUpRight className="size-4" /> Registrar Suprimento (Aporte)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Entrada manual de dinheiro físico para reforço de troco.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Valor do Aporte ({moeda})</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={movValor}
                onChange={(e) => setMovValor(e.target.value)}
                placeholder="Ex: 100.00"
                className="text-sm font-mono h-9 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-slate-600">Motivo</Label>
              <Input
                type="text"
                value={movMotivo}
                onChange={(e) => setMovMotivo(e.target.value)}
                placeholder="Ex: Reforço de troco notas de 10"
                className="text-xs h-9 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button
                onClick={() => handleRegistrarMov('suprimento')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 rounded-xl"
              >
                Registrar Suprimento
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL FECHAR CAIXA */}
      <Dialog open={modalFecharCaixa} onOpenChange={setModalFecharCaixa}>
        <DialogContent className="sm:max-w-[440px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Lock className="size-4 text-slate-700" /> Fechamento de Caixa Diário
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Conferência dos valores registrados e apuração da gaveta.
            </DialogDescription>
          </DialogHeader>

          {caixa && (
            <div className="space-y-3 pt-2 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Fundo de Abertura:</span>
                  <span className="font-mono font-semibold">{moeda} {caixa.saldo_inicial.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Entradas em Dinheiro:</span>
                  <span className="font-mono font-semibold text-emerald-600">+{moeda} {caixa.total_dinheiro.toFixed(2)}</span>
                </div>
                {caixa.total_suprimentos > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Suprimentos de Gaveta:</span>
                    <span className="font-mono font-semibold text-emerald-600">+{moeda} {caixa.total_suprimentos.toFixed(2)}</span>
                  </div>
                )}
                {caixa.total_sangrias > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Sangrias / Retiradas:</span>
                    <span className="font-mono font-semibold text-rose-600">-{moeda} {caixa.total_sangrias.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-[#242934]">
                  <span>Saldo Esperado em Dinheiro:</span>
                  <span className="font-mono text-sm text-[#7366ff]">{moeda} {saldoGavetaEsperado.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block">PIX / QR Code:</span>
                  <span className="font-mono font-bold text-slate-700">{moeda} {caixa.total_pix.toFixed(2)}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block">Cartões (Déb./Créd.):</span>
                  <span className="font-mono font-bold text-slate-700">
                    {moeda} {(caixa.total_cartao_debito + caixa.total_cartao_credito).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-600">Dinheiro Contado na Gaveta ({moeda})</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={saldoInformadoInput}
                  onChange={(e) => setSaldoInformadoInput(e.target.value)}
                  className="text-sm font-mono font-bold h-9 rounded-xl"
                />
                {saldoInformadoInput !== '' && (
                  <p className="text-[11px] font-semibold mt-1">
                    {Number(saldoInformadoInput) - saldoGavetaEsperado === 0 ? (
                      <span className="text-emerald-600">✓ Caixa conferido perfeitamente sem divergência.</span>
                    ) : Number(saldoInformadoInput) - saldoGavetaEsperado > 0 ? (
                      <span className="text-sky-600">
                        Sobra de {moeda} {(Number(saldoInformadoInput) - saldoGavetaEsperado).toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-rose-500">
                        Falta de {moeda} {Math.abs(Number(saldoInformadoInput) - saldoGavetaEsperado).toFixed(2)}
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-slate-600">Observação do Fechamento</Label>
                <Input
                  type="text"
                  value={obsFechamento}
                  onChange={(e) => setObsFechamento(e.target.value)}
                  placeholder="Ex: Turno encerrado sem pendências"
                  className="text-xs h-9 rounded-xl"
                />
              </div>

              <DialogFooter>
                <Button
                  onClick={handleConfirmarFecharCaixa}
                  className="w-full bg-slate-900 hover:bg-black text-white font-bold text-xs h-9 rounded-xl"
                >
                  Encerrar Caixa Diário
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
