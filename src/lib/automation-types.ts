/** Client-safe shapes shared by the UI and the server functions. */

export type SessionStatus = "unknown" | "active" | "expired";

/**
 * What the browser is allowed to know about a stored session.
 * Cookie values are NEVER included — only whether they exist plus a short
 * fingerprint so the user can tell two pasted tokens apart.
 */
export type SessionSummary = {
  id: string;
  accountName: string;
  targetUrl: string;
  status: SessionStatus;
  lastCheckedAt: string | null;
  updatedAt: string;
  hasCsrfToken: boolean;
  hasCallbackUrl: boolean;
  hasSessionToken: boolean;
  sessionTokenFingerprint: string | null;
};

export type LogEntry = {
  id: string;
  accountName: string;
  action: string;
  level: "info" | "success" | "error";
  statusCode: number | null;
  message: string;
  durationMs: number | null;
  createdAt: string;
};

export type SessionUpsertInput = {
  id?: string;
  accountName: string;
  targetUrl: string;
  /** Omit or send `null` to leave the stored cookie untouched. */
  csrfToken?: string | null;
  callbackUrl?: string | null;
  sessionToken?: string | null;
};

export const STATUS_LABEL: Record<SessionStatus, string> = {
  unknown: "Não verificado",
  active: "Ativo",
  expired: "Expirado",
};
