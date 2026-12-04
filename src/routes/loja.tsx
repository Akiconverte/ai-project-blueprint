import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { agendgestStore } from '../lib/agendgest-store';
import type { Produto } from '../types/agendgest';

export const Route = createFileRoute('/loja')({
  component: LojaPage,
});

function LojaPage() {
  const empresa = agendgestStore.getEmpresa();
  const todosProdutos = agendgestStore.getProdutos().filter((p) => p.ativo);
  const categorias = ['Todos', ...new Set(todosProdutos.map((p) => p.categoria_nome).filter(Boolean))];

  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [carrinho, setCarrinho] = useState<{ produto: Produto; qtd: number }[]>([]);
  const [drawerAberto, setDrawerAberto] = useState(false);

  // Form Checkout
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [opcaoEntrega, setOpcaoEntrega] = useState<'retirar_salao' | 'entrega'>('retirar_salao');
  const [formaPagto, setFormaPagto] = useState('pix');
  const [pedidoConcluido, setPedidoConcluido] = useState(false);

  const produtosFiltrados = todosProdutos.filter((p) => {
    const matchCat = categoriaAtiva === 'Todos' || p.categoria_nome === categoriaAtiva;
    const matchBusca = p.nome.toLowerCase().includes(busca.toLowerCase()) || (p.descricao || '').toLowerCase().includes(busca.toLowerCase());
    return matchCat && matchBusca;
  });

  const adicionarAoCarrinho = (p: Produto) => {
    setCarrinho((prev) => {
      const idx = prev.findIndex((i) => i.produto.id === p.id);
      if (idx !== -1) {
        if (prev[idx].qtd >= p.estoque_atual) {
          toast.error(`Estoque máximo atingido (${p.estoque_atual} un.)`);
          return prev;
        }
        const updated = [...prev];
        updated[idx].qtd += 1;
        toast.success(`+1 ${p.nome} adicionado!`);
        return updated;
      }
      toast.success(`${p.nome} adicionado ao carrinho!`);
      return [...prev, { produto: p, qtd: 1 }];
    });
    setDrawerAberto(true);
  };

  const alterarQtd = (pId: number, delta: number) => {
    setCarrinho((prev) =>
      prev
        .map((i) => {
          if (i.produto.id === pId) {
            const n = i.qtd + delta;
            return n > 0 ? { ...i, qtd: Math.min(n, i.produto.estoque_atual) } : null;
          }
          return i;
        })
        .filter(Boolean) as { produto: Produto; qtd: number }[]
    );
  };

  const total = carrinho.reduce((acc, i) => acc + i.produto.preco_venda * i.qtd, 0);

  const finalizarPedido = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteNome.trim() || !clienteTelefone.trim()) {
      toast.error('Informe seu nome e WhatsApp!');
      return;
    }
    if (carrinho.length === 0) return;

    const itens = carrinho.map((i) => ({ produtoId: i.produto.id, quantidade: i.qtd }));
    const res = agendgestStore.realizarPedidoVitrine(itens, clienteNome, formaPagto);

    if (res.sucesso) {
      setPedidoConcluido(true);
      toast.success('Reserva efetuada com sucesso!');

      const msg =
        `*NOVO PEDIDO NA LOJA - ${empresa.nome}*\n` +
        `👤 Cliente: ${clienteNome}\n` +
        `📱 WhatsApp: ${clienteTelefone}\n` +
        `📦 Entrega: ${opcaoEntrega === 'retirar_salao' ? 'Retirar no Salão' : 'Entrega a combinar'}\n` +
        `💳 Pagamento: ${formaPagto.toUpperCase()}\n\n` +
        `*Itens:*\n` +
        carrinho.map((i) => `• ${i.qtd}x ${i.produto.nome} - ${empresa.moeda || 'Bs.'} ${(i.produto.preco_venda * i.qtd).toFixed(2)}`).join('\n') +
        `\n\n*Total a pagar: ${empresa.moeda || 'Bs.'} ${total.toFixed(2)}*`;

      const waUrl = `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank');
    } else {
      toast.error(res.mensagem);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f9] text-[#242934]">
      {/* Topo */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#e6edef] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/vitrine" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-[#7366ff] transition">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-sm font-black text-[#242934] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#f73164]" /> Loja Oficial • {empresa.nome}
              </h1>
              <p className="text-[11px] text-slate-400">Produtos para cabelo, barba e estilo</p>
            </div>
          </div>

          <button
            onClick={() => setDrawerAberto(true)}
            className="relative px-3.5 py-2 rounded-xl bg-[#7366ff] text-white text-xs font-bold shadow-agendgest flex items-center gap-2 hover:bg-[#6254f5] transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Carrinho</span>
            {carrinho.length > 0 && (
              <span className="bg-[#f73164] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                {carrinho.reduce((a, b) => a + b.qtd, 0)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Banner da Loja */}
        <div className="bg-gradient-to-r from-[#242934] to-[#1d222e] rounded-3xl p-6 mb-6 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-md">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#f73164]/20 text-[#f73164] border border-[#f73164]/30 mb-2">
              <Sparkles className="w-3 h-3" /> Venda dentro e fora do estabelecimento
            </span>
            <h2 className="text-xl md:text-2xl font-black">Produtos de Barbearia Profissional</h2>
            <p className="text-xs text-slate-300 mt-1 max-w-lg">
              Reserve online com PIX ou pague diretamente no balcão da barbearia ao realizar seu procedimento.
            </p>
          </div>
          <Link
            to="/agendar"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition shrink-0"
          >
            Quer cortar também? Agende aqui →
          </Link>
        </div>

        {/* Barra de Busca & Filtros */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por pomada, óleo, shampoo..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#e6edef] bg-white focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categorias.map((cat) => (
              <button
                key={cat as string}
                onClick={() => setCategoriaAtiva(cat as string)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  categoriaAtiva === cat
                    ? 'bg-[#7366ff] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-[#e6edef] hover:border-[#7366ff]/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de Produtos */}
        {produtosFiltrados.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#e6edef] p-12 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-sm text-[#242934]">Nenhum produto encontrado</h3>
            <p className="text-xs text-slate-400 mt-1">Tente buscar por outro termo ou categoria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {produtosFiltrados.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border border-[#e6edef] p-4 flex flex-col justify-between hover:shadow-md hover:border-[#7366ff]/40 transition group"
              >
                <div>
                  <div className="h-44 rounded-xl bg-slate-50 overflow-hidden mb-3 border border-slate-100 flex items-center justify-center relative">
                    {prod.foto_url ? (
                      <img src={prod.foto_url} alt={prod.nome} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    ) : (
                      <Package className="w-8 h-8 text-slate-300" />
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#242934]/80 text-white backdrop-blur-xs">
                      {prod.categoria_nome || 'Geral'}
                    </span>
                  </div>

                  <h3 className="font-bold text-xs text-[#242934] mb-1 line-clamp-1 group-hover:text-[#7366ff] transition">
                    {prod.nome}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mb-3">
                    {prod.descricao || 'Produto de uso profissional com acabamento perfeito.'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Preço</span>
                      <span className="text-base font-black text-[#7366ff] font-mono">
                        R$ {prod.preco_venda.toFixed(2)}
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      prod.estoque_atual <= prod.estoque_minimo ? 'bg-[#ffaa05]/15 text-[#ffaa05]' : 'bg-[#54ba4a]/15 text-[#54ba4a]'
                    }`}>
                      {prod.estoque_atual} unid.
                    </span>
                  </div>

                  <button
                    onClick={() => adicionarAoCarrinho(prod)}
                    className="w-full py-2.5 rounded-xl bg-[#242934] hover:bg-[#7366ff] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar ao Carrinho
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Drawer / Modal do Carrinho */}
      {drawerAberto && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#e6edef] mb-4">
                <h3 className="font-black text-base text-[#242934] flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#7366ff]" /> Carrinho de Compras
                </h3>
                <button
                  onClick={() => setDrawerAberto(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              {pedidoConcluido ? (
                <div className="py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-[#54ba4a]/10 text-[#54ba4a] mx-auto flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="font-black text-lg text-[#242934] mb-1">Pedido Enviado!</h4>
                  <p className="text-xs text-slate-400 mb-6">
                    Sua reserva foi encaminhada para a barbearia. Apresente seu nome na recepção ou acompanhe pelo WhatsApp.
                  </p>
                  <button
                    onClick={() => {
                      setPedidoConcluido(false);
                      setCarrinho([]);
                      setDrawerAberto(false);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-[#7366ff] text-white text-xs font-bold"
                  >
                    Continuar Comprando
                  </button>
                </div>
              ) : carrinho.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-xs font-semibold text-slate-400">Seu carrinho está vazio.</p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto mb-4">
                    {carrinho.map((item) => (
                      <div key={item.produto.id} className="py-3 flex items-center justify-between text-xs">
                        <div className="flex-1 pr-2">
                          <p className="font-bold text-[#242934]">{item.produto.nome}</p>
                          <p className="text-slate-400 font-mono">R$ {item.produto.preco_venda.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => alterarQtd(item.produto.id, -1)} className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center font-bold text-slate-600">-</button>
                          <span className="font-bold w-4 text-center">{item.qtd}</span>
                          <button onClick={() => alterarQtd(item.produto.id, 1)} className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center font-bold text-slate-600">+</button>
                          <span className="font-black text-[#7366ff] font-mono w-16 text-right">
                            R$ {(item.produto.preco_venda * item.qtd).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#f7f8f9] rounded-2xl p-4 mb-5 border border-[#e6edef]">
                    <div className="flex justify-between items-center text-sm font-black text-[#242934] mb-1">
                      <span>Total dos Produtos:</span>
                      <span className="text-[#7366ff] font-mono text-base">R$ {total.toFixed(2)}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Estoque reservado no sistema do salão.</p>
                  </div>

                  <form onSubmit={finalizarPedido} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#242934] mb-1">Seu Nome Completo</label>
                      <input
                        type="text"
                        required
                        value={clienteNome}
                        onChange={(e) => setClienteNome(e.target.value)}
                        placeholder="Ex: Carlos Eduardo"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#242934] mb-1">WhatsApp (com DDD)</label>
                      <input
                        type="tel"
                        required
                        value={clienteTelefone}
                        onChange={(e) => setClienteTelefone(e.target.value)}
                        placeholder="(21) 99999-9999"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#242934] mb-1">Retirada / Entrega</label>
                        <select
                          value={opcaoEntrega}
                          onChange={(e) => setOpcaoEntrega(e.target.value as any)}
                          className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                        >
                          <option value="retirar_salao">Retirar no Salão</option>
                          <option value="entrega">Combinar Entrega</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#242934] mb-1">Pagamento</label>
                        <select
                          value={formaPagto}
                          onChange={(e) => setFormaPagto(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                        >
                          <option value="pix">PIX</option>
                          <option value="cartao">Cartão no Balcão</option>
                          <option value="dinheiro">Dinheiro</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-[#54ba4a] hover:bg-[#48a33f] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs mt-2"
                    >
                      <MessageSquare className="w-4 h-4" /> Concluir Reserva no WhatsApp
                    </button>
                  </form>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-[#e6edef] text-center text-[10px] text-slate-400">
              {empresa.nome} • {empresa.endereco}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
