import { createFileRoute } from '@tanstack/react-router';
import {
  Calendar,
  Clock,
  DollarSign,
  Edit2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { agendgestStore } from '@/lib/agendgest-store';
import type { Cliente } from '@/types/agendgest';

export const Route = createFileRoute('/clientes')({
  head: () => ({
    meta: [
      { title: 'Clientes & CRM — Agendgest' },
      { name: 'description', content: 'Base de clientes, histórico de cortes, ticket médio e contato direto via WhatsApp.' },
    ],
  }),
  component: ClientesPage,
});

function ClientesPage() {
  const [empresa, setEmpresa] = useState(agendgestStore.getEmpresa());
  const [clientes, setClientes] = useState<Cliente[]>(agendgestStore.getClientes());
  const [abaAtiva, setAbaAtiva] = useState<'todos' | 'retencao'>('todos');
  const [diasFiltro, setDiasFiltro] = useState<number>(20);
  const [disparandoId, setDisparandoId] = useState<number | null>(null);

  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [clienteEdicao, setClienteEdicao] = useState<Cliente | null>(null);

  // Form State
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const moeda = empresa.moeda || 'Bs.';

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      setClientes(agendgestStore.getClientes());
    });
    return () => { unsub(); };
  }, []);

  const clientesRetencao = agendgestStore.getClientesRetencao(diasFiltro);

  const handleDispararRetorno = async (clienteId: number) => {
    setDisparandoId(clienteId);
    try {
      const res = await agendgestStore.dispararConviteRetornoWhatsApp(clienteId);
      if (res.ok) {
        toast.success(res.status);
      } else {
        toast.error(`Falha no envio: ${res.status}`);
      }
    } finally {
      setDisparandoId(null);
    }
  };

  const clientesFiltrados = clientes.filter((c) => {
    const termo = busca.toLowerCase();
    return (
      c.nome.toLowerCase().includes(termo) ||
      c.telefone.includes(termo) ||
      (c.email && c.email.toLowerCase().includes(termo))
    );
  });

  const abrirModalNovo = () => {
    setClienteEdicao(null);
    setNome('');
    setTelefone('');
    setEmail('');
    setObservacoes('');
    setModalAberto(true);
  };

  const abrirModalEditar = (c: Cliente) => {
    setClienteEdicao(c);
    setNome(c.nome);
    setTelefone(c.telefone);
    setEmail(c.email || '');
    setObservacoes(c.observacao || '');
    setModalAberto(true);
  };

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !telefone.trim()) {
      toast.error('Preencha nome e telefone');
      return;
    }

    if (clienteEdicao) {
      agendgestStore.updateCliente(clienteEdicao.id, {
        nome,
        telefone,
        email: email || '',
        observacao: observacoes || '',
      });
      toast.success('Cliente atualizado com sucesso!');
    } else {
      agendgestStore.addCliente({
        nome,
        telefone,
        email: email || '',
        observacao: observacoes || '',
      });
      toast.success('Cliente cadastrado com sucesso!');
    }
    setModalAberto(false);
  };

  const abrirWhatsApp = (telefone: string, nome: string) => {
    const num = telefone.replace(/\D/g, '');
    const url = `https://wa.me/55${num}?text=Olá ${encodeURIComponent(nome)}, tudo bem? Falamos da Barbearia Braz!`;
    window.open(url, '_blank');
  };

  return (
    <AgendgestAppShell
      titulo="Clientes, CRM & Fidelização"
      subtitulo="Histórico de visitas, ticket acumulado e campanhas automáticas de retenção via WhatsApp"
    >
      <div className="space-y-6">
        {/* NAVEGAÇÃO DE ABAS */}
        <div className="flex border-b border-[#e6edef] gap-6 text-xs font-bold">
          <button
            onClick={() => setAbaAtiva('todos')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition ${
              abaAtiva === 'todos'
                ? 'border-[#7366ff] text-[#7366ff]'
                : 'border-transparent text-slate-400 hover:text-[#242934]'
            }`}
          >
            <Users className="size-4" /> Todos os Clientes ({clientes.length})
          </button>
          <button
            onClick={() => setAbaAtiva('retencao')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition ${
              abaAtiva === 'retencao'
                ? 'border-[#7366ff] text-[#7366ff]'
                : 'border-transparent text-slate-400 hover:text-[#242934]'
            }`}
          >
            <Sparkles className="size-4 text-[#7366ff]" />
            Campanha de Retenção WhatsApp
            {clientesRetencao.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-mono">
                {clientesRetencao.length}
              </span>
            )}
          </button>
        </div>

        {/* CONTEÚDO: TODOS OS CLIENTES */}
        {abaAtiva === 'todos' && (
          <div className="space-y-4">
            {/* Barra Superior */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
              <div className="relative flex-1 max-w-md">
                <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por nome, telefone ou e-mail..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#e6edef] bg-white text-[#242934] focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                />
              </div>

              <Button
                size="sm"
                onClick={abrirModalNovo}
                className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-agendgest gap-1.5"
              >
                <Plus className="size-4" /> Cadastrar Cliente
              </Button>
            </div>

            {/* Tabela de Clientes */}
            <div className="rounded-3xl border border-[#e6edef] bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                    <tr>
                      <th className="p-4">Cliente</th>
                      <th className="p-4">Contato</th>
                      <th className="p-4 text-center">Total Visitas</th>
                      <th className="p-4 text-right">Total Gasto</th>
                      <th className="p-4 text-center">Última Visita</th>
                      <th className="p-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6edef]">
                    {clientesFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-slate-400">
                          Nenhum cliente encontrado.
                        </td>
                      </tr>
                    ) : (
                      clientesFiltrados.map((cli) => (
                        <tr key={cli.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="flex size-9 items-center justify-center rounded-xl bg-[#7366ff]/10 text-[#7366ff] font-black text-xs">
                                {cli.nome.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-[#242934] text-xs">{cli.nome}</p>
                                {cli.observacao && (
                                  <p className="text-[10px] text-slate-400 italic truncate max-w-[200px]">
                                    {cli.observacao}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-4 text-slate-500 font-mono text-xs">
                            <p>{cli.telefone}</p>
                            {cli.email && <p className="text-[10px] text-slate-400">{cli.email}</p>}
                          </td>

                          <td className="p-4 text-center">
                            <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 font-mono text-[10px]">
                              {cli.total_agendamentos || 0} visitas
                            </Badge>
                          </td>

                          <td className="p-4 text-right font-mono font-bold text-[#242934]">
                            {moeda} {(cli.total_gasto || 0).toFixed(2)}
                          </td>

                          <td className="p-4 text-center text-slate-500 font-mono text-[11px]">
                            {cli.ultima_visita || '—'}
                          </td>

                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => abrirWhatsApp(cli.telefone, cli.nome)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#54ba4a] hover:bg-[#54ba4a]/10 transition"
                                title="Conversar no WhatsApp"
                              >
                                <MessageSquare className="size-4" />
                              </button>
                              <button
                                onClick={() => abrirModalEditar(cli)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#7366ff] hover:bg-[#7366ff]/10 transition"
                                title="Editar Dados"
                              >
                                <Edit2 className="size-4" />
                              </button>
                            </div>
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

        {/* CONTEÚDO: CAMPANHA DE RETENÇÃO (WHATSAPP) */}
        {abaAtiva === 'retencao' && (
          <div className="space-y-4">
            {/* Banner Informativo */}
            <div className="p-5 bg-gradient-to-r from-[#7366ff]/10 to-[#54ba4a]/10 border border-[#7366ff]/20 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-[#7366ff] text-white">
                    <Sparkles className="size-4" />
                  </span>
                  <h3 className="font-extrabold text-sm text-[#242934]">
                    Fidelização Automática de Clientes
                  </h3>
                </div>
                <p className="text-xs text-slate-600 max-w-xl">
                  O tempo médio ideal entre cortes de cabelo e barba é de <strong>20 a 30 dias</strong>.
                  Envie um lembrete com 1 clique direto pelo WhatsApp conectado com link para agendamento!
                </p>
              </div>

              <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-slate-200">
                <Clock className="size-4 text-slate-400" />
                <Label className="text-xs text-slate-500 whitespace-nowrap">Sem visita há pelo menos:</Label>
                <select
                  value={diasFiltro}
                  onChange={(e) => setDiasFiltro(Number(e.target.value))}
                  className="h-8 px-2 text-xs font-bold rounded-xl border-slate-200 bg-slate-50 text-[#7366ff]"
                >
                  <option value={15}>15 dias</option>
                  <option value={20}>20 dias</option>
                  <option value={30}>30 dias</option>
                  <option value={45}>45 dias</option>
                </select>
              </div>
            </div>

            {/* Lista de Clientes para Retorno */}
            <div className="rounded-3xl border border-[#e6edef] bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                    <tr>
                      <th className="p-4">Cliente</th>
                      <th className="p-4">Telefone</th>
                      <th className="p-4 text-center">Última Visita</th>
                      <th className="p-4 text-center">Dias Sem Cortar</th>
                      <th className="p-4 text-right">Ação WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6edef]">
                    {clientesRetencao.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-10 text-center text-slate-400">
                          🎉 Excelente! Não há clientes pendentes de retorno com mais de {diasFiltro} dias.
                        </td>
                      </tr>
                    ) : (
                      clientesRetencao.map((cli) => (
                        <tr key={cli.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4">
                            <p className="font-bold text-[#242934] text-xs">{cli.nome}</p>
                            <p className="text-[10px] text-slate-400">Total {cli.total_agendamentos || 0} visitas registradas</p>
                          </td>
                          <td className="p-4 font-mono text-slate-600">
                            {cli.telefone}
                          </td>
                          <td className="p-4 text-center font-mono text-slate-500 text-[11px]">
                            {cli.ultima_visita || 'Sem registro'}
                          </td>
                          <td className="p-4 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                              {cli.dias_sem_visita} dias atrás
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <Button
                              size="sm"
                              onClick={() => handleDispararRetorno(cli.id)}
                              disabled={disparandoId === cli.id}
                              className="h-8 text-xs font-bold rounded-xl bg-[#54ba4a] hover:bg-[#48a33f] text-white shadow-xs gap-1.5"
                            >
                              <Send className="size-3.5" />
                              {disparandoId === cli.id ? 'Enviando...' : 'Convidar p/ Retorno'}
                            </Button>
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

      {/* MODAL CLIENTE */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-[460px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Users className="size-4 text-[#7366ff]" />
              {clienteEdicao ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Mantenha o cadastro atualizado para disparos de WhatsApp e controle de fidelidade.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-600">Nome Completo</Label>
              <Input
                required
                placeholder="Ex: Gabriel Toledo"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">WhatsApp / Celular</Label>
                <Input
                  required
                  placeholder="(21) 98888-7777"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-600">E-mail (Opcional)</Label>
                <Input
                  type="email"
                  placeholder="cliente@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-600">Observações (Preferências de corte, barba, etc.)</Label>
              <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Prefere degradê navalhado na zero, cabelo aparado só em cima."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff] h-16 resize-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                {clienteEdicao ? 'Salvar Alterações' : 'Cadastrar Cliente'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
