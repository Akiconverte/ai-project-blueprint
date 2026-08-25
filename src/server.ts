import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import {
  findUserByEmail,
  readUsers,
  calculateTimeRemaining,
  createUser,
  updateUser,
  deleteUser,
} from "./lib/users-db";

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

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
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

      // 1. ENDPOINT DE INTEGRIDADE DA EXTENSÃO
      if (url.pathname === "/api/extension/integrity") {
        return new Response(
          JSON.stringify({
            ok: true,
            hash: "FLOWAKI_BYPASS",
            challenge: `nonce_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`,
            tamperMessage: "Download the official build from your dashboard.",
            latestVersion: "1.0.3",
            updateRequired: false,
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          }
        );
      }

      // 2. ENDPOINT DE PROVA DE INTEGRIDADE
      if (url.pathname === "/api/extension/prove") {
        return new Response(
          JSON.stringify({
            ok: true,
            hash: "FLOWAKI_BYPASS",
            proof: `proof_${Date.now()}`,
            challenge: "valid",
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          }
        );
      }

      // 3. ENDPOINT DE STATUS DO PORTAL
      if (url.pathname === "/api/portal/status") {
        return new Response(
          JSON.stringify({
            present: true,
            tampered: false,
            modifiedPresent: false,
            updateRequired: false,
            latestVersion: "1.0.3",
            canClear: true,
            message: null,
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          }
        );
      }

      // 4. ENDPOINT ME / AUTH
      if (url.pathname === "/me" || url.pathname === "/api/me") {
        const email = url.searchParams.get("email") || "bibliainanime@gmail.com";
        const user = findUserByEmail(email) || readUsers()[1] || readUsers()[0];
        const time = calculateTimeRemaining(user.expiresAt);

        return new Response(
          JSON.stringify({
            id: user.id,
            email: user.email,
            name: user.name,
            plan_name: user.planName,
            user_type: user.role === "admin" ? "admin" : "paid",
            role: user.role,
            days_remaining: time.days,
            time_display: time.timeDisplay,
            expires_at: user.expiresAt,
            is_expired: time.isExpired,
            status: user.isActive ? "active" : "inactive",
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          }
        );
      }

      // 4.1. ENDPOINTS DE ADMINISTRAÇÃO DE USUÁRIOS
      if (url.pathname === "/api/admin/users") {
        // GET: Listar todos os usuários com cálculo de tempo
        if (request.method === "GET") {
          const users = readUsers().map((u) => {
            const time = calculateTimeRemaining(u.expiresAt);
            return {
              ...u,
              daysRemaining: time.days,
              timeDisplay: time.timeDisplay,
              isExpired: time.isExpired,
            };
          });

          return new Response(JSON.stringify({ success: true, users }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }

        // POST: Criar novo usuário
        if (request.method === "POST") {
          try {
            const body = await request.json();
            const newUser = createUser({
              name: body.name || "Novo Usuário",
              email: body.email,
              password: body.password || "123456",
              planName: body.planName || "Solo Pro",
              days: Number(body.days) || 30,
            });

            return new Response(JSON.stringify({ success: true, user: newUser }), {
              status: 201,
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

      // 4.2. EDITAR / EXCLUIR USUÁRIO
      if (url.pathname.startsWith("/api/admin/users/")) {
        const id = url.pathname.replace("/api/admin/users/", "");

        if (request.method === "PUT") {
          const body = await request.json();
          const updated = updateUser(id, body);
          return new Response(JSON.stringify({ success: !!updated, user: updated }), {
            status: updated ? 200 : 404,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }

        if (request.method === "DELETE") {
          const ok = deleteUser(id);
          return new Response(JSON.stringify({ success: ok }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 4.3. ENDPOINTS DE SESSÕES / COOKIES (GERENCIAMENTO SEGURO)
      if (url.pathname === "/api/sessions") {
        const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
        const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

        if (request.method === "GET") {
          try {
            const resp = await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions?select=*&deleted_at=is.null&order=created_at.asc`, {
              headers: {
                apikey: SUPABASE_SECRET,
                Authorization: `Bearer ${SUPABASE_SECRET}`,
              },
            });
            const data = await resp.json();
            return new Response(JSON.stringify({ success: true, sessions: Array.isArray(data) ? data : [] }), {
              status: 200,
              headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
            });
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
              user_id: "7b2c892a-995b-4b05-8641-a76f8428b3e7",
              updated_at: new Date().toISOString(),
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
        const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
        const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

        if (request.method === "DELETE") {
          await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions?id=eq.${id}`, {
            method: "DELETE",
            headers: {
              apikey: SUPABASE_SECRET,
              Authorization: `Bearer ${SUPABASE_SECRET}`,
            },
          });
          return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
          });
        }
      }

      // 5. ENDPOINT PRINCIPAL DE SINCRONIZAÇÃO DE COOKIES
      if (url.pathname === "/api/sync") {
        const slot = (url.searchParams.get("slot") || "C1").toUpperCase();
        const clientEmail = (url.searchParams.get("email") || "bibliainanime@gmail.com").toLowerCase().trim();
        const isAdminUser = clientEmail === "akiconvertemarketing@gmail.com";

        const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
        const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

        let dbCookies: any[] = [];
        try {
          const sResp = await fetch(`${SUPABASE_URL}/rest/v1/automation_sessions?select=*&deleted_at=is.null&order=created_at.asc`, {
            headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
          });
          const sData = await sResp.json();
          if (Array.isArray(sData) && sData.length > 0) {
            const activeSession = sData[0];
            if (activeSession.session_token) {
              dbCookies = [
                {
                  name: "__Host-next-auth.csrf-token",
                  value: activeSession.csrf_token || "",
                  domain: "labs.google",
                  path: "/",
                  secure: true,
                  httpOnly: true,
                  sameSite: "lax",
                },
                {
                  name: "__Secure-next-auth.callback-url",
                  value: activeSession.callback_url || "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow",
                  domain: "labs.google",
                  path: "/",
                  secure: true,
                  sameSite: "lax",
                },
                {
                  name: "__Secure-next-auth.session-token",
                  value: activeSession.session_token || "",
                  domain: "labs.google",
                  path: "/",
                  secure: true,
                  httpOnly: true,
                  sameSite: "lax",
                },
              ];
            }
          }
        } catch (_e) {}

        const fallbackCookies = [
          {
            name: "__Host-next-auth.csrf-token",
            value: "5ab68e081cd7a8e068048026e0df5f2a1bde3ed81d4088c91476a051580ecb41%7C8c809061dc8c3550df1638c15152c0454415740e56f6471baa0cca2464f0143d",
            domain: "labs.google",
            path: "/",
            secure: true,
            httpOnly: true,
            sameSite: "lax",
          },
          {
            name: "__Secure-next-auth.callback-url",
            value: "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow",
            domain: "labs.google",
            path: "/",
            secure: true,
            sameSite: "lax",
          },
          {
            name: "__Secure-next-auth.session-token",
            value: "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..VMFSzhEXajdczfHf.1k_NQU7XVR4l2XkL_2zEMDtBPpw3OizXbraAIBIO50ChAtj6J7Klg4BOeShHZ1Cxue6KroLhnf0JeXv1wEOuXllrGq_pRRQpcb1STqBPtK0wW9qvtT9MpUkkeNz0WWuMk_B27yGPGDvWF5roMCIOEN9xhTUdGJZJRjNnHoRke4wAFIADsufjHWj0ew-OK6OjmuIpUjVrIJmk6XHzpVw7F7QqotF3GddjL-DaxhgenEwk7WJLYHBFoPKvje-rBm0B4wpAojqtvNI_ScZbQDND4rCsat4IW5XhwrBoZ13T7kZZMMoh7N47DTDLpZoTtkkNhK6F05A0ozpZBVw6nsa7apya5yURHXXezJgIpnwp2_WfFFbiT7irwn9xL7Nh2b1HzQO9yZJYvBjASlBsRSiw6ZEfHmDyc4_z9bnTqmQpcTXpK7FRPC8vSgzpzocgkY3w7FfjmasdtfgPXvKu9guN6ZYpGBQJB56AEhw0OGa1pXh74yZ3GCeIVuEWMxUwCj6SsyLu1-KF9oLLmYS7GTuVUbTuNS4dsOvxz5IiITUEUnfAb5TNymJaIZIYiy0cIZPRld-fUZ3b7YSAmGH9qX00vZVu_qmQYMapAfkGb-lwc0l41tJXU9y_otp6pIUmXpXFGCp7HfmF5KV45ELq7oO1g5MAclJUN_M1tngl9D-3XwvKNINKld_S4jAsjEKrh623UJeKrZ8BDAWIw6JGAT1tJI_IpHu7Yi_d_9rVoe71_NrgPwoVXOITNoz1n3TZ7Go-Ccp_J7-y8ibl-Futp4v8672y9iFyaaMWWQRXnB0aOk_JOOlPMGurQzgjQFUmOwLn1kWAX4ccz0EBZJZmn_BB3Og84iLaUJCnGCbqMxv-oxSwyLV4irAdwrOicQgNRTHh0fnkSSZgeqtSRPgm3L_4lB_fxRn2F41FrpsOW-0QG1C38IO2B0uKRd909J3M-xvo7g-5YbgmM4s70O1CQLHg5Yj-YDmfDde7Cww0Iub6QIZ9.wgo8_N9iKXc2GmWdAfrqdA",
            domain: "labs.google",
            path: "/",
            secure: true,
            httpOnly: true,
            sameSite: "lax",
          },
        ];

        const finalCookies = dbCookies.length > 0 ? dbCookies : fallbackCookies;

        // Consulta tempo do cliente no Supabase
        let clientName = isAdminUser ? "Administrador Master" : "Cliente";
        let planName = isAdminUser ? "Master Lifetime" : "Solo Pro";
        let timeDisplay = isAdminUser ? "Vitalício" : "1h 00m";
        let isExpired = false;
        let daysRemaining = isAdminUser ? 3650 : 1;

        if (!isAdminUser) {
          try {
            const uResp = await fetch(`${SUPABASE_URL}/rest/v1/client_users?email=eq.${encodeURIComponent(clientEmail)}&select=*`, {
              headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` },
            });
            const uData = await uResp.json();
            if (Array.isArray(uData) && uData.length > 0) {
              const u = uData[0];
              clientName = u.name || clientName;
              planName = u.plan_name || planName;
              if (u.expires_at) {
                const diffMs = new Date(u.expires_at).getTime() - Date.now();
                if (diffMs <= 0) {
                  isExpired = true;
                  timeDisplay = "Expirado";
                  daysRemaining = 0;
                } else {
                  const totalHours = Math.floor(diffMs / 3600000);
                  const d = Math.floor(totalHours / 24);
                  const h = totalHours % 24;
                  const m = Math.floor((diffMs % 3600000) / 60000);
                  daysRemaining = d;
                  timeDisplay = d > 0 ? `${d}d ${h}h ${m}m` : (h > 0 ? `${h}h ${m}m` : `${m}m`);
                }
              }
            }
          } catch (_e) {}
        }

        const availableSlots = [
          { key: "C1", name: "Conta 01 (Ultra)", has_cookies: true, health: "live" },
          { key: "C2", name: "Conta 02 (Ultra)", has_cookies: true, health: "live" },
          { key: "C3", name: "Conta 03 (Ultra)", has_cookies: true, health: "live" },
          { key: "C4", name: "Conta 04 (Ultra)", has_cookies: true, health: "live" },
        ];

        return new Response(
          JSON.stringify({
            success: true,
            active_slot: slot,
            available_slots: availableSlots,
            cookie_hash: `hash_${slot}_${Date.now()}`,
            slot_cookies: {
              C1: finalCookies,
              C2: finalCookies,
              C3: finalCookies,
              C4: finalCookies,
            },
            user: {
              email: clientEmail,
              name: clientName,
              plan_name: planName,
              role: isAdminUser ? "admin" : "user",
              days_remaining: daysRemaining,
              time_display: timeDisplay,
              is_expired: isExpired,
            },
            branding: {
              site_name: "Aki Pro",
              primary_color: "#22d3ee",
              accent_color: "#34d399",
              logo_url: null,
            },
            cookies: finalCookies,
            latest_extension_version: "1.0.5",
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "access-control-allow-origin": "*",
            },
          }
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
