import { createFileRoute } from '@tanstack/react-router';
import {
  AlertTriangle,
  Boxes,
  DollarSign,
  Edit2,
  Globe,
  Package,
  Plus,
  Search,
  ShoppingBag,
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
import type { CategoriaProduto, Produto } from '@/types/agendgest';

export const Route = createFileRoute('/produtos')({
  head: () => ({
    meta: [
      { title: 'Produtos & Estoque — Agendgest' },
      { name: 'description', content: 'Controle de estoque, vendas na comanda, vitrine online e alertas de reposição.' },
    ],
  }),
  component: ProdutosPage,
});

function ProdutosPage() {
  const [produtos, setProdutos] = useState<Produto[]>(agendgestStore.getProdutos());
  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [prodEdicao, setProdEdicao] = useState<Produto | null>(null);

  // Form State
  const [nome, setNome] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [precoCusto, setPrecoCusto] = useState<number>(0);
  const [precoVenda, setPrecoVenda] = useState<number>(0);
  const [estoqueAtual, setEstoqueAtual] = useState<number>(10);
  const [estoqueMinimo, setEstoqueMinimo] = useState<number>(5);
  const [disponivelLoja, setDisponivelLoja] = useState<boolean>(true);
  const [comissaoVendaPercentual, setComissaoVendaPercentual] = useState<number>(10);
  const [categoria, setCategoria] = useState<string>('pomada');
  const [fotoUrl, setFotoUrl] = useState('');
  const [descricao, setDescricao] = useState('');

  useEffect(() => {
    const unsub = agendgestStore.subscribe(() => {
      setProdutos(agendgestStore.getProdutos());
    });
    return () => { unsub(); };
  }, []);

  const produtosFiltrados = produtos.filter(
    (p) =>
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (p.codigo_barras && p.codigo_barras.includes(busca))
  );

  const valorTotalEstoque = produtos.reduce(
    (acc, p) => acc + p.estoque_atual * p.preco_custo,
    0
  );
  const produtosAlerta = produtos.filter((p) => p.estoque_atual <= p.estoque_minimo);

  const abrirModalNovo = () => {
    setProdEdicao(null);
    setNome('');
    setCodigoBarras('');
    setPrecoCusto(20);
    setPrecoVenda(45);
    setEstoqueAtual(10);
    setEstoqueMinimo(3);
    setDisponivelLoja(true);
    setComissaoVendaPercentual(10);
    setCategoria('pomada');
    setFotoUrl('https://images.unsplash.com/photo-1597854710119-a6a3f9e80277?auto=format&fit=crop&w=400&q=80');
    setDescricao('');
    setModalAberto(true);
  };

  const abrirModalEditar = (p: Produto) => {
    setProdEdicao(p);
    setNome(p.nome);
    setCodigoBarras(p.codigo_barras || '');
    setPrecoCusto(p.preco_custo);
    setPrecoVenda(p.preco_venda);
    setEstoqueAtual(p.estoque_atual);
    setEstoqueMinimo(p.estoque_minimo);
    setDisponivelLoja(Boolean(p.disponivel_loja));
    setComissaoVendaPercentual(p.comissao_venda_percentual ?? 10);
    setCategoria(p.categoria || 'pomada');
    setFotoUrl(p.foto_url || '');
    setDescricao(p.descricao || '');
    setModalAberto(true);
  };

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || precoVenda <= 0) {
      toast.error('Informe nome e preço de venda');
      return;
    }

    if (prodEdicao) {
      agendgestStore.updateProduto(prodEdicao.id, {
        nome,
        codigo_barras: codigoBarras || undefined,
        preco_custo: Number(precoCusto),
        preco_venda: Number(precoVenda),
        estoque_atual: Number(estoqueAtual),
        estoque_minimo: Number(estoqueMinimo),
        disponivel_loja: disponivelLoja,
        comissao_venda_percentual: Number(comissaoVendaPercentual),
        categoria,
        foto_url: fotoUrl || undefined,
        descricao: descricao || undefined,
      });
      toast.success('Produto atualizado com sucesso!');
    } else {
      agendgestStore.addProduto({
        id_categoria: 1,
        nome,
        codigo_barras: codigoBarras || undefined,
        preco_custo: Number(precoCusto),
        preco_venda: Number(precoVenda),
        estoque_atual: Number(estoqueAtual),
        estoque_minimo: Number(estoqueMinimo),
        disponivel_loja: disponivelLoja,
        comissao_venda_percentual: Number(comissaoVendaPercentual),
        categoria,
        ativo: true,
        foto_url: fotoUrl || undefined,
        descricao: descricao || undefined,
      });
      toast.success('Produto cadastrado com sucesso!');
    }
    setModalAberto(false);
  };

  return (
    <AgendgestAppShell
      titulo="Produtos & Controle de Estoque"
      subtitulo="Inventário físico, reposição e catálogo sincronizado com a loja online"
    >
      <div className="space-y-4">
        {/* Cards de Métricas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="border-[#e6edef] bg-white shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Total de Itens Cadastrados</p>
                <p className="text-2xl font-black text-[#242934] mt-1">{produtos.length} produtos</p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#7366ff]/10 text-[#7366ff]">
                <Package className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#e6edef] bg-white shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Custo Total em Estoque</p>
                <p className="text-2xl font-black text-[#242934] font-mono mt-1">
                  R$ {valorTotalEstoque.toFixed(2)}
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#54ba4a]/10 text-[#54ba4a]">
                <DollarSign className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#e6edef] bg-white shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Estoque Baixo / Crítico</p>
                <p className="text-2xl font-black text-[#f73164] mt-1">
                  {produtosAlerta.length} itens
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#f73164]/10 text-[#f73164]">
                <AlertTriangle className="size-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Barra Superior */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#e6edef] shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome ou código de barras..."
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
            <Plus className="size-4" /> Novo Produto
          </Button>
        </div>

        {/* Tabela de Produtos */}
        <div className="rounded-3xl border border-[#e6edef] bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-[#e6edef]">
                <tr>
                  <th className="p-4">Produto</th>
                  <th className="p-4">Categoria</th>
                  <th className="p-4 text-center">Loja Online</th>
                  <th className="p-4 text-right">Custo</th>
                  <th className="p-4 text-right">Venda</th>
                  <th className="p-4 text-center">Estoque Atual</th>
                  <th className="p-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6edef]">
                {produtosFiltrados.map((p) => {
                  const alerta = p.estoque_atual <= p.estoque_minimo;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.foto_url || 'https://images.unsplash.com/photo-1597854710119-a6a3f9e80277?auto=format&fit=crop&w=400&q=80'}
                            alt={p.nome}
                            className="size-9 rounded-xl object-cover ring-1 ring-[#e6edef]"
                          />
                          <div>
                            <p className="font-bold text-[#242934] text-xs">{p.nome}</p>
                            {p.codigo_barras && (
                              <p className="text-[10px] text-slate-400 font-mono">
                                EAN: {p.codigo_barras}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="capitalize text-slate-600 font-medium">
                          {p.categoria}
                        </span>
                      </td>

                      <td className="p-4 text-center">
                        {p.disponivel_loja ? (
                          <Badge className="bg-[#7366ff]/10 text-[#7366ff] border-[#7366ff]/20 text-[10px] font-bold">
                            Ativo na Loja
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-slate-400">Apenas Balcão</span>
                        )}
                      </td>

                      <td className="p-4 text-right font-mono text-slate-500">
                        R$ {p.preco_custo.toFixed(2)}
                      </td>

                      <td className="p-4 text-right font-mono font-bold text-[#242934]">
                        R$ {p.preco_venda.toFixed(2)}
                      </td>

                      <td className="p-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-xs font-mono ${
                            alerta
                              ? 'bg-[#f73164]/10 text-[#f73164] border border-[#f73164]/20'
                              : 'bg-[#54ba4a]/10 text-[#54ba4a]'
                          }`}
                        >
                          {p.estoque_atual} un
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => abrirModalEditar(p)}
                          className="h-8 text-xs text-[#7366ff] hover:text-[#5e50f9] hover:bg-[#7366ff]/10 font-bold gap-1"
                        >
                          <Edit2 className="size-3.5" /> Editar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL PRODUTO */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-[460px] bg-white border-[#e6edef] text-[#242934] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <Package className="size-4 text-[#7366ff]" />
              {prodEdicao ? 'Editar Produto' : 'Cadastrar Produto'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Configure preços, estoque e disponibilidade para venda externa na vitrine/loja.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-3 pt-2 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-600">Nome do Produto</Label>
              <Input
                required
                placeholder="Ex: Pomada Modeladora Matte Efeito Seco"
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
                  <option value="pomada">Pomada / Cera</option>
                  <option value="oleo">Óleo / Balm Barba</option>
                  <option value="shampoo">Shampoo / Condicionador</option>
                  <option value="bebida">Bebida / Frigobar</option>
                  <option value="acessorio">Acessório</option>
                  <option value="outro">Outro</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Código de Barras</Label>
                <Input
                  placeholder="789..."
                  value={codigoBarras}
                  onChange={(e) => setCodigoBarras(e.target.value)}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Preço de Custo (R$)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={precoCusto}
                  onChange={(e) => setPrecoCusto(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Preço de Venda (R$)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={precoVenda}
                  onChange={(e) => setPrecoVenda(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-slate-600">Estoque Atual</Label>
                <Input
                  type="number"
                  min="0"
                  required
                  value={estoqueAtual}
                  onChange={(e) => setEstoqueAtual(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Alerta Mínimo</Label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={estoqueMinimo}
                  onChange={(e) => setEstoqueMinimo(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-600">Comissão Venda (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  required
                  value={comissaoVendaPercentual}
                  onChange={(e) => setComissaoVendaPercentual(Number(e.target.value))}
                  className="h-9 text-xs rounded-xl font-mono"
                />
              </div>
            </div>

            <ImageUploadField
              label="Foto do Produto (Arquivo do Celular/PC ou Link)"
              value={fotoUrl}
              onChange={setFotoUrl}
              aspectRatio="square"
              placeholderText="Escolher foto do produto"
            />

            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
              <input
                type="checkbox"
                id="dispLoja"
                checked={disponivelLoja}
                onChange={(e) => setDisponivelLoja(e.target.checked)}
                className="size-4 accent-[#7366ff]"
              />
              <label htmlFor="dispLoja" className="text-xs font-semibold text-[#242934] cursor-pointer">
                Exibir na Loja e Vitrine Online (`/loja`)
              </label>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 rounded-xl shadow-agendgest"
              >
                {prodEdicao ? 'Salvar Alterações' : 'Cadastrar Produto'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AgendgestAppShell>
  );
}
