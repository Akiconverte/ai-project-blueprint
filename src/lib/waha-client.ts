// ─── Cliente do motor WhatsApp (WAHA) ─────────────────────────────────────────
// A app é servida em HTTPS. Chamar http://5.222.41.38:3010 direto do browser
// é bloqueado por Mixed Content. Todo tráfego passa pelo proxy de mesma origem
// /api/waha/*, que repassa ao WAHA no servidor.
//
// O WAHA não permite renomear sessão: o nome real pode ser `default`,
// `empresa_2` ou um id gerado (`session_01m8...`). Por isso resolvemos a sessão
// por DESCOBERTA — procuramos a sessão WORKING do estabelecimento, nunca
// assumindo o nome configurado.

import type { WhatsAppConfig } from '../types/agendgest';

export const WAHA_PROXY_PREFIX = '/api/waha';

export interface WahaSession {
  name: string;
  status: string;
  me?: { id?: string; pushName?: string } | null;
}

export interface WahaEnvioResult {
  ok: boolean;
  status: string;
}

function buildProxyUrl(cfg: WhatsAppConfig, path: string, params?: Record<string, string>): string {
  const base = (cfg.servidor_url || '').trim();
  const qs = new URLSearchParams(params || {});
  // `base` viaja como query param para o proxy saber qual motor usar.
  if (base) qs.set('base', base);
  const search = qs.toString();
  return `${WAHA_PROXY_PREFIX}${path}${search ? `?${search}` : ''}`;
}

function buildHeaders(cfg: WhatsAppConfig, extra?: Record<string, string>): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(cfg.api_key ? { 'X-Api-Key': cfg.api_key.trim() } : {}),
    ...(extra || {}),
  };
}

/**
 * Extrai o número E.164 do objeto `me.id` da WAHA ("5521974938350@c.us").
 */
export function extrairNumeroDaSessao(session: WahaSession | null | undefined): string | undefined {
  const id = session?.me?.id;
  if (!id) return undefined;
  const digits = id.replace(/\D/g, '');
  return digits || undefined;
}

/**
 * Resolve qual sessão WAHA pertence ao estabelecimento.
 *
 * Prioridade:
 *  1. Sessão configurada com o nome exato.
 *  2. Sessão `empresa_{id}`.
 *  3. Sessão `default` (quando o WAHA tem uma única sessão).
 *  4. Qualquer sessão WORKING (fallback — evita "desconectado" falso).
 */
export async function resolverSessaoWaha(
  cfg: WhatsAppConfig,
  empresaId: number
): Promise<{ sessao: WahaSession | null; nomeEfetivo: string; status: string }> {
  const configured = (cfg.session_name || '').trim();
  const candidatos = [configured, `empresa_${empresaId}`, 'default'].filter(Boolean);

  let sessions: WahaSession[] = [];
  try {
    const resp = await fetch(buildProxyUrl(cfg, '/sessions', { all: 'true' }), {
      headers: buildHeaders(cfg),
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) {
      return {
        sessao: null,
        nomeEfetivo: configured || `empresa_${empresaId}`,
        status: `Erro HTTP ${resp.status} ao listar sessões na WAHA`,
      };
    }
    sessions = (await resp.json()) as WahaSession[];
  } catch (err) {
    return {
      sessao: null,
      nomeEfetivo: configured || `empresa_${empresaId}`,
      status: err instanceof Error ? err.message : 'Falha ao listar sessões na WAHA',
    };
  }

  for (const nome of candidatos) {
    const match = sessions.find((s) => s.name === nome);
    if (match) {
      return { sessao: match, nomeEfetivo: match.name, status: match.status };
    }
  }

  // Fallback: se houver exatamente uma sessão WORKING, ela é do estabelecimento.
  const working = sessions.filter((s) => s.status === 'WORKING');
  if (working.length === 1) {
    return { sessao: working[0], nomeEfetivo: working[0].name, status: working[0].status };
  }

  return {
    sessao: null,
    nomeEfetivo: configured || `empresa_${empresaId}`,
    status: `Sessão "${configured || `empresa_${empresaId}`}" não encontrada neste servidor WAHA`,
  };
}

/**
 * Envia texto pela sessão da WAHA. Resolve a sessão por descoberta antes de
 * enviar, para funcionar mesmo quando o nome real difere do configurado.
 */
export async function enviarTextoWaha(
  cfg: WhatsAppConfig,
  empresaId: number,
  chatId: string,
  text: string
): Promise<WahaEnvioResult> {
  const { sessao, nomeEfetivo, status } = await resolverSessaoWaha(cfg, empresaId);

  if (!sessao) {
    return { ok: false, status: `Sessão WAHA não encontrada: ${status}` };
  }
  if (sessao.status !== 'WORKING') {
    return {
      ok: false,
      status: `Sessão "${nomeEfetivo}" está em ${sessao.status}. Escaneie o QR Code em Configurações.`,
    };
  }

  const alvo = chatId.includes('@c.us') ? chatId : `${chatId}@c.us`;

  try {
    const resp = await fetch(buildProxyUrl(cfg, '/sendText'), {
      method: 'POST',
      headers: buildHeaders(cfg),
      body: JSON.stringify({ chatId: alvo, text, session: nomeEfetivo }),
      signal: AbortSignal.timeout(20000),
    });

    if (resp.ok) return { ok: true, status: 'Mensagem enviada com sucesso!' };

    const data = await resp.json().catch(() => ({}));
    return {
      ok: false,
      status: data?.message || data?.error || `WAHA retornou status ${resp.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: err instanceof Error ? err.message : 'Falha de conexão com o motor WAHA',
    };
  }
}

/**
 * Envia uma mensagem já sabendo o nome da sessão — sem passar pela resolução
 * por descoberta. Usado quando o chamador já resolveu a sessão (ou quer
 * respeitar a sessão configurada).
 */
export async function enviarMensagemWaha(
  cfg: WhatsAppConfig,
  payload: { chatId: string; text: string; session?: string }
): Promise<WahaEnvioResult> {
  const alvo = payload.chatId.includes('@c.us')
    ? payload.chatId
    : `${payload.chatId}@c.us`;

  try {
    const resp = await fetch(buildProxyUrl(cfg, '/sendText'), {
      method: 'POST',
      headers: buildHeaders(cfg),
      body: JSON.stringify({
        chatId: alvo,
        text: payload.text,
        session: payload.session || 'default',
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (resp.ok) return { ok: true, status: 'Mensagem enviada com sucesso!' };

    const data = await resp.json().catch(() => ({}));
    return {
      ok: false,
      status: data?.message || data?.error || `WAHA retornou status ${resp.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: err instanceof Error ? err.message : 'Falha de conexão com o motor WAHA',
    };
  }
}

/**
 * Cria (ou reutiliza) a sessão do estabelecimento e devolve o QR Code em PNG.
 */
export async function obterQrCodeWaha(
  cfg: WhatsAppConfig,
  empresaId: number
): Promise<{ ok: boolean; qrDataUrl?: string; status: string }> {
  const nome = (cfg.session_name || `empresa_${empresaId}`).trim();
  const headers = buildHeaders(cfg);

  // 1. Garante que a sessão exista e esteja em execução.
  try {
    await fetch(buildProxyUrl(cfg, '/sessions'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: nome, start: true }),
      signal: AbortSignal.timeout(20000),
    }).catch(() => null);

    await fetch(buildProxyUrl(cfg, `/sessions/${encodeURIComponent(nome)}/start`), {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(20000),
    }).catch(() => null);
  } catch {
    // segue para o fetch do QR
  }

  // 2. Busca o QR Code como imagem.
  try {
    const qrResp = await fetch(
      buildProxyUrl(cfg, `/${encodeURIComponent(nome)}/auth/qr`, { format: 'image' }),
      { headers: { ...buildHeaders(cfg), Accept: 'image/png' }, signal: AbortSignal.timeout(20000) }
    );

    if (qrResp.ok) {
      const contentType = qrResp.headers.get('content-type') || '';
      if (contentType.includes('image')) {
        const blob = await qrResp.blob();
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(blob);
        });
        return {
          ok: true,
          qrDataUrl: dataUrl,
          status: 'Escaneie o QR Code com o WhatsApp do estabelecimento.',
        };
      }

      const json = await qrResp.json().catch(() => ({}));
      if (json?.data) {
        return {
          ok: true,
          qrDataUrl: json.data.startsWith('data:') ? json.data : `data:image/png;base64,${json.data}`,
          status: 'Escaneie o QR Code com o WhatsApp do estabelecimento.',
        };
      }
    }

    const errData = await qrResp.json().catch(() => ({}));
    return {
      ok: false,
      status:
        errData?.message ||
        errData?.error ||
        `Não foi possível gerar o QR Code (HTTP ${qrResp.status}). Verifique se a sessão já está conectada.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: err instanceof Error ? err.message : 'Erro ao solicitar QR Code da WAHA',
    };
  }
}

/**
 * Encerra (logout) a sessão do estabelecimento.
 */
export async function desconectarWaha(
  cfg: WhatsAppConfig,
  empresaId: number
): Promise<WahaEnvioResult> {
  const { sessao, nomeEfetivo } = await resolverSessaoWaha(cfg, empresaId);
  const nome = sessao?.name || (cfg.session_name || `empresa_${empresaId}`).trim();

  try {
    const resp = await fetch(buildProxyUrl(cfg, `/sessions/${encodeURIComponent(nome)}/logout`), {
      method: 'POST',
      headers: buildHeaders(cfg),
      signal: AbortSignal.timeout(15000),
    });
    return {
      ok: resp.ok,
      status: resp.ok
        ? `WhatsApp (${nomeEfetivo}) desconectado.`
        : `Status ${resp.status} ao desconectar.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: err instanceof Error ? err.message : 'Erro ao desconectar sessão WAHA',
    };
  }
}
