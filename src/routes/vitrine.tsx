import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  Instagram,
  MapPin,
  MessageSquare,
  Phone,
  Scissors,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { agendgestStore } from '../lib/agendgest-store';
import type { Empresa, Produto, Profissional, Servico } from '../types/agendgest';

export const Route = createFileRoute('/vitrine')({
  component: VitrinePage,
});

function VitrinePage() {
  const [empresaId, setEmpresaId] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ep = params.get('empresa');
      if (ep) return Number(ep);
    }
    return agendgestStore.getEmpresaIdAtiva();
  });

  const empresa = agendgestStore.getEmpresa(empresaId);
  const servicos = agendgestStore.getServicos(empresaId);
  const produtos = agendgestStore.getProdutos(empresaId).filter((p) => p.ativo);
  const profissionais = agendgestStore.getProfissionais(empresaId).filter((p) => p.ativo);

  const [carrinho, setCarrinho] = useState<{ produto: Produto; qtd: number }[]>([]);
  const [modalCarrinho, setModalCarrinho] = useState(false);
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [formaPagto, setFormaPagto] = useState('pix');
  const [filtroServico, setFiltroServico] = useState<string>('todos');

  const categoriasServicos = ['todos', ...new Set(servicos.map((s) => s.categoria).filter(Boolean))];
  const servicosExibidos = filtroServico === 'todos' ? servicos : servicos.filter((s) => s.categoria === filtroServico);

  const adicionarAoCarrinho = (produto: Produto) => {
    setCarrinho((prev) => {
      const idx = prev.findIndex((i) => i.produto.id === produto.id);
      if (idx !== -1) {
        if (prev[idx].qtd >= produto.estoque_atual) {
          toast.error(`Estoque máximo atingido (${produto.estoque_atual} un.)`);
          return prev;
        }
        const updated = [...prev];
        updated[idx].qtd += 1;
        toast.success(`+1 ${produto.nome} no carrinho!`);
        return updated;
      }
      toast.success(`${produto.nome} adicionado ao carrinho!`);
      return [...prev, { produto, qtd: 1 }];
    });
  };

  const alterarQtd = (produtoId: number, delta: number) => {
    setCarrinho((prev) =>
      prev
        .map((i) => {
          if (i.produto.id === produtoId) {
            const novaQtd = i.qtd + delta;
            return novaQtd > 0 ? { ...i, qtd: Math.min(novaQtd, i.produto.estoque_atual) } : null;
          }
          return i;
        })
        .filter(Boolean) as { produto: Produto; qtd: number }[]
    );
  };

  const totalCarrinho = carrinho.reduce((acc, i) => acc + i.produto.preco_venda * i.qtd, 0);

  const finalizarPedidoProdutos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteNome.trim() || !clienteTelefone.trim()) {
      toast.error('Informe seu nome e WhatsApp!');
      return;
    }
    if (carrinho.length === 0) return;

    const itens = carrinho.map((i) => ({ produtoId: i.produto.id, quantidade: i.qtd }));
    const res = agendgestStore.realizarPedidoVitrine(itens, clienteNome, formaPagto);

    if (res.sucesso) {
      toast.success('Pedido reservado com sucesso!');
      const msg = `Olá! Meu nome é *${clienteNome}*. Fiz o pedido de produtos pelo site:\n` +
        carrinho.map((i) => `• ${i.qtd}x ${i.produto.nome} (${empresa.moeda || 'Bs.'} ${(i.produto.preco_venda * i.qtd).toFixed(2)})`).join('\n') +
        `\n\nTotal: *${empresa.moeda || 'Bs.'} ${totalCarrinho.toFixed(2)}* (Pagamento via ${formaPagto.toUpperCase()}).\nVou retirar no salão!`;
      const waUrl = `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank');
      setCarrinho([]);
      setModalCarrinho(false);
    } else {
      toast.error(res.mensagem);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f9] text-[#242934]">
      {/* SaaS Demonstration Switcher Bar */}
      <div className="bg-[#1d222e] text-white py-2 px-4 border-b border-white/10 flex flex-wrap items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#7366ff] uppercase tracking-wider text-[10px] bg-[#7366ff]/20 px-2 py-0.5 rounded">
            SaaS Demonstração
          </span>
          <span className="text-slate-300 text-[11px] hidden sm:inline">
            Alternar vitrine de demonstração:
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEmpresaId(1);
              agendgestStore.setEmpresaAtiva(1);
            }}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition flex items-center gap-1.5 ${
              empresaId === 1
                ? 'bg-[#7366ff] text-white shadow-xs'
                : 'bg-white/10 text-slate-300 hover:bg-white/20'
            }`}
          >
            <span>💈</span> Imperio Barbershop (Bolívia)
          </button>
          <button
            onClick={() => {
              setEmpresaId(2);
              agendgestStore.setEmpresaAtiva(2);
            }}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition flex items-center gap-1.5 ${
              empresaId === 2
                ? 'bg-[#f73164] text-white shadow-xs'
                : 'bg-white/10 text-slate-300 hover:bg-white/20'
            }`}
          >
            <span>💅</span> Luminary Salón (Bolívia)
          </button>
        </div>
      </div>

      {/* Header Fixo */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e6edef] px-4 py-3 shadow-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#7366ff]/10 flex items-center justify-center ring-2 ring-[#7366ff]/20">
              {empresa.logo_url ? (
                <img src={empresa.logo_url} alt={empresa.nome} className="w-full h-full object-cover" />
              ) : (
                <Scissors className="w-5 h-5 text-[#7366ff]" />
              )}
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-[#242934] leading-tight flex items-center gap-1.5">
                {empresa.nome}
                <span className="w-2 h-2 rounded-full bg-[#54ba4a] animate-pulse" title="Aberto agora" />
              </h1>
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#f73164]" /> {empresa.bairro}, {empresa.cidade}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/bio"
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#7366ff]/30 text-[#7366ff] hover:bg-[#7366ff]/5 transition"
            >
              <Share2 className="w-3.5 h-3.5" /> Bio Link
            </Link>
            <Link
              to="/agendar"
              className="text-xs font-bold px-4 py-2 rounded-xl bg-[#7366ff] text-white shadow-agendgest hover:bg-[#6254f5] transition flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" /> Agendar Horário
            </Link>
            {carrinho.length > 0 && (
              <button
                onClick={() => setModalCarrinho(true)}
                className="relative p-2 rounded-xl bg-[#f73164] text-white shadow-xs hover:opacity-90 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 bg-white text-[#f73164] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-[#f73164]">
                  {carrinho.reduce((a, b) => a + b.qtd, 0)}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="relative bg-[#242934] text-white overflow-hidden py-16 px-4">
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center"
          style={{ backgroundImage: `url(${empresa.banner_url})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1d222e] via-[#242934]/90 to-transparent" />
        
        <div className="relative max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#7366ff]/20 text-[#a26cf8] border border-[#7366ff]/30 mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Bem-vindo à experiência premium
            </span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-tight mb-3">
              Cuidado Impecável.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7366ff] to-[#f73164]">
                Estilo Inconfundível.
              </span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              {empresa.bio}
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <Link
                to="/agendar"
                className="px-6 py-3 rounded-xl bg-[#7366ff] text-white text-xs font-bold shadow-agendgest hover:bg-[#6254f5] transition flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" /> Agendar Agora
              </Link>
              <a
                href="#produtos"
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/20 transition flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#f73164]" /> Ver Loja de Produtos
              </a>
              <a
                href={`https://wa.me/${empresa.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 rounded-xl bg-[#54ba4a]/20 hover:bg-[#54ba4a]/30 text-[#54ba4a] text-xs font-bold border border-[#54ba4a]/30 transition flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>

          {/* Card Flutuante de Informações Rápidas */}
          <div className="w-full md:w-80 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 text-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#ffaa05]/20 text-[#ffaa05]">
                <Star className="w-4 h-4 fill-current" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">4.9 / 5.0 Estrelas</p>
                <p className="text-slate-400 text-[11px]">+350 avaliações de clientes</p>
              </div>
            </div>
            <div className="border-t border-white/10 pt-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#54ba4a]/20 text-[#54ba4a]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">Seg à Sáb: {empresa.horario_abertura} às {empresa.horario_fechamento}</p>
                <p className="text-slate-400 text-[11px]">Domingos fechado</p>
              </div>
            </div>
            <div className="border-t border-white/10 pt-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#7366ff]/20 text-[#7366ff]">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">{empresa.endereco}</p>
                <p className="text-slate-400 text-[11px]">Copacabana, RJ</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 1: Catálogo de Serviços */}
      <section className="max-w-6xl mx-auto px-4 py-12" id="servicos">
        <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-bold text-[#7366ff] uppercase tracking-wider">Nossos Serviços</span>
            <h3 className="text-2xl font-black text-[#242934]">Procedimentos & Cuidados</h3>
          </div>
          {/* Filtros */}
          <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-[#e6edef] overflow-x-auto">
            {categoriasServicos.map((cat) => (
              <button
                key={cat}
                onClick={() => setFiltroServico(cat as string)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                  filtroServico === cat
                    ? 'bg-[#7366ff] text-white shadow-xs'
                    : 'text-slate-500 hover:text-[#7366ff]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {servicosExibidos.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-[#e6edef] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              {s.imagem_url && (
                <div className="h-40 w-full overflow-hidden relative">
                  <img src={s.imagem_url} alt={s.nome} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                  <span className="absolute top-3 right-3 px-2 py-1 rounded-lg text-[10px] font-bold bg-[#242934]/80 text-white backdrop-blur-xs flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {s.duracao_minutos} min
                  </span>
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#7366ff]/10 text-[#7366ff] uppercase">
                      {s.categoria || 'Geral'}
                    </span>
                    <span className="text-lg font-black text-[#7366ff] font-mono">
                      {empresa.moeda || 'Bs.'} {s.preco.toFixed(2)}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-[#242934] mb-1">{s.nome}</h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4">{s.descricao || 'Serviço de alta precisão.'}</p>
                </div>
                <Link
                  to="/agendar"
                  className="w-full py-2.5 rounded-xl bg-[#7366ff]/10 hover:bg-[#7366ff] text-[#7366ff] hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" /> Escolher Horário
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Seção 2: Loja & Vitrine de Produtos Físicos */}
      <section className="bg-white border-y border-[#e6edef] py-14 px-4" id="produtos">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-bold text-[#f73164] uppercase tracking-wider flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5" /> Loja do Estabelecimento
              </span>
              <h3 className="text-2xl font-black text-[#242934]">Linha de Produtos Profissionais</h3>
              <p className="text-xs text-slate-400 mt-1">
                Leve a experiência da barbearia para o seu dia a dia. Compre online e retire no salão.
              </p>
            </div>
            <Link
              to="/loja"
              className="text-xs font-bold px-4 py-2 rounded-xl border border-[#f73164] text-[#f73164] hover:bg-[#f73164]/5 transition flex items-center gap-1.5"
            >
              Ver Catálogo Completo da Loja →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
            {produtos.map((p) => (
              <div
                key={p.id}
                className="bg-[#f7f8f9] rounded-2xl border border-[#e6edef] p-4 flex flex-col justify-between hover:border-[#7366ff]/40 transition group"
              >
                <div>
                  <div className="h-40 rounded-xl bg-white overflow-hidden mb-3 flex items-center justify-center border border-slate-200">
                    {p.foto_url ? (
                      <img src={p.foto_url} alt={p.nome} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    ) : (
                      <ShoppingBag className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">{p.categoria_nome || 'Produto'}</span>
                  <h4 className="font-bold text-xs text-[#242934] mb-1 line-clamp-1">{p.nome}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mb-3">{p.descricao || 'Produto de uso profissional.'}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-base font-black text-[#7366ff] font-mono">
                      {empresa.moeda || 'Bs.'} {p.preco_venda.toFixed(2)}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      p.estoque_atual <= p.estoque_minimo ? 'bg-[#ffaa05]/15 text-[#ffaa05]' : 'bg-[#54ba4a]/15 text-[#54ba4a]'
                    }`}>
                      {p.estoque_atual} em estoque
                    </span>
                  </div>
                  <button
                    onClick={() => adicionarAoCarrinho(p)}
                    className="w-full py-2.5 rounded-xl bg-[#242934] hover:bg-[#7366ff] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Adicionar à Reserva
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 3: Equipe de Profissionais */}
      <section className="max-w-6xl mx-auto px-4 py-12" id="equipe">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-bold text-[#7366ff] uppercase tracking-wider">Especialistas</span>
          <h3 className="text-2xl font-black text-[#242934]">Quem vai te atender</h3>
          <p className="text-xs text-slate-400 mt-1">Profissionais qualificados com anos de dedicação à barbearia e estética.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {profissionais.map((prof) => (
            <div key={prof.id} className="bg-white rounded-2xl border border-[#e6edef] p-6 text-center shadow-xs">
              <div className="w-20 h-20 mx-auto rounded-full overflow-hidden ring-4 ring-[#7366ff]/20 mb-4 bg-slate-100">
                {prof.foto_url ? (
                  <img src={prof.foto_url} alt={prof.nome} className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-8 h-8 text-slate-300 mx-auto mt-6" />
                )}
              </div>
              <h4 className="font-bold text-sm text-[#242934]">{prof.nome}</h4>
              <p className="text-xs text-[#7366ff] font-semibold mb-3">{prof.cargo}</p>
              <div className="text-[11px] text-slate-400 mb-4 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> {prof.horario_inicio} às {prof.horario_fim}
              </div>
              <Link
                to="/agendar"
                className="inline-flex items-center gap-1 text-xs font-bold px-4 py-2 rounded-xl bg-slate-100 hover:bg-[#7366ff] hover:text-white transition text-[#242934]"
              >
                Agendar com {prof.nome.split(' ')[0]}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Seção 4: Sobre o Salão & Diferenciais */}
      <section className="bg-[#242934] text-white py-14 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 items-center gap-10">
          <div>
            <span className="text-xs font-bold text-[#f73164] uppercase tracking-wider">Nossa Casa</span>
            <h3 className="text-3xl font-black mb-4">{empresa.sobre_titulo || 'A Tradição Encontra a Modernidade'}</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              {empresa.sobre_texto}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="text-lg font-black text-[#7366ff]">100%</p>
                <p className="text-[11px] text-slate-400">Ambiente climatizado com café cortesia</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="text-lg font-black text-[#54ba4a]">Navalha</p>
                <p className="text-[11px] text-slate-400">Toalha quente e lâminas descartáveis</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="text-lg font-black text-[#ffaa05]">Pontual</p>
                <p className="text-[11px] text-slate-400">Atendimento sem filas e sem atrasos</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="text-lg font-black text-[#f73164]">Premium</p>
                <p className="text-[11px] text-slate-400">Produtos das melhores marcas mundiais</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl h-80">
            <img
              src={empresa.sobre_foto_url || empresa.banner_url}
              alt="Ambiente do Salão"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#e6edef] py-8 px-4 text-center text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#7366ff]/10 flex items-center justify-center">
              <Scissors className="w-3.5 h-3.5 text-[#7366ff]" />
            </div>
            <span className="font-bold text-[#242934]">{empresa.nome}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/bio" className="hover:text-[#7366ff]">Bio Link</Link>
            <Link to="/loja" className="hover:text-[#7366ff]">Loja Online</Link>
            <Link to="/agendar" className="hover:text-[#7366ff]">Agendamento</Link>
            <Link to="/auth" className="hover:text-[#7366ff]">Painel Admin</Link>
          </div>
          <p className="flex items-center gap-1.5 text-slate-500">
            <span>© {new Date().getFullYear()}</span>
            <img src="/assets/logo-agendgest.png" alt="Agendgest" className="h-4 object-contain opacity-80" />
            <span>• Todos os direitos reservados.</span>
          </p>
        </div>
      </footer>

      {/* Modal do Carrinho de Produtos */}
      {modalCarrinho && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#e6edef]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-base text-[#242934] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#7366ff]" /> Seus Produtos Escolhidos
              </h3>
              <button onClick={() => setModalCarrinho(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto mb-4">
              {carrinho.map((item) => (
                <div key={item.produto.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex-1 pr-2">
                    <p className="font-bold text-[#242934]">{item.produto.nome}</p>
                    <p className="text-slate-400">{empresa.moeda || 'Bs.'} {item.produto.preco_venda.toFixed(2)} cada</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => alterarQtd(item.produto.id, -1)} className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center font-bold text-slate-600">-</button>
                    <span className="font-bold w-4 text-center">{item.qtd}</span>
                    <button onClick={() => alterarQtd(item.produto.id, 1)} className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center font-bold text-slate-600">+</button>
                    <span className="font-black text-[#7366ff] font-mono w-20 text-right">
                      {empresa.moeda || 'Bs.'} {(item.produto.preco_venda * item.qtd).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#f7f8f9] rounded-xl p-3 mb-4 text-xs space-y-1">
              <div className="flex justify-between font-bold text-sm text-[#242934]">
                <span>Total dos Produtos:</span>
                <span className="text-[#7366ff] font-mono">{empresa.moeda || 'Bs.'} {totalCarrinho.toFixed(2)}</span>
              </div>
              <p className="text-[10px] text-slate-400">A reserva dá baixa automática no estoque do salão.</p>
            </div>

            <form onSubmit={finalizarPedidoProdutos} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">Seu Nome Completo</label>
                <input
                  type="text"
                  required
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  placeholder="Ex: João da Silva"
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
              <div>
                <label className="block text-[11px] font-semibold text-[#242934] mb-1">Forma de Pagamento</label>
                <select
                  value={formaPagto}
                  onChange={(e) => setFormaPagto(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
                >
                  <option value="pix">PIX (Chave enviada no WhatsApp)</option>
                  <option value="cartao">Cartão no Salão (Débito/Crédito)</option>
                  <option value="dinheiro">Dinheiro na retirada</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#54ba4a] hover:bg-[#48a33f] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs"
              >
                <MessageSquare className="w-4 h-4" /> Enviar Pedido via WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
