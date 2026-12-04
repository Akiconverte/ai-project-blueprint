import { createFileRoute } from '@tanstack/react-router';
import {
  Clock,
  DollarSign,
  Edit2,
  Percent,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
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
import type { CategoriaServico, Servico } from '@/types/agendgest';

export const Route = createFileRoute('/servicos')({
  head: () => ({
    meta: [
      { title: 'Serviços & Procedimentos — Agendgest' },
      { name: 'description', content: 'Cardápio de serviços, tempos de execução e comissões dos profissionais.' },
    ],
  }),
  component: ServicosPage,
});

function ServicosPage() {
  const [servicos, setServicos] = useState<Servico[]>(agendgestStore.getServicos());
  const [filtroCategoria, setFiltroCategoria] = useState<string>('todos');
  const [modalAberto, setModalAberto] = useState(false);
  const [servicoEdicao, setServicoEdicao] = useState<Servico | null>(null);

  // Form State
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<string>('cabelo');
  const [preco, setPreco] = useState<number>(45);
  const [duracao, setDuracao] = useState<number>(30);
  const [comissao, setComissao] = useState<number>(50);
  const [descricao, setDescricao] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setServicos(agendgestStore.getServicos());
    });
    return () => { unsub(); };
  }, []);

  const categorias: { key: string; label: string }[] = [
    { key: 'todos', label: 'Todos os Serviços' },
    { key: 'cabelo', label: 'Cabelo' },
    { key: 'barba', label: 'Barba' },
    { key: 'combo', label: 'Combos' },
    { key: 'quimica', label: 'Química & Coloração' },
    { key: 'estetica', label: 'Estética' },
  ];

  const servicosFiltrados = servicos.filter(
    (s) => filtroCategoria === 'todos' || s.categoria === filtroCategoria
  );

  const abrirModalNovo = () => {
    setServicoEdicao(null);
    setNome('');
    setCategoria('cabelo');
    setPreco(50);
    setDuracao(30);
    setComissao(50);
    setDescricao('');
    setFotoUrl('https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=600&q=80');
    setModalAberto(true);
  };

  const abrirModalEditar = (s: Servico) => {
    setServicoEdicao(s);
    setNome(s.nome);
    setCategoria(s.categoria || 'cabelo');
    setPreco(s.preco);
    setDuracao(s.duracao_minutos);
    setComissao(s.comissao_percentual);
    setDescricao(s.descricao || '');
    setFotoUrl(s.foto_url || '');
    setModalAberto(true);
  };

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || preco <= 0) {
      toast.error('Informe nome e valor do serviço');
      return;
    }

    if (servicoEdicao) {
      agendgestStore.updateServico(servicoEdicao.id, {
        nome,
        categoria,
        preco: Number(preco),
        duracao_minutos: Number(duracao),
        comissao_percentual: Number(comissao),
        descricao: descricao || undefined,
        foto_url: fotoUrl || undefined,
      });
      toast.success('Serviço atualizado com sucesso!');
    } else {
      agendgestStore.addServico({
        id_categoria: 1,
        nome,
        categoria,
        preco: Number(preco),
        duracao_minutos: Number(duracao),
        comissao_percentual: Number(comissao),
        ativo: true,
        descricao: descricao || undefined,
        foto_url: fotoUrl || undefined,
      });
      toast.success('Serviço cadastrado com sucesso!');
    }
    setModalAberto(false);
  };

  return (
    <AgendgestAppShell
      titulo="Serviços & Procedimentos"
      subtitulo="Cardápio de serviços, tempos de cadeira e comissões da equipe"
    >
      <div className="space-y-4">
        {/* Barra de Filtros e Novo */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
          <div className="flex flex-wrap gap-1.5">
            {categorias.map((c) => (
              <button
                key={c.key}
                onClick={() => setFiltroCategoria(c.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  filtroCategoria === c.key
                    ? 'bg-[#7366ff] text-white shadow-agendgest'
                    : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#7366ff]/40'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <Button
            size="sm"
            onClick={abrirModalNovo}
            className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-agendgest gap-1.5"
          >
            <Plus className="size-4" /> Novo Serviço
          </Button>
        </div>

        {/* Grid de Serviços */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {servicosFiltrados.map((s) => (
            <Card
              key={s.id}
              className="border-[#e6edef] bg-white overflow-hidden flex flex-col justify-between hover:border-[#7366ff]/40 transition-all shadow-xs rounded-3xl"
            >
              <div>
                <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                  <img
                    src={s.foto_url || 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=600&q=80'}
                    alt={s.nome}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-black text-[#7366ff] shadow-xs">
                    R$ {s.preco.toFixed(2)}
                  </div>
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-[#242934]/80 text-white text-[10px] font-bold backdrop-blur">
                      {s.duracao_minutos} min
                    </Badge>
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-sm text-[#242934]">{s.nome}</h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {s.categoria}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {s.descricao || 'Serviço profissional de alta precisão.'}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0 border-t border-[#e6edef] flex items-center justify-between mt-2">
                <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1">
                  <Percent className="size-3 text-[#7366ff]" /> Comissão: {s.comissao_percentual}%
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => abrirModalEditar(s)}
                  className="h-8 text-xs text-[#7366ff] hover:text-[#5e50f9] hover:bg-[#7366ff]/10 font-bold gap-1"
                >
                  <Edit2 className="size-3.5" /> Editar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* MODAL SERVIÇO */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-[460px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Scissors className="size-4 text-[#7366ff]" />
              {servicoEdicao ? 'Editar Serviço' : 'Cadastrar Novo Serviço'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Configure preço de venda, tempo estimado e comissão paga ao profissional.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-600">Nome do Serviço</Label>
              <Input
                required
                placeholder="Ex: Corte Degradê + Barboterapia"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Categoria</Label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-[#242934]"
                >
                  <option value="cabelo">Cabelo</option>
                  <option value="barba">Barba</option>
                  <option value="combo">Combo</option>
                  <option value="quimica">Química / Coloração</option>
                  <option value="estetica">Estética</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Preço (R$)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={preco}
                  onChange={(e) => setPreco(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Duração (Minutos)</Label>
                <Input
                  type="number"
                  min="5"
                  step="5"
                  required
                  value={duracao}
                  onChange={(e) => setDuracao(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl"
                />
              </div>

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
            </div>

            <ImageUploadField
              label="Foto do Procedimento (Arquivo do Celular/PC ou Link)"
              value={fotoUrl}
              onChange={setFotoUrl}
              aspectRatio="video"
              placeholderText="Escolher foto do serviço"
            />

            <div className="space-y-1">
              <Label className="text-slate-600">Descrição / Detalhes</Label>
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva o procedimento..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff] h-16 resize-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                {servicoEdicao ? 'Salvar Alterações' : 'Cadastrar Serviço'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
