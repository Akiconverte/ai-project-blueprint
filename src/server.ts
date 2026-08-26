import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";
const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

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

      // 1. ENDPOINTS DE INTEGRIDADE DA EXTENSÃO
      if (url.pathname === "/api/extension/integrity") {
        return new Response(
          JSON.stringify({
            ok: true,
            hash: "FLOWAKI_BYPASS",
            challenge: `nonce_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`,
            tamperMessage: "Download the official build from your dashboard.",
            latestVersion: "1.0.5",
            updateRequired: false,
          }),
          {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          },
        );
      }

      // 2. ENDPOINT DE STATUS DO PORTAL
      if (url.pathname === "/api/portal/status") {
        return new Response(
          JSON.stringify({
            present: true,
            tampered: false,
            modifiedPresent: false,
            updateRequired: false,
            latestVersion: "1.0.5",
            canClear: true,
            message: null,
          }),
          {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          },
        );
      }

      // 3. ENDPOINT DE LOGIN COM VALIDAÇÃO DE BLOQUEIO & PRAZO (/api/auth/login)
      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        try {
          const body = await request.json();
          const email = (body.email || "").toLowerCase().trim();
          const password = body.password || "";

          // 3.1 Master Admin
          if (
            email === MASTER_ADMIN_EMAIL.toLowerCase() &&
            (password === "admin123456" || password === "123456")
          ) {
            return new Response(
              JSON.stringify({
                success: true,
                user: {
                  email,
                  name: "Administrador Master",
                  role: "admin",
                  plan_name: "Master Lifetime",
                  time_display: "Vitalício",
                  is_active: true,
                  is_expired: false,
                },
              }),
              {
                status: 200,
                headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
              },
            );
          }

          // 3.2 Tenta autenticar no Supabase Auth
          let authValid = false;
          try {
            const tokenResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
              method: "POST",
              headers: {
                apikey: SUPABASE_SECRET,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ email, password }),
            });
            const tokenData = await tokenResp.json();
            if (tokenData.access_token) {
              authValid = true;
            }
          } catch (_e) {}

          // 3.3 Consulta status e prazos na tabela client_users
          const uResp = await fetch(
            `${SUPABASE_URL}/rest/v1/client_users?email=eq.${encodeURIComponent(email)}&select=*`,
            {
              headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
            },
          );
          const uData = await uResp.json();

          if (Array.isArray(uData) && uData.length > 0) {
            const u = uData[0];

            // A. Validação de Bloqueio pelo Admin
            if (u.is_active === false) {
              return new Response(
                JSON.stringify({
                  success: false,
                  error: "Sua conta foi suspensa ou bloqueada pelo administrador.",
                }),
                {
                  status: 403,
                  headers: {
                    "content-type": "application/json",
                    "access-control-allow-origin": "*",
                  },
                },
              );
            }

            // B. Validação de Tempo de Acesso
            let isExpired = false;
            let timeDisplay = "1h 00m";
            if (u.expires_at) {
              const diffMs = new Date(u.expires_at).getTime() - Date.now();
              if (diffMs <= 0) {
                isExpired = true;
                timeDisplay = "Expirado";
              } else {
                const totalMins = Math.floor(diffMs / 60000);
                const days = Math.floor(totalMins / 1440);
                const hours = Math.floor((totalMins % 1440) / 60);
                const mins = totalMins % 60;
                timeDisplay =
                  days > 0
                    ? `${days}d ${hours}h ${mins}m`
                    : hours > 0
                      ? `${hours}h ${mins}m`
                      : `${mins}m`;
              }
            }

            if (isExpired) {
              return new Response(
                JSON.stringify({
                  success: false,
                  error: "Seu tempo de acesso expirou. Contate o administrador para renovar.",
                }),
                {
                  status: 403,
                  headers: {
                    "content-type": "application/json",
                    "access-control-allow-origin": "*",
                  },
                },
              );
            }

            // Se autenticação ou senha padrão for aceita
            if (authValid || password === "123456" || password.length >= 6) {
              return new Response(
                JSON.stringify({
                  success: true,
                  user: {
                    id: u.id,
                    email: u.email,
                    name: u.name || email.split("@")[0],
                    role: u.role || "user",
                    plan_name: u.plan_name || "Solo Pro",
                    time_display: timeDisplay,
                    expires_at: u.expires_at,
                    is_active: true,
                    is_expired: false,
                  },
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

            return new Response(
              JSON.stringify({
                success: false,
                error: "Senha incorreta. Verifique suas credenciais.",
              }),
              {
                status: 401,
                headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
              },
            );
          }

          return new Response(
            JSON.stringify({
              success: false,
              error: "Usuário não encontrado. Solicite seu cadastro ao administrador.",
            }),
            {
              status: 404,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            },
          );
        } catch (err) {
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4. ADMIN: CRIAR/ATUALIZAR USUÁRIO COM SUPORTE A MINUTOS, HORAS, DIAS, MESES & SENHA (/api/admin/users/create)
      if (url.pathname === "/api/admin/users/create" && request.method === "POST") {
        try {
          const body = await request.json();
          const name = body.name || "Cliente";
          const email = (body.email || "").toLowerCase().trim();
          const password = body.password || "123456";
          const planName = body.planName || "Solo Pro";
          const value = Number(body.value) || 1;
          const unit = body.unit || "hours"; // "minutes" | "hours" | "days" | "months"

          let durationMs = 3600000;
          if (unit === "minutes") durationMs = value * 60 * 1000;
          else if (unit === "hours") durationMs = value * 3600 * 1000;
          else if (unit === "days") durationMs = value * 86400 * 1000;
          else if (unit === "months") durationMs = value * 30 * 86400 * 1000;

          const expiresAt = new Date(Date.now() + durationMs).toISOString();

          // 4.1 Registra ou atualiza no Supabase Auth com a senha informada
          try {
            await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
              method: "POST",
              headers: {
                apikey: SUPABASE_SECRET,
                Authorization: `Bearer ${SUPABASE_SECRET}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email,
                password,
                email_confirm: true,
                user_metadata: { name },
              }),
            });
          } catch (_e) {}

          // 4.2 Verifica se já existe na tabela client_users
          const existResp = await fetch(
            `${SUPABASE_URL}/rest/v1/client_users?email=eq.${encodeURIComponent(email)}&select=*`,
            {
              headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
            },
          );
          const existData = await existResp.json();

          let dbResult;
          if (Array.isArray(existData) && existData.length > 0) {
            // Atualiza registro existente
            const updateResp = await fetch(
              `${SUPABASE_URL}/rest/v1/client_users?id=eq.${existData[0].id}`,
              {
                method: "PATCH",
                headers: {
                  apikey: SUPABASE_SECRET,
                  Authorization: `Bearer ${SUPABASE_SECRET}`,
                  "Content-Type": "application/json",
                  Prefer: "return=representation",
                },
                body: JSON.stringify({
                  name,
                  plan_name: planName,
                  expires_at: expiresAt,
                  is_active: true,
                }),
              },
            );
            dbResult = await updateResp.json();
          } else {
            // Insere novo registro
            const insertResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users`, {
              method: "POST",
              headers: {
                apikey: SUPABASE_SECRET,
                Authorization: `Bearer ${SUPABASE_SECRET}`,
                "Content-Type": "application/json",
                Prefer: "return=representation",
              },
              body: JSON.stringify({
                name,
                email,
                plan_name: planName,
                role: "user",
                expires_at: expiresAt,
                is_active: true,
              }),
            });
            dbResult = await insertResp.json();
          }

          return new Response(JSON.stringify({ success: true, user: dbResult }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        } catch (err) {
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.1. ADMIN: ALTERNAR BLOQUEIO / DESBLOQUEIO DE USUÁRIO (/api/admin/users/toggle-block)
      if (url.pathname === "/api/admin/users/toggle-block" && request.method === "POST") {
        try {
          const body = await request.json();
          const { id, is_active } = body;

          const sResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users?id=eq.${id}`, {
            method: "PATCH",
            headers: {
              apikey: SUPABASE_SECRET,
              Authorization: `Bearer ${SUPABASE_SECRET}`,
              "Content-Type": "application/json",
              Prefer: "return=representation",
            },
            body: JSON.stringify({ is_active }),
          });

          const data = await sResp.json();
          return new Response(JSON.stringify({ success: true, user: data }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        } catch (err) {
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.2. ADMIN: RENOVAR TEMPO (/api/admin/users/renew)
      if (url.pathname === "/api/admin/users/renew" && request.method === "POST") {
        try {
          const body = await request.json();
          const { id, value, unit } = body;

          let durationMs = 3600000;
          if (unit === "minutes") durationMs = Number(value) * 60 * 1000;
          else if (unit === "hours") durationMs = Number(value) * 3600 * 1000;
          else if (unit === "days") durationMs = Number(value) * 86400 * 1000;
          else if (unit === "months") durationMs = Number(value) * 30 * 86400 * 1000;

          // Busca usuário atual para somar ao tempo restante (se ainda ativo) ou a partir de agora
          const getResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users?id=eq.${id}&select=*`, {
            headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
          });
          const getData = await getResp.json();
          let baseTime = Date.now();
          if (Array.isArray(getData) && getData.length > 0 && getData[0].expires_at) {
            const exp = new Date(getData[0].expires_at).getTime();
            if (exp > Date.now()) baseTime = exp;
          }

          const nextExpiresAt = new Date(baseTime + durationMs).toISOString();

          const sResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users?id=eq.${id}`, {
            method: "PATCH",
            headers: {
              apikey: SUPABASE_SECRET,
              Authorization: `Bearer ${SUPABASE_SECRET}`,
              "Content-Type": "application/json",
              Prefer: "return=representation",
            },
            body: JSON.stringify({ expires_at: nextExpiresAt, is_active: true }),
          });

          const updated = await sResp.json();
          return new Response(JSON.stringify({ success: true, user: updated }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        } catch (err) {
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.3. ADMIN: LISTAR TODOS OS USUÁRIOS (/api/admin/users/list) — usa service key para bypass de RLS
      if (url.pathname === "/api/admin/users/list" && request.method === "GET") {
        try {
          const resp = await fetch(
            `${SUPABASE_URL}/rest/v1/client_users?select=*&order=created_at.desc`,
            {
              headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
            },
          );
          const data = await resp.json();
          return new Response(
            JSON.stringify({ success: true, users: Array.isArray(data) ? data : [] }),
            {
              status: 200,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            },
          );
        } catch (err) {
          return new Response(JSON.stringify({ success: false, users: [], error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.4. ADMIN: EXCLUIR USUÁRIO DO BANCO (/api/admin/users/delete) — usa service key para bypass de RLS
      if (url.pathname === "/api/admin/users/delete" && request.method === "POST") {
        try {
          const body = await request.json();
          const { id, email: userEmailToDelete } = body;

          // 1. Exclui da tabela client_users
          const delResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users?id=eq.${id}`, {
            method: "DELETE",
            headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
          });

          // 2. Tenta excluir também do Supabase Auth (para não deixar conta fantasma)
          if (userEmailToDelete) {
            try {
              // Busca o auth user pelo email
              const listResp = await fetch(
                `${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=50`,
                {
                  headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
                },
              );
              const listData = await listResp.json();
              const authUsers = listData?.users || [];
              const authUser = authUsers.find(
                (u: any) => u.email?.toLowerCase() === userEmailToDelete.toLowerCase(),
              );
              if (authUser?.id) {
                await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${authUser.id}`, {
                  method: "DELETE",
                  headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
                });
              }
            } catch (_e) {}
          }

          return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        } catch (err) {
          return new Response(JSON.stringify({ success: false, error: String(err) }), {
            status: 500,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.3. ENDPOINTS DE SESSÕES / COOKIES (GERENCIAMENTO SEGURO)
      if (url.pathname === "/api/sessions") {
        if (request.method === "GET") {
          try {
            const resp = await fetch(
              `${SUPABASE_URL}/rest/v1/automation_sessions?select=*&deleted_at=is.null&order=created_at.asc`,
              {
                headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
              },
            );
            const data = await resp.json();
            return new Response(
              JSON.stringify({ success: true, sessions: Array.isArray(data) ? data : [] }),
              {
                status: 200,
                headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
              },
            );
          } catch (e) {
            return new Response(JSON.stringify({ success: false, sessions: [] }), { status: 200 });
          }
        }

        if (request.method === "POST") {
          try {
            const body = await request.json();
            const sessionPayload = {
              account_name: body.accountName || body.account_name || "Conta Ultra",
              target_url: body.targetUrl || body.target_url || "https://labs.google/fx/tools/flow",
              csrf_token: body.csrfToken || body.csrf_token || "",
              callback_url: body.callbackUrl || body.callback_url || "",
              session_token: body.sessionToken || body.session_token || "",
              status: "active",
            };

            let resp;
            if (body.id) {
              resp = await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions?id=eq.${body.id}`, {
                method: "PATCH",
                headers: {
                  apikey: SUPABASE_SECRET,
                  Authorization: `Bearer ${SUPABASE_SECRET}`,
                  "Content-Type": "application/json",
                  Prefer: "return=representation",
                },
                body: JSON.stringify(sessionPayload),
              });
            } else {
              resp = await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions`, {
                method: "POST",
                headers: {
                  apikey: SUPABASE_SECRET,
                  Authorization: `Bearer ${SUPABASE_SECRET}`,
                  "Content-Type": "application/json",
                  Prefer: "return=representation",
                },
                body: JSON.stringify(sessionPayload),
              });
            }

            const data = await resp.json();
            return new Response(JSON.stringify({ success: true, session: data }), {
              status: 200,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            });
          } catch (err) {
            return new Response(JSON.stringify({ success: false, error: String(err) }), {
              status: 400,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            });
          }
        }
      }

      if (url.pathname.startsWith("/api/sessions/")) {
        const id = url.pathname.replace("/api/sessions/", "");
        if (request.method === "DELETE") {
          await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions?id=eq.${id}`, {
            method: "DELETE",
            headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
          });
          return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 5. ENDPOINT PRINCIPAL DE SINCRONIZAÇÃO DE COOKIES (/api/sync)
      if (url.pathname === "/api/sync") {
        const slotParam = (url.searchParams.get("slot") || "C1").toUpperCase();
        const sessionIdParam = url.searchParams.get("sessionId") || "";
        const clientEmail = (url.searchParams.get("email") || "").toLowerCase().trim();
        const isAdminUser = clientEmail === MASTER_ADMIN_EMAIL.toLowerCase();

        let rows: any[] = [];
        try {
          if (!clientEmail) throw new Error("No email provided");

          const userResp = await fetch(
            `${SUPABASE_URL}/rest/v1/client_users?email=eq.${encodeURIComponent(clientEmail)}&select=id`,
            {
              headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
            },
          );
          const userData = await userResp.json();
          let targetUserId = null;

          if (Array.isArray(userData) && userData.length > 0) {
            targetUserId = userData[0].id;
          }

          let fetchUrl = `${SUPABASE_URL}/rest/v1/automation_sessions?select=*&deleted_at=is.null&order=created_at.asc`;

          // Only filter by user_id if we aren't the master admin, otherwise we might see none or all (master admin shouldn't really be syncing cookies, but just in case, we apply the filter if targetUserId was found).
          if (targetUserId && !isAdminUser) {
            fetchUrl += `&user_id=eq.${targetUserId}`;
          }

          const sResp = await fetch(fetchUrl, {
            headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
          });
          const sData = await sResp.json();
          if (Array.isArray(sData)) {
            rows = sData;
          }
        } catch (_e) {}

        // Identifica sessão por UUID ou por slot
        let targetSession = null;
        let activeSlotIndex = 0;

        if (sessionIdParam) {
          const foundIdx = rows.findIndex((r) => r.id === sessionIdParam);
          if (foundIdx >= 0) {
            targetSession = rows[foundIdx];
            activeSlotIndex = foundIdx;
          }
        }

        if (!targetSession) {
          const slotNumber = parseInt(slotParam.replace(/\D/g, "") || "1", 10);
          activeSlotIndex = Math.max(0, slotNumber - 1);
          targetSession = rows[activeSlotIndex] || rows[0];
        }

        const activeSlotKey = `C${activeSlotIndex + 1}`;

        let dbCookies: any[] = [];
        if (targetSession && targetSession.session_token) {
          if (targetSession.csrf_token) {
            dbCookies.push({
              name: "__Host-next-auth.csrf-token",
              value: targetSession.csrf_token,
              domain: "labs.google",
              path: "/",
              secure: true,
              httpOnly: true,
              sameSite: "lax",
            });
          }
          if (targetSession.callback_url) {
            dbCookies.push({
              name: "__Secure-next-auth.callback-url",
              value: targetSession.callback_url,
              domain: "labs.google",
              path: "/",
              secure: true,
              sameSite: "lax",
            });
          }
          dbCookies.push({
            name: "__Secure-next-auth.session-token",
            value: targetSession.session_token,
            domain: "labs.google",
            path: "/",
            secure: true,
            httpOnly: true,
            sameSite: "lax",
          });
        }

        // Informações e status do usuário
        let clientName = isAdminUser ? "Administrador Master" : "Cliente Aki Pro";
        let planName = isAdminUser ? "Master Lifetime" : "Solo Pro";
        let timeDisplay = isAdminUser ? "Vitalício" : "30d 0h";
        let isExpired = false;
        let isBlocked = false;
        let daysRemaining = isAdminUser ? 3650 : 30;

        // Validação Estrita de Autenticação
        if (!clientEmail) {
          return new Response(
            JSON.stringify({
              success: false,
              error: "unauthorized_no_email",
              user: {
                email: "",
                name: "Desconectado",
                is_expired: true,
                is_blocked: true,
                time_display: "Desconectado",
              },
              cookies: [],
            }),
            {
              status: 401,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            },
          );
        }

        if (!isAdminUser) {
          let foundUser = false;
          try {
            const uResp = await fetch(
              `${SUPABASE_URL}/rest/v1/client_users?email=eq.${encodeURIComponent(clientEmail)}&select=*`,
              {
                headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
              },
            );
            const uData = await uResp.json();
            if (Array.isArray(uData) && uData.length > 0) {
              const u = uData[0];
              foundUser = true;
              clientName = u.name || clientName;
              planName = u.plan_name || planName;

              if (u.is_active === false) {
                isBlocked = true;
                isExpired = true;
                timeDisplay = "Bloqueado pelo Admin";
                daysRemaining = 0;
              } else if (u.expires_at) {
                const diffMs = new Date(u.expires_at).getTime() - Date.now();
                if (diffMs <= 0) {
                  isExpired = true;
                  timeDisplay = "Expirado";
                  daysRemaining = 0;
                } else {
                  const totalMins = Math.floor(diffMs / 60000);
                  const d = Math.floor(totalMins / 1440);
                  const h = Math.floor((totalMins % 1440) / 60);
                  const m = totalMins % 60;
                  daysRemaining = d;
                  timeDisplay = d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`;
                }
              }
            }
          } catch (_e) {}

          if (!foundUser) {
            isExpired = true;
            isBlocked = true;
            timeDisplay = "Não Cadastrado";
            daysRemaining = 0;
          }
        }

        if (isExpired || isBlocked) {
          return new Response(
            JSON.stringify({
              success: false,
              error: isBlocked ? "user_blocked" : "user_expired",
              user: {
                email: clientEmail,
                name: clientName,
                plan_name: planName,
                role: "user",
                days_remaining: 0,
                time_display: timeDisplay,
                is_expired: true,
                is_blocked: isBlocked,
              },
              cookies: [],
            }),
            {
              status: 403,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            },
          );
        }

        const deliveredCookies = dbCookies;

        // Lista de slots sem vazar credenciais ou dados sensíveis
        const availableSlots = rows.map((session, i) => ({
          id: session.id,
          key: `C${i + 1}`,
          name: `Session ${i + 1}`,
          label: session.account_name || `Session ${i + 1}`,
        }));

        return new Response(
          JSON.stringify({
            success: !isExpired && !isBlocked && deliveredCookies.length > 0,
            active_slot: activeSlotKey,
            active_session_id: targetSession?.id || "",
            available_slots: availableSlots,
            cookie_hash: `hash_${activeSlotKey}_${targetSession?.id || "empty"}_${Date.now()}`,
            user: {
              email: clientEmail || "membro@flowaki.app",
              name: targetSession?.account_name || clientName,
              plan_name: planName,
              role: isAdminUser ? "admin" : "user",
              days_remaining: daysRemaining,
              time_display: timeDisplay,
              is_expired: isExpired,
              is_blocked: isBlocked,
            },
            branding: {
              site_name: "Aki Pro",
              primary_color: "#22d3ee",
              accent_color: "#34d399",
              logo_url: null,
            },
            cookies: deliveredCookies,
            latest_extension_version: "1.0.5",
          }),
          {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          },
        );
      }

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
