import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { wahaAllowedHosts, wahaApiKey, wahaBaseUrl } from "./lib/waha-server-config";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

// ─── Proxy do motor WhatsApp (WAHA) ──────────────────────────────────────────
// A página é servida em HTTPS (Lovable). O browser bloqueia qualquer fetch
// direto para http://5.222.41.38:3010 (Mixed Content). Este proxy roda no
// servidor, na MESMA origem da página, e repassa a chamada ao WAHA —
// resolvendo o bloqueio sem exigir SSL no VPS.

// O runtime do Lovable (Cloudflare Workers) bloqueia fetch de saida para IP
// literal ("error code: 1003"), por isso o default usa o hostname da VPS.
const WAHA_DEFAULT_BASE = 'http://static.38.41.222.5.clients.your-server.de:3010';

// Only these hosts may be reached through the proxy (SSRF guard).
const WAHA_ALLOWED_HOSTS = wahaAllowedHosts();

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'no-store',
    },
  });
}

async function proxyWaha(request: Request, url: URL): Promise<Response> {
  const requestedBase = url.searchParams.get('base');
  const base = (requestedBase || wahaBaseUrl() || WAHA_DEFAULT_BASE).trim().replace(/\/+$/, '');

  let target: URL;
  try {
    target = new URL(base);
  } catch {
    return jsonResponse({ error: 'URL do servidor WAHA inválida.' }, 400);
  }

  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return jsonResponse({ error: 'Protocolo não permitido no proxy WAHA.' }, 400);
  }
  if (!WAHA_ALLOWED_HOSTS.has(target.hostname)) {
    return jsonResponse({ error: `Host WAHA não autorizado: ${target.hostname}` }, 403);
  }

  // /api/waha/sessions/x/start  ->  <base>/api/sessions/x/start
  const suffix = url.pathname.slice('/api/waha'.length) || '/';
  const forwarded = new URLSearchParams(url.searchParams);
  forwarded.delete('base');
  const qs = forwarded.toString();
  const targetUrl = `${target.origin}/api${suffix}${qs ? `?${qs}` : ''}`;

  const apiKey = request.headers.get('X-Api-Key') || wahaApiKey();
  const headers: Record<string, string> = { Accept: request.headers.get('Accept') || '*/*' };
  if (apiKey) headers['X-Api-Key'] = apiKey;
  const contentType = request.headers.get('Content-Type');
  if (contentType) headers['Content-Type'] = contentType;

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? await request.text() : undefined,
      signal: AbortSignal.timeout(30000),
    });

    const payload = await upstream.arrayBuffer();
    const outHeaders = new Headers();
    const upstreamType = upstream.headers.get('content-type');
    outHeaders.set('content-type', upstreamType || 'application/octet-stream');
    outHeaders.set('cache-control', 'no-store');
    outHeaders.set('access-control-allow-origin', '*');

    return new Response(payload, { status: upstream.status, headers: outHeaders });
  } catch (error) {
    return jsonResponse(
      {
        error: 'Falha ao falar com o motor WAHA',
        message: error instanceof Error ? error.message : String(error),
      },
      502
    );
  }
}

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);

      // CORS Preflight
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
          },
        });
      }

      // API: Health Check
      if (url.pathname === "/api/health") {
        return new Response(
          JSON.stringify({
            status: "online",
            app: "Agendgest",
            version: "2.0.0",
            architecture: "Lovable React + Supabase + VPS WhatsApp",
            timestamp: new Date().toISOString(),
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          },
        );
      }

      // API: Proxy do motor WhatsApp (WAHA) — resolve Mixed Content HTTPS->HTTP
      if (url.pathname === "/api/waha" || url.pathname.startsWith("/api/waha/")) {
        return proxyWaha(request, url);
      }

      // API: Webhook para o WhatsApp Motor na VPS
      if (url.pathname === "/api/whatsapp/webhook" && request.method === "POST") {
        try {
          const payload = await request.json();
          console.log("[Agendgest WhatsApp Webhook Recebido]", payload);

          return new Response(
            JSON.stringify({
              received: true,
              message: "Webhook processado pelo Agendgest",
            }),
            {
              status: 200,
              headers: {
                "content-type": "application/json",
                "access-control-allow-origin": "*",
              },
            },
          );
        } catch {
          return new Response(
            JSON.stringify({ error: "Payload inválido" }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }
      }

      // Renderização SSR padrão do TanStack Start
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
