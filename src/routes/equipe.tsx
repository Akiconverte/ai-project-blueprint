import { createFileRoute } from '@tanstack/react-router';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Edit2,
  Mail,
  Percent,
  Phone,
  Plus,
  Receipt,
  Scissors,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { agendgestStore } from '@/lib/agendgest-store';
import type { ContaComissao, Profissional } from '@/types/agendgest';

export const Route = createFileRoute('/equipe')({
  head: () => ({
    meta: [
      { title: 'Equipe & Barbeiros — Agendgest' },
      { name: 'description', content: 'Gerenciamento dos profissionais, horários de atendimento e comissões.' },
    ],
  }),
  component: EquipePage,
});

function EquipePage() {
  const [empresa, setEmpresa] = useState(agendgestStore.getEmpresa());
  const [profissionais, setProfissionais] = useState<Profissional[]>(agendgestStore.getProfissionais());
  const [comissoes, setComissoes] = useState<ContaComissao[]>(agendgestStore.getComissoes());
  const [abaAtiva, setAbaAtiva] = useState<'profissionais' | 'comissoes'>('profissionais');

  // Filtros Comissões
  const [filtroProfComissao, setFiltroProfComissao] = useState<string>('todos');
  const [filtroStatusComissao, setFiltroStatusComissao] = useState<string>('todos');

  const [modalAberto, setModalAberto] = useState(false);
  const [profEdicao, setProfEdicao] = useState<Profissional | null>(null);

  // Form
  const [nome, setNome] = useState('');
  const [cargo, setCargo] = useState('Barbeiro');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [comissao, setComissao] = useState<number>(50);
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFim, setHoraFim] = useState('19:00');
  const [fotoUrl, setFotoUrl] = useState('');

  const moeda = empresa.moeda || 'Bs.';

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      setProfissionais(agendgestStore.getProfissionais());
      setComissoes(agendgestStore.getComissoes());
    });
    return () => { unsub(); };
  }, []);

  const handlePagarComissao = (id: number) => {
    agendgestStore.pagarComissao(id);
    toast.success('Comissão quitada com sucesso!');
  };

  const handlePagarTodas = (profId: number) => {
    const total = agendgestStore.pagarTodasComissoesProfissional(profId);
    if (total > 0) {
      toast.success(`Todas as comissões pagas! Total repassado: ${moeda} ${total.toFixed(2)}`);
    } else {
      toast.info('Não há comissões pendentes para este profissional.');
    }
  };

  const comissoesFiltradas = comissoes.filter((c) => {
    const matchProf = filtroProfComissao === 'todos' || String(c.id_profissional) === filtroProfComissao;
    const matchStatus = filtroStatusComissao === 'todos' || c.status === filtroStatusComissao;
    return matchProf && matchStatus;
  });

  const totalProduzido = comissoesFiltradas.reduce((acc, c) => acc + c.valor_base, 0);
  const totalRepassePendente = comissoesFiltradas
    .filter((c) => c.status === 'pendente')
    .reduce((acc, c) => acc + c.valor_comissao, 0);
  const totalRepassePago = comissoesFiltradas
    .filter((c) => c.status === 'paga')
    .reduce((acc, c) => acc + c.valor_comissao, 0);
  const totalRetidoCasa = totalProduzido - (totalRepassePendente + totalRepassePago);

  const abrirModalNovo = () => {
    setProfEdicao(null);
    setNome('');
    setCargo('Barbeiro');
    setTelefone('');
    setEmail('');
    setComissao(50);
    setHoraInicio('09:00');
    setHoraFim('19:00');
    setFotoUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80');
    setModalAberto(true);
  };

  const abrirModalEditar = (p: Profissional) => {
    setProfEdicao(p);
    setNome(p.nome);
    setCargo(p.cargo);
    setTelefone(p.telefone);
    setEmail(p.email || '');
    setComissao(p.comissao_percentual ?? 50);
    setHoraInicio(p.horario_inicio);
    setHoraFim(p.horario_fim);
    setFotoUrl(p.foto_url);
    setModalAberto(true);
  };

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !telefone.trim()) {
      toast.error('Informe nome e telefone do profissional');
      return;
    }

    if (profEdicao) {
      agendgestStore.updateProfissional(profEdicao.id, {
        nome,
        cargo,
        telefone,
        email: email || '',
        comissao_percentual: Number(comissao),
        horario_inicio: horaInicio,
        horario_fim: horaFim,
        foto_url: fotoUrl,
      });
      toast.success('Profissional atualizado com sucesso!');
    } else {
      agendgestStore.addProfissional({
        nome,
        cargo,
        telefone,
        email: email || '',
        comissao_percentual: Number(comissao),
        cor_agenda: '#7366ff',
        ativo: true,
        dias_atendimento: [1, 2, 3, 4, 5, 6],
        horario_inicio: horaInicio,
        horario_fim: horaFim,
        foto_url: fotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      });
      toast.success('Profissional cadastrado com sucesso!');
    }
    setModalAberto(false);
  };

  return (
    <AgendgestAppShell
      titulo="Equipe & Comissões"
      subtitulo="Cadastro de barbeiros, horários de expediente e extrato profissional de comissionamento"
    >
      <div className="space-y-6">
        {/* NAVEGAÇÃO DE ABAS */}
        <div className="flex border-b border-[#e6edef] gap-6 text-xs font-bold">
          <button
            onClick={() => setAbaAtiva('profissionais')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition ${
              abaAtiva === 'profissionais'
                ? 'border-[#7366ff] text-[#7366ff]'
                : 'border-transparent text-slate-400 hover:text-[#242934]'
            }`}
          >
            <Users className="size-4" /> Profissionais Ativos ({profissionais.length})
          </button>
          <button
            onClick={() => setAbaAtiva('comissoes')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition ${
              abaAtiva === 'comissoes'
                ? 'border-[#7366ff] text-[#7366ff]'
                : 'border-transparent text-slate-400 hover:text-[#242934]'
            }`}
          >
            <Receipt className="size-4" /> Extrato de Comissões & Repasses
          </button>
        </div>

        {/* CONTEÚDO: ABA PROFISSIONAIS */}
        {abaAtiva === 'profissionais' && (
          <div className="space-y-4">
            {/* Barra Superior */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
              <p className="text-xs text-slate-500 font-medium">
                Total de <span className="font-bold text-[#242934]">{profissionais.length} profissionais</span> com agenda ativa.
              </p>

              <Button
                size="sm"
                onClick={abrirModalNovo}
                className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-agendgest gap-1.5"
              >
                <Plus className="size-4" /> Cadastrar Profissional
              </Button>
            </div>

            {/* Grid de Profissionais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {profissionais.map((p) => (
                <Card
                  key={p.id}
                  className="border-[#e6edef] bg-white overflow-hidden hover:border-[#7366ff]/40 transition-all shadow-xs rounded-3xl"
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={p.foto_url}
                        alt={p.nome}
                        className="size-16 rounded-2xl object-cover ring-2 ring-[#7366ff]/20 shadow-xs"
                      />
                      <div className="space-y-0.5">
                        <h3 className="font-extrabold text-sm text-[#242934]">{p.nome}</h3>
                        <p className="text-xs text-[#7366ff] font-bold">{p.cargo}</p>
                        <p className="text-[11px] text-slate-400">{p.telefone}</p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                          <Percent className="size-3 text-[#7366ff]" /> Comissão Padrão
                        </span>
                        <span className="font-bold text-[#242934]">{p.comissao_percentual}%</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                          <Clock className="size-3 text-[#7366ff]" /> Expediente
                        </span>
                        <span className="font-mono text-slate-700 font-semibold">
                          {p.horario_inicio} às {p.horario_fim}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <Badge className="bg-[#54ba4a]/10 text-[#54ba4a] border-[#54ba4a]/20 text-[10px] font-bold">
                        Disponível para Agendamento
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => abrirModalEditar(p)}
                        className="h-8 text-xs text-[#7366ff] hover:text-[#5e50f9] hover:bg-[#7366ff]/10 font-bold gap-1"
                      >
                        <Edit2 className="size-3.5" /> Editar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* CONTEÚDO: ABA COMISSÕES (ESTILO GENDO) */}
        {abaAtiva === 'comissoes' && (
          <div className="space-y-4">
            {/* Cards de Resumo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-white rounded-2xl border border-[#e6edef] shadow-xs">
                <span className="text-[11px] text-slate-400 font-medium block">Total Produzido</span>
                <span className="text-xl font-extrabold text-[#242934] font-mono mt-1 block">
                  {moeda} {totalProduzido.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">Faturamento bruto gerado</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-[#e6edef] shadow-xs">
                <span className="text-[11px] text-rose-500 font-semibold block">Comissões a Pagar (Pendente)</span>
                <span className="text-xl font-extrabold text-rose-600 font-mono mt-1 block">
                  {moeda} {totalRepassePendente.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">Repasses em aberto</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-[#e6edef] shadow-xs">
                <span className="text-[11px] text-emerald-600 font-semibold block">Total Já Quitado</span>
                <span className="text-xl font-extrabold text-emerald-600 font-mono mt-1 block">
                  {moeda} {totalRepassePago.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">Comissões pagas à equipe</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-[#e6edef] shadow-xs">
                <span className="text-[11px] text-[#7366ff] font-semibold block">Lucro Retido da Casa</span>
                <span className="text-xl font-extrabold text-[#7366ff] font-mono mt-1 block">
                  {moeda} {totalRetidoCasa.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">Saldo pós-repasses</span>
              </div>
            </div>

            {/* Barra de Filtro e Quitação */}
            <div className="p-4 bg-white rounded-2xl border border-[#e6edef] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-slate-500">Profissional:</Label>
                  <select
                    value={filtroProfComissao}
                    onChange={(e) => setFiltroProfComissao(e.target.value)}
                    className="h-8 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                  >
                    <option value="todos">Todos os Profissionais</option>
                    {profissionais.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Label className="text-xs text-slate-500">Status:</Label>
                  <select
                    value={filtroStatusComissao}
                    onChange={(e) => setFiltroStatusComissao(e.target.value)}
                    className="h-8 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                  >
                    <option value="todos">Todos os Status</option>
                    <option value="pendente">Apenas Pendentes</option>
                    <option value="paga">Apenas Pagas</option>
                  </select>
                </div>
              </div>

              {filtroProfComissao !== 'todos' && totalRepassePendente > 0 && (
                <Button
                  size="sm"
                  onClick={() => handlePagarTodas(Number(filtroProfComissao))}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 px-3 rounded-xl gap-1.5 shadow-sm"
                >
                  <CheckCircle2 className="size-3.5" /> Quitar Todas as Pendências ({moeda} {totalRepassePendente.toFixed(2)})
                </Button>
              )}
            </div>

            {/* Tabela de Comissões */}
            <div className="bg-white rounded-2xl border border-[#e6edef] shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/70 border-b border-[#e6edef] text-slate-400 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="p-3.5">Data / Ref</th>
                      <th className="p-3.5">Profissional</th>
                      <th className="p-3.5">Descrição</th>
                      <th className="p-3.5 text-right">Valor Bruto</th>
                      <th className="p-3.5 text-center">% Comissão</th>
                      <th className="p-3.5 text-right">Repasse</th>
                      <th className="p-3.5 text-center">Status</th>
                      <th className="p-3.5 text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comissoesFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          Nenhum lançamento de comissão encontrado para os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      comissoesFiltradas.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-3.5 text-slate-600 font-mono">
                            {c.data_criacao}
                          </td>
                          <td className="p-3.5 font-bold text-[#242934]">
                            {c.profissional_nome}
                          </td>
                          <td className="p-3.5 text-slate-600">
                            {c.descricao}
                          </td>
                          <td className="p-3.5 font-mono text-right font-medium text-slate-700">
                            {moeda} {c.valor_base.toFixed(2)}
                          </td>
                          <td className="p-3.5 text-center font-bold text-[#7366ff]">
                            {c.percentual_comissao}%
                          </td>
                          <td className="p-3.5 font-mono font-extrabold text-right text-emerald-600">
                            {moeda} {c.valor_comissao.toFixed(2)}
                          </td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.status === 'paga'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {c.status === 'paga' ? 'PAGA' : 'PENDENTE'}
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            {c.status === 'pendente' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePagarComissao(c.id)}
                                className="h-7 text-[11px] font-bold rounded-lg text-emerald-600 border-emerald-200 hover:bg-emerald-50 px-2"
                              >
                                Quitar
                              </Button>
                            ) : (
                              <span className="text-slate-300 font-mono text-[11px]">—</span>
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

      {/* MODAL PROFISSIONAL */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-[460px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <UserCheck className="size-4 text-[#7366ff]" />
              {profEdicao ? 'Editar Profissional' : 'Novo Profissional'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Cadastre horários de expediente e a comissão padrão para os cálculos do financeiro.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-3 pt-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Nome</Label>
                <Input
                  required
                  placeholder="Ex: Matheus Lima"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-600">Cargo / Especialidade</Label>
                <Input
                  required
                  placeholder="Ex: Barbeiro Sênior"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Telefone / WhatsApp</Label>
                <Input
                  required
                  placeholder="(21) 97777-6666"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-600">E-mail</Label>
                <Input
                  type="email"
                  placeholder="barbeiro@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Comissão (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={comissao}
                  onChange={(e) => setComissao(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-600">Início</Label>
                <Input
                  type="time"
                  required
                  value={horaInicio}
                  onChange={(e) => setHoraInicio(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-600">Término</Label>
                <Input
                  type="time"
                  required
                  value={horaFim}
                  onChange={(e) => setHoraFim(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            <ImageUploadField
              label="Foto do Profissional (Arquivo do Celular/PC ou Link)"
              value={fotoUrl}
              onChange={setFotoUrl}
              aspectRatio="square"
              placeholderText="Escolher foto do barbeiro"
            />

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                {profEdicao ? 'Salvar Alterações' : 'Cadastrar Profissional'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
