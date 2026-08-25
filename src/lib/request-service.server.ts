/**
 * RequestService — the ONLY place that talks to the external API.
 *
 * Why server-only: session cookies must never leave the backend. The frontend
 * writes them into the vault and asks the backend to *use* them; it never reads
 * them back. This file is `*.server.ts` so the bundler refuses to ship it to
 * the browser.
 */

export type SessionCredentials = {
  csrfToken: string;
  callbackUrl: string;
  sessionToken: string;
};

export type ExternalRequestOutcome = {
  ok: boolean;
  /** `true` when the external API rejected the cookies (401/403) — UI asks for fresh ones. */
  expired: boolean;
  statusCode: number | null;
  message: string;
  durationMs: number;
};

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_BODY_PREVIEW = 300;

/**
 * next-auth stores three cookies. Only emit the ones that were actually filled
 * in, so a partially configured session produces a clean header instead of
 * `name=; name=`, which some gateways reject outright.
 */
export function buildCookieHeader(credentials: SessionCredentials): string {
  const pairs: Array<[string, string]> = [
    ["__Host-next-auth.csrf-token", credentials.csrfToken],
    ["__Secure-next-auth.callback-url", credentials.callbackUrl],
    ["__Secure-next-auth.session-token", credentials.sessionToken],
  ];

  return pairs
    .filter(([, value]) => value.trim().length > 0)
    .map(([name, value]) => `${name}=${value.trim()}`)
    .join("; ");
}

function buildHeaders(credentials: SessionCredentials): HeadersInit {
  const headers: Record<string, string> = {
    accept: "application/json, text/plain, */*",
    cookie: buildCookieHeader(credentials),
  };

  // Many next-auth backed APIs reject state-changing calls without the double
  // submit token, so mirror the cookie value into the header when present.
  const csrf = credentials.csrfToken.trim();
  if (csrf) {
    // The cookie value is `<token>|<hash>`; only the token half goes in the header.
    headers["x-csrf-token"] = csrf.split("|")[0] ?? csrf;
  }

  return headers;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Performs one authenticated call against the external API using stored cookies.
 * Never throws: the caller always gets a structured outcome it can log.
 */
export async function performExternalRequest(options: {
  targetUrl: string;
  method?: "GET" | "POST";
  credentials: SessionCredentials;
  body?: unknown;
}): Promise<ExternalRequestOutcome> {
  const startedAt = Date.now();
  const { targetUrl, method = "GET", credentials, body } = options;

  if (!isHttpUrl(targetUrl)) {
    return {
      ok: false,
      expired: false,
      statusCode: null,
      message: "URL alvo inválida — informe uma URL http(s) completa.",
      durationMs: 0,
    };
  }

  if (!buildCookieHeader(credentials)) {
    return {
      ok: false,
      expired: true,
      statusCode: null,
      message: "Nenhum cookie salvo para esta conta.",
      durationMs: 0,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl, {
      method,
      headers: buildHeaders(credentials),
      redirect: "manual",
      signal: controller.signal,
      ...(body !== undefined && method === "POST" ? { body: JSON.stringify(body) } : {}),
    });

    const preview = (await response.text()).slice(0, MAX_BODY_PREVIEW);

    // A manual-redirect 3xx toward a sign-in page is the classic "cookie died"
    // signal from next-auth apps, so treat it as expiry rather than success.
    const redirectedToLogin =
      response.status >= 300 &&
      response.status < 400 &&
      /signin|login|auth/i.test(response.headers.get("location") ?? "");

    const expired = response.status === 401 || response.status === 403 || redirectedToLogin;

    return {
      ok: response.ok,
      expired,
      statusCode: response.status,
      message: expired
        ? "Sessão expirada ou sem permissão — cole cookies novos."
        : response.ok
          ? preview || "Resposta vazia (200)."
          : preview || `Falha HTTP ${response.status}.`,
      durationMs: Date.now() - startedAt,
    };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      expired: false,
      statusCode: null,
      message: aborted
        ? `Tempo esgotado após ${REQUEST_TIMEOUT_MS / 1000}s.`
        : error instanceof Error
          ? error.message
          : "Erro de rede desconhecido.",
      durationMs: Date.now() - startedAt,
    };
  } finally {
    clearTimeout(timeout);
  }
}
