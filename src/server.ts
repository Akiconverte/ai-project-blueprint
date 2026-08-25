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
        const clientEmail = url.searchParams.get("email") || "bibliainanime@gmail.com";
        const clientUser = findUserByEmail(clientEmail) || readUsers()[1] || readUsers()[0];
        const timeInfo = calculateTimeRemaining(clientUser.expiresAt);

        const cookieList = [
          {
            name: "__Host-next-auth.csrf-token",
            value: "042fbc631dd5d0876f2393a3aaf5c7f449fb95013959cbea0c1a3c30503775f6%7C3e947e71729df43339623a92424b4e7a3b080f0b735738504fbf92c821970db8",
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
            value: "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..5mSkBGxG5J9179qd.Wl5EkcNYoOxTEZAX6NuqoMb_CWwUj0DvwVF0bJJ4kSIW7tKlhRooTRmXI_Isj1yLMGwfMnlxnuGCh85ipsX8NSfDJRQ8twRw8TUfClk1b9ZTZoQ12rBCgk5QWGFCgvoMn_8sg9pRyOUS6bJTJRb0csDqEBmI8x_vZBVBskqWYSPpIbVaZmZ9F_lho14zehtCMbNCbh9qdqEuxhfBwvkpaMGD_V1yzftTFHJSoTuPcvGr2YORRKUfSGLeqPkKkRckxfOmTLXYQmduxYYPtH3n4WrlSLE00P0TAwfHGpGBsiMwHzT71hACHikyeWhqgxGqhaFN1yRYDW5s3g-tbXT5sIb4M4ZkFgVDRhOsME1SWylSdQLjyjGt2IBG-2MgT5dKNdWjYyD4TRDkViiD-CQrHO4ZI9Fo0l1G3mBo1rH86e1sD0pPC_KHpxDXvRybJeKS2Dq65S-goeJO-i-6H5xvDHG8eMTVQyKbgcJBGvg7e45qoBa7HDe_OzOwazAUrZgFxFofVgPFh_nKySC1zxe9QtOTgyc1ZUN-b2_1AaPc3O0wUQsFbm1tAqLBSEx4wqvq1SNNWPDXFWG9dhCmAocjJhUGHi4LQhBF5HhFnvsanGMjQp4G5PD9yWPl1XBAXzEcXbVuXzBh4l1BsRX6WPktdV0KDcytZ77NkgaqcHPOcxhLPMlYk-vmZNzFD4IJkqk--7hBYmSKYrX1wE6urCjgusX8RCGY8JmxV4fvt4g9rGAS5vvwzIN7kvJNZ4SbCUcx2vO8CviNWAL9I93n-86ccseRIR5CMwSt7wLV8Hq9bb0WTal9wH_g_8xs2Sbkh1PVWlJ3FUtsPQGzJH9AZpgtO30wKwBUNLrg8PS1HlKvkX5tGppwTy3yZxFbSEh1zV5K4YJHDDmGvfF6ZgdVevTj73nyFeKwNcPSfWr29H8Ol_e0sI-HSSWOgvXWY55m8hTrO2BJmN__8fjH77MF1lJGhJtSPZqHJxlGD378n0tHCkmCQjY.iNY3Gms2ECu-XXhc2P7RVA",
            domain: "labs.google",
            path: "/",
            secure: true,
            httpOnly: true,
            sameSite: "lax",
          },
        ];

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
            cookie_hash: `hash_${slot}_1790260751`,
            slot_cookies: {
              C1: cookieList,
              C2: cookieList,
              C3: cookieList,
              C4: cookieList,
            },
            // Identidade do CLIENTE AUTENTICADO (não a do Google)
            user: {
              email: clientUser.email,
              name: clientUser.name,
              plan_name: clientUser.planName,
              user_type: clientUser.role === "admin" ? "admin" : "paid",
              expiry_at: clientUser.expiresAt,
              days_remaining: timeInfo.days,
              time_display: timeInfo.timeDisplay,
              is_expired: timeInfo.isExpired,
            },
            branding: {
              site_name: "Aki Pro",
              primary_color: "#22d3ee",
              accent_color: "#34d399",
              logo_url: null,
            },
            cookies: cookieList,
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
