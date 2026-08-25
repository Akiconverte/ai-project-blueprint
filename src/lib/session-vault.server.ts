import type { SessionSummary, LogEntry, SessionStatus } from "./automation-types";

type SessionRow = {
  id: string;
  account_name: string;
  target_url: string;
  csrf_token: string;
  callback_url: string;
  session_token: string;
  status: string;
  last_checked_at: string | null;
  updated_at: string;
};

type LogRow = {
  id: string;
  account_name: string;
  action: string;
  level: string;
  status_code: number | null;
  message: string;
  duration_ms: number | null;
  created_at: string;
};

const FINGERPRINT_LENGTH = 6;

function fingerprint(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return `…${trimmed.slice(-FINGERPRINT_LENGTH)}`;
}

function asStatus(value: string): SessionStatus {
  return value === "active" || value === "expired" ? value : "unknown";
}

/** Strips every cookie value before the row can cross the RPC boundary. */
export function toSessionSummary(row: SessionRow): SessionSummary {
  return {
    id: row.id,
    accountName: row.account_name,
    targetUrl: row.target_url,
    status: asStatus(row.status),
    lastCheckedAt: row.last_checked_at,
    updatedAt: row.updated_at,
    hasCsrfToken: row.csrf_token.trim().length > 0,
    hasCallbackUrl: row.callback_url.trim().length > 0,
    hasSessionToken: row.session_token.trim().length > 0,
    sessionTokenFingerprint: fingerprint(row.session_token),
  };
}

export function toLogEntry(row: LogRow): LogEntry {
  return {
    id: row.id,
    accountName: row.account_name,
    action: row.action,
    level: row.level === "success" || row.level === "error" ? row.level : "info",
    statusCode: row.status_code,
    message: row.message,
    durationMs: row.duration_ms,
    createdAt: row.created_at,
  };
}

export const SESSION_COLUMNS =
  "id, account_name, target_url, csrf_token, callback_url, session_token, status, last_checked_at, updated_at";

export const LOG_COLUMNS =
  "id, account_name, action, level, status_code, message, duration_ms, created_at";

/** Only send fields the caller actually provided, so blanks don't wipe cookies. */
export function buildCookiePatch(input: {
  csrfToken?: string | null;
  callbackUrl?: string | null;
  sessionToken?: string | null;
}): Record<string, string> {
  const patch: Record<string, string> = {};
  if (typeof input.csrfToken === "string") patch["csrf_token"] = input.csrfToken.trim();
  if (typeof input.callbackUrl === "string") patch["callback_url"] = input.callbackUrl.trim();
  if (typeof input.sessionToken === "string") patch["session_token"] = input.sessionToken.trim();
  return patch;
}
