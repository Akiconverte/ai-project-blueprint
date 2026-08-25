import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { LogEntry, SessionSummary } from "./automation-types";
import {
  LOG_COLUMNS,
  SESSION_COLUMNS,
  buildCookiePatch,
  toLogEntry,
  toSessionSummary,
} from "./session-vault.server";
import { performExternalRequest } from "./request-service.server";

const MAX_SESSIONS = 5;
const LOG_PAGE_SIZE = 50;

const upsertSchema = z.object({
  id: z.string().uuid().optional(),
  accountName: z.string().trim().min(1, "Informe o nome da conta").max(80),
  targetUrl: z.string().trim().max(2000),
  csrfToken: z.string().max(8000).nullish(),
  callbackUrl: z.string().max(2000).nullish(),
  sessionToken: z.string().max(8000).nullish(),
});

export const listSessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SessionSummary[]> => {
    const { data, error } = await context.supabase
      .from("automation_sessions")
      .select(SESSION_COLUMNS)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map(toSessionSummary);
  });

export const upsertSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => upsertSchema.parse(input))
  .handler(async ({ data, context }): Promise<SessionSummary> => {
    const { supabase, userId } = context;
    const cookiePatch = buildCookiePatch(data);

    if (data.id) {
      const { data: row, error } = await supabase
        .from("automation_sessions")
        .update({
          account_name: data.accountName,
          target_url: data.targetUrl,
          ...cookiePatch,
          // Fresh cookies invalidate the previous verdict.
          ...(Object.keys(cookiePatch).length > 0
            ? { status: "unknown", last_checked_at: null }
            : {}),
        })
        .eq("id", data.id)
        .is("deleted_at", null)
        .select(SESSION_COLUMNS)
        .single();

      if (error) throw new Error(error.message);
      return toSessionSummary(row);
    }

    const { count, error: countError } = await supabase
      .from("automation_sessions")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null);

    if (countError) throw new Error(countError.message);
    if ((count ?? 0) >= MAX_SESSIONS) {
      throw new Error(`Limite de ${MAX_SESSIONS} contas atingido.`);
    }

    const { data: row, error } = await supabase
      .from("automation_sessions")
      .insert({
        user_id: userId,
        account_name: data.accountName,
        target_url: data.targetUrl,
        ...cookiePatch,
      })
      .select(SESSION_COLUMNS)
      .single();

    if (error) throw new Error(error.message);
    return toSessionSummary(row);
  });

export const deleteSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const { error } = await context.supabase
      .from("automation_sessions")
      .delete()
      .eq("id", data.id);

    if (error) throw new Error(error.message);
    return { id: data.id };
  });

export const listLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LogEntry[]> => {
    const { data, error } = await context.supabase
      .from("automation_logs")
      .select(LOG_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(LOG_PAGE_SIZE);

    if (error) throw new Error(error.message);
    return (data ?? []).map(toLogEntry);
  });

export const clearLogs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ cleared: true }> => {
    const { error } = await context.supabase
      .from("automation_logs")
      .delete()
      .eq("user_id", context.userId);

    if (error) throw new Error(error.message);
    return { cleared: true };
  });

/**
 * Validates one or every session by hitting its target URL with the stored
 * cookies. Cookie values stay on the server; the caller receives status only.
 */
export const runValidation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ sessionId: z.string().uuid().nullish() }).parse(input),
  )
  .handler(async ({ data, context }): Promise<{ checked: number; active: number }> => {
    const { supabase, userId } = context;

    let query = supabase
      .from("automation_sessions")
      .select(SESSION_COLUMNS)
      .is("deleted_at", null);
    if (data.sessionId) query = query.eq("id", data.sessionId);

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    let active = 0;
    for (const row of rows ?? []) {
      const targetUrl = row.target_url && row.target_url.trim()
        ? row.target_url.trim()
        : "https://labs.google/fx/api/auth/session";

      const outcome = await performExternalRequest({
        targetUrl,
        method: "GET",
        credentials: {
          csrfToken: row.csrf_token || "",
          callbackUrl: row.callback_url || "",
          sessionToken: row.session_token || "",
        },
      });

      const status = outcome.ok ? "active" : outcome.expired ? "expired" : row.status;
      if (outcome.ok) active += 1;

      await supabase
        .from("automation_sessions")
        .update({ status, last_checked_at: new Date().toISOString() })
        .eq("id", row.id);

      await supabase.from("automation_logs").insert({
        user_id: userId,
        session_id: row.id,
        account_name: row.account_name,
        action: "validate",
        level: outcome.ok ? "success" : "error",
        status_code: outcome.statusCode,
        message: outcome.message,
        duration_ms: outcome.durationMs,
      });
    }

    return { checked: rows?.length ?? 0, active };
  });

export const getSyncPayload = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("automation_sessions")
      .select("id, account_name, csrf_token, callback_url, session_token")
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return data ?? [];
  });
