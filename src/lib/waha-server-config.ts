// ─── Configuração do motor WhatsApp — SOMENTE SERVIDOR ───────────────────────
// Este arquivo é importado APENAS por `src/server.ts`. O bundler do cliente
// nunca o inclui (verificado: não aparece em .output/public/).
//
// A chave é lida do ambiente quando existe (WAHA_API_KEY) e, como fallback,
// vem deste arquivo — que é o único lugar do repositório onde ela aparece.
// Nunca copie esse valor para `src/lib/` ou para componentes de UI.

/** Chave da API do WAHA (X-Api-Key). */
const WAHA_API_KEY_FALLBACK = 'akiconverte123';

/** URL base do motor WAHA na VPS. */
const WAHA_BASE_URL_FALLBACK = 'http://5.222.41.38:3010';

/** Hosts que o proxy aceita alcançar (proteção contra SSRF). */
const WAHA_ALLOWED_HOSTS_FALLBACK = '5.222.41.38,localhost,127.0.0.1';

export function wahaApiKey(): string {
  return (process.env.WAHA_API_KEY || WAHA_API_KEY_FALLBACK).trim();
}

export function wahaBaseUrl(): string {
  return (process.env.WAHA_BASE_URL || WAHA_BASE_URL_FALLBACK).trim().replace(/\/+$/, '');
}

export function wahaAllowedHosts(): Set<string> {
  return new Set(
    (process.env.WAHA_ALLOWED_HOSTS || WAHA_ALLOWED_HOSTS_FALLBACK)
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean)
  );
}
