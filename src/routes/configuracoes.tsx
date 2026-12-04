import { createFileRoute } from '@tanstack/react-router';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Instagram,
  MapPin,
  MessageSquare,
  Phone,
  QrCode,
  Save,
  Send,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AgendgestAppShell } from '@/components/layout/AgendgestAppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { MASTER_ADMIN_EMAIL, isAdmin } from '@/lib/auth-helpers';
import type { Empresa, LinktreeConfig, WhatsAppConfig } from '@/types/agendgest';

export const Route = createFileRoute('/configuracoes')({
  head: () => ({
    meta: [
      { title: 'Configurações, Linktree e WhatsApp — Agendgest' },
      { name: 'description', content: 'Gerenciamento do salão, vitrine de produtos, Linktree e motor WhatsApp.' },
    ],
  }),
  component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
  const { user } = useAuth();
  const isMasterAdmin = isAdmin(user?.email);

  const [empresa, setEmpresa] = useState<Empresa>(agendgestStore.getEmpresa());
  const [waConfig, setWaConfig] = useState<WhatsAppConfig>(agendgestStore.getWhatsAppConfig());
  const [linktree, setLinktree] = useState<LinktreeConfig>(agendgestStore.getLinktreeConfig());
  const [abaAtiva, setAbaAtiva] = useState<'geral' | 'linktree' | 'loja' | 'whatsapp'>(isMasterAdmin ? 'geral' : 'geral');

  // Form Empresa
  const [nomeEmpresa, setNomeEmpresa] = useState(empresa.nome);
  const [cnpj, setCnpj] = useState(empresa.cnpj || '');
  const [telefone, setTelefone] = useState(empresa.telefone);
  const [endereco, setEndereco] = useState(empresa.endereco);
  const [cidade, setCidade] = useState(empresa.cidade);
  const [uf, setUf] = useState(empresa.uf);
  const [instagram, setInstagram] = useState(empresa.instagram || '');
  const [chavePix, setChavePix] = useState(empresa.chave_pix || '');
  const [tipoChavePix, setTipoChavePix] = useState(empresa.tipo_chave_pix || 'CNPJ');
  const [horarioAbertura, setHorarioAbertura] = useState(empresa.horario_abertura || '09:00');
  const [horarioFechamento, setHorarioFechamento] = useState(empresa.horario_fechamento || '20:00');
  const [bio, setBio] = useState(empresa.bio || '');
  const [logoUrl, setLogoUrl] = useState(empresa.logo_url || '');
  const [bannerUrl, setBannerUrl] = useState(empresa.banner_url || '');
  const [sobreTitulo, setSobreTitulo] = useState(empresa.sobre_titulo || '');
  const [sobreTexto, setSobreTexto] = useState(empresa.sobre_texto || '');
  const [sobreFotoUrl, setSobreFotoUrl] = useState(empresa.sobre_foto_url || '');

  // Form Linktree
  const [tituloBio, setTituloBio] = useState(linktree.titulo_bio || empresa.nome);
  const [subtituloBio, setSubtituloBio] = useState(linktree.subtitulo_bio || empresa.bio);
  const [exibirPixBio, setExibirPixBio] = useState(linktree.exibir_chave_pix ?? true);
  const [exibirHorariosBio, setExibirHorariosBio] = useState(linktree.exibir_horarios ?? true);

  // Form WhatsApp
  const [vpsUrl, setVpsUrl] = useState(() => {
    const raw = waConfig.servidor_url || 'http://localhost:3001';
    return raw === 'http://localhost:3000' || raw === 'http://127.0.0.1:3000' ? 'http://localhost:3001' : raw;
  });
  const [templateConfirmacao, setTemplateConfirmacao] = useState(waConfig.template_confirmacao);
  const [templateLembrete, setTemplateLembrete] = useState(waConfig.template_lembrete);
  const [telefoneTeste, setTelefoneTeste] = useState('78452190');

  const [copiado, setCopiado] = useState<string | null>(null);

  useEffect(() => {
    return agendgestStore.subscribe(() => {
      setEmpresa(agendgestStore.getEmpresa());
      setWaConfig(agendgestStore.getWhatsAppConfig());
      setLinktree(agendgestStore.getLinktreeConfig());
    });
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agendgest.app';
  const urlAgendar = `${origin}/agendar`;
  const urlBio = `${origin}/bio`;
  const urlVitrine = `${origin}/vitrine`;
  const urlLoja = `${origin}/loja`;

  const copiarTexto = (texto: string, label: string) => {
    navigator.clipboard.writeText(texto);
    setCopiado(label);
    toast.success(`${label} copiado com sucesso!`);
    setTimeout(() => setCopiado(null), 2500);
  };

  const handleSalvarGeral = () => {
    agendgestStore.updateEmpresa({
      nome: nomeEmpresa,
      cnpj,
      telefone,
      endereco,
      cidade,
      uf,
      instagram,
      chave_pix: chavePix,
      tipo_chave_pix: tipoChavePix,
      horario_abertura: horarioAbertura,
      horario_fechamento: horarioFechamento,
      bio,
      logo_url: logoUrl,
      banner_url: bannerUrl,
      sobre_titulo: sobreTitulo,
      sobre_texto: sobreTexto,
      sobre_foto_url: sobreFotoUrl,
    });
    toast.success('Dados e fotos do salão salvos com sucesso!');
  };

  const handleSalvarLinktree = () => {
    agendgestStore.updateLinktreeConfig({
      titulo_bio: tituloBio,
      subtitulo_bio: subtituloBio,
      exibir_chave_pix: exibirPixBio,
      exibir_horarios: exibirHorariosBio,
    });
    toast.success('Configurações do Linktree atualizadas!');
  };

  const handleSalvarWhatsApp = () => {
    agendgestStore.updateWhatsAppConfig({
      servidor_url: vpsUrl,
      template_confirmacao: templateConfirmacao,
      template_lembrete: templateLembrete,
    });
    toast.success('Configurações do WhatsApp atualizadas!');
  };

  const handleEnviarTeste = async () => {
    const { e164 } = normalizarTelefone(telefoneTeste);
    if (!e164) {
      toast.error('Informe um número de WhatsApp válido.');
      return;
    }
    const msg = `⚡ *Agendgest 2.0 • Notificação Automática*\nOlá! A integração do seu WhatsApp com o ${empresa.nome} está funcionando com sucesso!\nAgendamentos, lembretes e comandas serão entregues instantaneamente.`;

    const cleanVps = (vpsUrl || 'http://localhost:3001').trim().replace(/\/$/, '');

    // Tentar disparar via API do WhatsApp WebJS
    try {
      toast.loading('Enviando via WhatsApp WebJS...', { id: 'wa-teste' });
      const resp = await fetch(`${cleanVps}/send-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: e164, message: msg }),
      });

      if (resp.ok) {
        toast.success('✅ Notificação enviada com sucesso pelo WhatsApp WebJS!', { id: 'wa-teste' });
        return;
      }
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.error || `Status HTTP ${resp.status}`);
    } catch (err: any) {
      console.warn('Falha no motor WhatsApp WebJS:', err.message);
      toast.info('Motor local/VPS inacessível. Abrindo via WhatsApp Web de contingência...', { id: 'wa-teste' });
      window.open(`https://wa.me/${e164}?text=${encodeURIComponent(msg)}`, '_blank');
    }
  };

  const handleVerificarStatusWhatsApp = async () => {
    const cleanVps = (vpsUrl || 'http://localhost:3001').trim().replace(/\/$/, '');
    try {
      toast.loading('Consultando status do motor WhatsApp...', { id: 'wa-status' });
      const resp = await fetch(`${cleanVps}/status`, { signal: AbortSignal.timeout(4000) });
      const data = await resp.json();
      if (data.connected) {
        toast.success(`✅ Conectado como: ${data.user?.name || data.user?.phone || 'WhatsApp Pronto'}!`, { id: 'wa-status' });
      } else {
        toast.warning('⚠️ WhatsApp desconectado. Clique em "Escanear QR Code" para conectar.', { id: 'wa-status' });
      }
    } catch (e: any) {
      toast.error(`❌ Não foi possível conectar ao motor em ${cleanVps}. Certifique-se de iniciar o serviço na porta 3000.`, { id: 'wa-status' });
    }
  };

  return (
    <AgendgestAppShell
      titulo="Configurações & Painel de Controle"
      subtitulo="Gerencie a identidade do salão, vitrine de produtos, Linktree e automações de WhatsApp"
    >
      <div className="space-y-6">
        {/* Banner de Links Rápidos para Clientes */}
        <div className="rounded-2xl border border-[#7366ff]/20 bg-gradient-to-r from-[#242934] via-[#1d222e] to-[#242934] p-5 text-white shadow-md">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#7366ff]/20 text-[#7366ff]">
                  <Share2 className="size-4" />
                </span>
                <span className="text-sm font-bold text-white">Central de Links do Cliente</span>
                <Badge className="bg-[#54ba4a]/20 text-[#54ba4a] border-[#54ba4a]/30 text-[10px]">
                  Online & Ativo
                </Badge>
              </div>
              <p className="text-xs text-slate-300">
                Links prontos para colocar no Instagram, mandar no WhatsApp ou imprimir em QR Code na bancada.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => copiarTexto(urlBio, 'Bio Link (Linktree)')}
                className="bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs gap-1.5 h-9 shadow-agendgest"
              >
                {copiado === 'Bio Link (Linktree)' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiado === 'Bio Link (Linktree)' ? 'Copiado!' : 'Copiar Bio Link'}
              </Button>
              <Button
                size="sm"
                onClick={() => window.open('/bio', '_blank')}
                className="border-white/10 bg-white/10 hover:bg-white/20 text-white text-xs gap-1.5 h-9"
              >
                <ExternalLink className="size-3.5" />
                Ver Bio Link
              </Button>
              <Button
                size="sm"
                onClick={() => window.open('/vitrine', '_blank')}
                className="border-white/10 bg-white/10 hover:bg-white/20 text-white text-xs gap-1.5 h-9"
              >
                <Globe className="size-3.5" />
                Ver Site / Vitrine
              </Button>
            </div>
          </div>
        </div>

        {/* Abas de Navegação */}
        <div className="flex gap-2 border-b border-[#e6edef] pb-3 overflow-x-auto">
          <button
            onClick={() => setAbaAtiva('geral')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              abaAtiva === 'geral'
                ? 'bg-[#7366ff] text-white shadow-agendgest'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-4 h-4" /> Dados do Salão & PIX
          </button>
          <button
            onClick={() => setAbaAtiva('linktree')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              abaAtiva === 'linktree'
                ? 'bg-[#7366ff] text-white shadow-agendgest'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Share2 className="w-4 h-4" /> Linktree & QR Code
          </button>
          <button
            onClick={() => setAbaAtiva('loja')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              abaAtiva === 'loja'
                ? 'bg-[#7366ff] text-white shadow-agendgest'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShoppingBag className="w-4 h-4" /> Vitrine & Loja de Produtos
          </button>
          {isMasterAdmin && (
            <button
              onClick={() => setAbaAtiva('whatsapp')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                abaAtiva === 'whatsapp'
                  ? 'bg-[#7366ff] text-white shadow-agendgest'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquare className="w-4 h-4" /> Motor WhatsApp (Mestre WAHA)
            </button>
          )}
        </div>

        {/* CONTEÚDO DA ABA 1: DADOS DO SALÃO */}
        {abaAtiva === 'geral' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <Building2 className="size-4 text-[#7366ff]" /> Perfil do Estabelecimento
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Dados exibidos aos clientes no site, agendamentos e comprovantes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Nome do Salão / Barbearia</Label>
                  <Input
                    value={nomeEmpresa}
                    onChange={(e) => setNomeEmpresa(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">CNPJ</Label>
                    <Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} className="text-xs h-9" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">WhatsApp Comercial</Label>
                    <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} className="text-xs h-9" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Endereço Completo</Label>
                  <Input value={endereco} onChange={(e) => setEndereco(e.target.value)} className="text-xs h-9" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Cidade</Label>
                    <Input value={cidade} onChange={(e) => setCidade(e.target.value)} className="text-xs h-9" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Estado (UF)</Label>
                    <Input value={uf} onChange={(e) => setUf(e.target.value)} className="text-xs h-9 uppercase" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Bio / Slogan Curto</Label>
                  <Textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={2}
                    className="text-xs resize-none"
                  />
                </div>

                <div className="pt-2 border-t border-[#e6edef] space-y-3">
                  <p className="text-xs font-bold text-[#242934]">Fotos do Estabelecimento (Upload Manual ou Link):</p>
                  
                  <ImageUploadField
                    label="Logo Oficial do Salão"
                    value={logoUrl}
                    onChange={setLogoUrl}
                    aspectRatio="square"
                    placeholderText="Escolher arquivo da Logo"
                  />

                  <ImageUploadField
                    label="Banner de Capa da Vitrine"
                    value={bannerUrl}
                    onChange={setBannerUrl}
                    aspectRatio="banner"
                    placeholderText="Escolher banner de capa"
                  />

                  <ImageUploadField
                    label="Foto Fachada / Sobre Nós"
                    value={sobreFotoUrl}
                    onChange={setSobreFotoUrl}
                    aspectRatio="video"
                    placeholderText="Escolher foto da fachada"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <Clock className="size-4 text-[#ffaa05]" /> Horários & Chave PIX
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Chave utilizada nos links de cobrança e horários da agenda.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Horário Abertura</Label>
                    <Input type="time" value={horarioAbertura} onChange={(e) => setHorarioAbertura(e.target.value)} className="text-xs h-9" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Horário Fechamento</Label>
                    <Input type="time" value={horarioFechamento} onChange={(e) => setHorarioFechamento(e.target.value)} className="text-xs h-9" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-600">Tipo da Chave</Label>
                    <select
                      value={tipoChavePix}
                      onChange={(e) => setTipoChavePix(e.target.value)}
                      className="w-full h-9 text-xs rounded-md border border-input bg-background px-3"
                    >
                      <option value="CNPJ">CNPJ</option>
                      <option value="CPF">CPF</option>
                      <option value="Telefone">Telefone</option>
                      <option value="Email">E-mail</option>
                      <option value="Aleatoria">Chave Aleatória</option>
                    </select>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs text-slate-600">Chave PIX Oficial</Label>
                    <Input
                      value={chavePix}
                      onChange={(e) => setChavePix(e.target.value)}
                      placeholder="Ex: 45715632000170"
                      className="text-xs font-mono h-9"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Instagram do Salão (@usuario)</Label>
                  <div className="relative">
                    <Instagram className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="barbeariabraz"
                      className="pl-9 text-xs h-9"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleSalvarGeral}
                  size="sm"
                  className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 shadow-agendgest mt-2"
                >
                  <Save className="w-3.5 h-3.5 mr-1" /> Salvar Configurações Gerais
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* CONTEÚDO DA ABA 2: LINKTREE & BIO LINK */}
        {abaAtiva === 'linktree' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <Share2 className="size-4 text-[#7366ff]" /> Gerenciador de Links da Bio
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Personalize o que o cliente vê ao abrir a página `/bio` no Instagram.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Título Principal</Label>
                  <Input value={tituloBio} onChange={(e) => setTituloBio(e.target.value)} className="text-xs h-9" />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Subtítulo / Descrição</Label>
                  <Input value={subtituloBio} onChange={(e) => setSubtituloBio(e.target.value)} className="text-xs h-9" />
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                  <p className="text-xs font-bold text-[#242934]">Exibir no Bio Link:</p>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exibirPixBio}
                      onChange={(e) => setExibirPixBio(e.target.checked)}
                      className="rounded text-[#7366ff]"
                    />
                    Botão "Copiar Chave PIX" com 1 toque
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exibirHorariosBio}
                      onChange={(e) => setExibirHorariosBio(e.target.checked)}
                      className="rounded text-[#7366ff]"
                    />
                    Botão de Horários de Funcionamento
                  </label>
                </div>

                <Button
                  onClick={handleSalvarLinktree}
                  size="sm"
                  className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 shadow-agendgest"
                >
                  <Save className="w-3.5 h-3.5 mr-1" /> Salvar Linktree
                </Button>
              </CardContent>
            </Card>

            {/* Placa / QR Code de Mesa */}
            <Card className="border-[#e6edef] bg-white shadow-xs text-center">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center justify-center gap-2">
                  <QrCode className="size-4 text-[#7366ff]" /> QR Code para Espelhos e Bancadas
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Imprima ou coloque no mostruário para os clientes acessarem no salão.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col items-center">
                <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-[#7366ff]/40 shadow-xs mb-4">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(urlBio)}&color=242934`}
                    alt="QR Code"
                    className="w-36 h-36"
                  />
                </div>
                <p className="text-xs font-bold text-[#242934] mb-1">{empresa.nome}</p>
                <p className="text-[11px] font-mono text-slate-400 mb-4">{urlBio}</p>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => copiarTexto(urlBio, 'URL da Bio')}
                    className="bg-[#7366ff] text-white text-xs font-bold"
                  >
                    Copiar Link
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(urlBio, '_blank')}
                    className="text-xs font-bold"
                  >
                    Testar no Celular
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* CONTEÚDO DA ABA 3: VITRINE & LOJA */}
        {abaAtiva === 'loja' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <ShoppingBag className="size-4 text-[#f73164]" /> Loja de Produtos Físicos
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Permita aos clientes comprar e reservar pomadas, óleos e produtos online.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 text-xs">
                <div className="p-4 bg-[#7366ff]/5 border border-[#7366ff]/20 rounded-xl space-y-1">
                  <p className="font-bold text-[#242934] text-sm">Como funciona a integração:</p>
                  <p className="text-slate-600">
                    1. O cliente escolhe os produtos na página <span className="font-mono text-[#7366ff]">/loja</span> ou <span className="font-mono text-[#7366ff]">/vitrine</span>.
                  </p>
                  <p className="text-slate-600">
                    2. Ao confirmar, o sistema abre uma <strong>Comanda no PDV</strong> e dá <strong>baixa automática no estoque</strong>.
                  </p>
                  <p className="text-slate-600">
                    3. O pedido chega formatado direto no WhatsApp do salão com os itens e o valor total.
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => window.open('/loja', '_blank')}
                    className="bg-[#f73164] hover:bg-[#e02656] text-white font-bold text-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Abrir Loja Oficial (/loja)
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open('/vitrine', '_blank')}
                    className="text-xs font-bold"
                  >
                    <Globe className="w-3.5 h-3.5 mr-1" /> Abrir Vitrine Completa do Salão (/vitrine)
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <Globe className="size-4 text-[#7366ff]" /> Textos da Vitrine do Salão
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Personalize os textos apresentados no topo e na história da barbearia.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Título da Seção "Sobre Nós"</Label>
                  <Input
                    value={sobreTitulo}
                    onChange={(e) => setSobreTitulo(e.target.value)}
                    placeholder="Ex: A Tradição Encontra a Modernidade"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">História e Apresentação da Barbearia</Label>
                  <Textarea
                    value={sobreTexto}
                    onChange={(e) => setSobreTexto(e.target.value)}
                    rows={4}
                    placeholder="Conte a história do seu salão, seus diferenciais e padrão de atendimento..."
                    className="text-xs resize-none"
                  />
                </div>

                <Button
                  onClick={handleSalvarGeral}
                  size="sm"
                  className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 shadow-agendgest mt-2"
                >
                  <Save className="w-3.5 h-3.5 mr-1" /> Salvar Conteúdo da Vitrine
                </Button>
              </CardContent>
            </Card>

            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934]">Links para Divulgação</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">Link da Loja:</span>
                  <div className="flex gap-2">
                    <Input readOnly value={urlLoja} className="font-mono text-[11px] h-8 bg-slate-50" />
                    <Button size="sm" onClick={() => copiarTexto(urlLoja, 'Link da Loja')} className="h-8 text-xs">Copiar</Button>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Link da Vitrine / Site:</span>
                  <div className="flex gap-2">
                    <Input readOnly value={urlVitrine} className="font-mono text-[11px] h-8 bg-slate-50" />
                    <Button size="sm" onClick={() => copiarTexto(urlVitrine, 'Link da Vitrine')} className="h-8 text-xs">Copiar</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* CONTEÚDO DA ABA 4: WHATSAPP */}
        {abaAtiva === 'whatsapp' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                    <MessageSquare className="size-4 text-[#54ba4a]" /> Motor WhatsApp (VPS / WebJS)
                  </CardTitle>
                  <Badge className="bg-[#54ba4a]/15 text-[#54ba4a] text-[10px]">
                    Pronto para Conexão
                  </Badge>
                </div>
                <CardDescription className="text-xs text-slate-400">
                  Disparos automáticos de confirmações e lembretes 24/7.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Endpoint do Motor WhatsApp WebJS</Label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={vpsUrl}
                      onChange={(e) => setVpsUrl(e.target.value)}
                      placeholder="http://localhost:3001 ou http://ip-da-vps:3001"
                      className="text-xs font-mono h-9 flex-1"
                    />
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleVerificarStatusWhatsApp}
                        className="h-9 text-xs border-[#e6edef] font-bold text-slate-700 hover:text-[#7366ff]"
                      >
                        Testar Conexão
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const cleanVps = (vpsUrl || 'http://localhost:3001').trim().replace(/\/$/, '');
                          window.open(`${cleanVps}/qr`, '_blank');
                        }}
                        className="h-9 text-xs bg-slate-50 border-[#e6edef] font-bold text-[#7366ff] hover:bg-[#7366ff]/10"
                      >
                        Escanear QR Code ↗
                      </Button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    O motor roda com whatsapp-web.js no Node.js (local ou na VPS com PM2). Suporta números da Bolívia (+591), Brasil (+55) e internacionais.
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Template de Confirmação Imediata</Label>
                  <Textarea
                    value={templateConfirmacao}
                    onChange={(e) => setTemplateConfirmacao(e.target.value)}
                    className="text-xs font-mono h-20 resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Template de Lembrete Prévio</Label>
                  <Textarea
                    value={templateLembrete}
                    onChange={(e) => setTemplateLembrete(e.target.value)}
                    className="text-xs font-mono h-20 resize-none"
                  />
                </div>

                <Button
                  onClick={handleSalvarWhatsApp}
                  size="sm"
                  className="w-full bg-[#7366ff] hover:bg-[#6254f5] text-white font-bold text-xs h-9 shadow-agendgest"
                >
                  <Save className="w-3.5 h-3.5 mr-1" /> Salvar Configurações do WhatsApp
                </Button>
              </CardContent>
            </Card>

            <Card className="border-[#e6edef] bg-white shadow-xs">
              <CardHeader className="border-b border-[#e6edef] pb-4">
                <CardTitle className="text-sm font-bold text-[#242934] flex items-center gap-2">
                  <Smartphone className="size-4 text-[#7366ff]" /> Testar Envio de Mensagem
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Faça um teste de disparo para o seu WhatsApp pessoal.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1">
                  <Label className="text-xs text-slate-600">Número de WhatsApp para Teste</Label>
                  <Input
                    value={telefoneTeste}
                    onChange={(e) => setTelefoneTeste(e.target.value)}
                    placeholder="(21) 99999-9999"
                    className="text-xs h-9"
                  />
                </div>

                <Button
                  onClick={handleEnviarTeste}
                  size="sm"
                  className="w-full bg-[#54ba4a] hover:bg-[#48a33f] text-white font-bold text-xs h-9"
                >
                  <Send className="w-3.5 h-3.5 mr-1" /> Disparar Mensagem de Teste
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AgendgestAppShell>
  );
}
