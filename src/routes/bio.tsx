import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Instagram,
  MapPin,
  MessageSquare,
  QrCode,
  Scissors,
  Share2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { agendgestStore } from '../lib/agendgest-store';

export const Route = createFileRoute('/bio')({
  component: BioPage,
});

function BioPage() {
  const empresa = agendgestStore.getEmpresa();
  const linktree = agendgestStore.getLinktreeConfig();
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [modalQrCode, setModalQrCode] = useState(false);
  const [modalHorarios, setModalHorarios] = useState(false);

  const copiarPix = () => {
    if (empresa.chave_pix) {
      navigator.clipboard.writeText(empresa.chave_pix);
      setCopiadoPix(true);
      toast.success('Chave PIX copiada!');
      setTimeout(() => setCopiadoPix(false), 2500);
    }
  };

  const compartilhar = () => {
    if (navigator.share) {
      navigator.share({
        title: empresa.nome,
        text: `Acesse o link da ${empresa.nome} para agendamentos e produtos!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copiado! Envie para seus clientes.');
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-between p-4 selection:bg-[#7366ff] selection:text-white"
      style={{
        background: 'linear-gradient(180deg, #1d222e 0%, #242934 50%, #151821 100%)',
        color: '#ffffff',
      }}
    >
      {/* Botão de Navegação no Topo */}
      <div className="w-full max-w-sm flex justify-between items-center py-2 px-1">
        <Link
          to="/vitrine"
          className="text-[11px] text-slate-400 hover:text-white transition flex items-center gap-1"
        >
          ← Ver Site Completo
        </Link>
        <button
          onClick={compartilhar}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition text-slate-300 hover:text-white"
          title="Compartilhar Link"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Conteúdo Estilo Linktree */}
      <div className="w-full max-w-sm flex-1 flex flex-col items-center text-center mt-2 mb-6">
        {/* Avatar com Anel Gradiente */}
        <div className="relative mb-3">
          <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-[#7366ff] via-[#f73164] to-[#a26cf8] shadow-2xl">
            <div className="w-full h-full rounded-full overflow-hidden bg-[#242934] flex items-center justify-center">
              {empresa.logo_url ? (
                <img src={empresa.logo_url} alt={empresa.nome} className="w-full h-full object-cover" />
              ) : (
                <Scissors className="w-10 h-10 text-[#7366ff]" />
              )}
            </div>
          </div>
          <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#54ba4a] ring-2 ring-[#242934] flex items-center justify-center" title="Aberto">
            <Check className="w-3 h-3 text-white stroke-[3]" />
          </span>
        </div>

        {/* Nome & Bio */}
        <h1 className="text-xl font-black tracking-tight text-white flex items-center justify-center gap-1.5 mb-1">
          {linktree.titulo_bio || empresa.nome}
          <span className="w-4 h-4 rounded-full bg-[#7366ff] flex items-center justify-center text-[9px] font-bold text-white" title="Verificado">
            ✓
          </span>
        </h1>
        <p className="text-xs text-slate-300 max-w-xs leading-relaxed mb-4">
          {linktree.subtitulo_bio || empresa.bio}
        </p>

        {/* Localização Rápida */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-400 mb-6">
          <MapPin className="w-3 h-3 text-[#f73164]" />
          <span>{empresa.endereco}</span>
        </div>

        {/* Links de Ação */}
        <div className="w-full space-y-3">
          {/* 1. Agendar Horário (Destaque Principal) */}
          <Link
            to="/agendar"
            className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-[#7366ff] to-[#a26cf8] text-white font-extrabold text-sm shadow-[0_4px_20px_rgba(115,102,255,0.4)] hover:brightness-110 active:scale-98 transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white/20">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="leading-tight font-black">Agendar Horário Online</p>
                <p className="text-[10px] text-white/80 font-normal">Sem espera, confirme em 1 minuto</p>
              </div>
            </div>
            <Sparkles className="w-4 h-4 group-hover:rotate-12 transition" />
          </Link>

          {/* 2. Loja de Produtos do Salão */}
          <Link
            to="/loja"
            className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#f73164]/20 text-[#f73164]">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="leading-tight">Loja de Produtos Profissionais</p>
                <p className="text-[10px] text-slate-400 font-normal">Pomadas, óleos, balms e finalizadores</p>
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition" />
          </Link>

          {/* 3. Site Completo e Vitrine */}
          <Link
            to="/vitrine"
            className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#7366ff]/20 text-[#7366ff]">
                <Scissors className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="leading-tight">Nossos Procedimentos & Preços</p>
                <p className="text-[10px] text-slate-400 font-normal">Conheça o espaço e a tabela completa</p>
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition" />
          </Link>

          {/* 4. WhatsApp Direto */}
          <a
            href={`https://wa.me/${empresa.whatsapp}?text=Ol%C3%A1!+Vim+pelo+link+da+bio+e+gostaria+de+um+atendimento.`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#54ba4a]/20 text-[#54ba4a]">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="leading-tight">Chamar no WhatsApp Oficial</p>
                <p className="text-[10px] text-slate-400 font-normal">Tire dúvidas com nossa equipe</p>
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition" />
          </a>

          {/* 5. Como Chegar (Google Maps) */}
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(empresa.endereco + ' ' + empresa.cidade)}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#ffaa05]/20 text-[#ffaa05]">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="leading-tight">Como Chegar (GPS / Waze)</p>
                <p className="text-[10px] text-slate-400 font-normal">Copacabana, Rio de Janeiro</p>
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition" />
          </a>

          {/* 6. Instagram */}
          {empresa.instagram && (
            <a
              href={`https://instagram.com/${empresa.instagram}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-pink-500/20 text-pink-400">
                  <Instagram className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="leading-tight">Siga no Instagram</p>
                  <p className="text-[10px] text-slate-400 font-normal">@{empresa.instagram}</p>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition" />
            </a>
          )}

          {/* 7. Chave PIX do Salão com 1 Toque */}
          {empresa.chave_pix && linktree.exibir_chave_pix && (
            <button
              onClick={copiarPix}
              className="w-full py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs backdrop-blur-md active:scale-98 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <Copy className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="leading-tight">Chave PIX do Salão</p>
                  <p className="text-[10px] text-slate-400 font-normal font-mono">{empresa.chave_pix}</p>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-md transition ${copiadoPix ? 'bg-[#54ba4a] text-white' : 'bg-white/10 text-slate-300'}`}>
                {copiadoPix ? 'Copiado!' : 'Copiar'}
              </span>
            </button>
          )}

          {/* 8. Botão Horários & QR Code */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => setModalHorarios(true)}
              className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white transition flex items-center justify-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-[#ffaa05]" /> Horários
            </button>
            <button
              onClick={() => setModalQrCode(true)}
              className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white transition flex items-center justify-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5 text-[#7366ff]" /> QR de Mesa
            </button>
          </div>
        </div>
      </div>

      {/* Footer Minimalista com Logo Oficial */}
      <footer className="w-full max-w-sm text-center py-4 border-t border-white/10 text-[11px] text-slate-400 flex flex-col items-center justify-center gap-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">Plataforma</span>
        <img src="/assets/logo-agendgest.png" alt="Agendgest" className="h-5 object-contain opacity-80 hover:opacity-100 transition" />
      </footer>

      {/* Modal Horários */}
      {modalHorarios && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#242934] text-white rounded-3xl max-w-xs w-full p-6 border border-white/10 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-[#ffaa05]/20 text-[#ffaa05] mx-auto flex items-center justify-center mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-black text-sm mb-1">Horário de Funcionamento</h3>
            <p className="text-xs text-slate-400 mb-4">{empresa.nome}</p>
            <div className="bg-white/5 rounded-xl p-3 text-xs space-y-2 text-left mb-5">
              <div className="flex justify-between">
                <span className="text-slate-400">Segunda à Sexta:</span>
                <span className="font-bold">{empresa.horario_abertura} às {empresa.horario_fechamento}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sábado:</span>
                <span className="font-bold">{empresa.horario_abertura} às {empresa.horario_fechamento}</span>
              </div>
              <div className="flex justify-between text-[#f73164]">
                <span>Domingo:</span>
                <span className="font-semibold">Fechado</span>
              </div>
            </div>
            <button
              onClick={() => setModalHorarios(false)}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Modal QR Code de Mesa / Espelho */}
      {modalQrCode && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-[#242934] rounded-3xl max-w-xs w-full p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-[#7366ff]/10 text-[#7366ff] mx-auto flex items-center justify-center mb-3">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="font-black text-sm mb-1">QR Code de Bancada</h3>
            <p className="text-xs text-slate-400 mb-4">Aponte a câmera do celular para abrir o link</p>

            <div className="bg-white p-3 rounded-2xl border-2 border-dashed border-[#7366ff]/40 mb-4 flex items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(window.location.href)}&color=242934`}
                alt="QR Code"
                className="w-44 h-44 rounded-lg"
              />
            </div>

            <p className="text-[11px] text-slate-400 mb-4">
              Cole este QR Code nas bancadas e espelhos da barbearia!
            </p>

            <button
              onClick={() => setModalQrCode(false)}
              className="w-full py-2.5 rounded-xl bg-[#242934] text-white text-xs font-bold hover:bg-[#7366ff] transition"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
