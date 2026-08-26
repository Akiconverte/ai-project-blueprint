import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabase } from "@/integrations/supabase/client";

export const APIRoute = createAPIFileRoute("/api/sync")({
  GET: async ({ request }) => {
    // 1. A extensão passa a versão e o slot desejado via query param
    const url = new URL(request.url);
    const slot = url.searchParams.get("slot");

    if (!slot) {
      return new Response(JSON.stringify({ message: "Slot not provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // A extensão manda o formato "C1", "C2" etc, precisamos achar a conta na base.
    // Como a ordem depende da UI (C1 é a primeira), pegamos todas e indexamos.
    const { data: rows, error } = await supabase
      .from("automation_sessions")
      .select("id, account_name, csrf_token, callback_url, session_token")
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (error || !rows || rows.length === 0) {
      return new Response(JSON.stringify({ message: "No sessions available" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Acha a sessão correspondente ao "CX" (onde X é o index 1-based), com fallback para rows[0]
    const slotNumber = parseInt(slot.replace(/\D/g, "") || "1", 10);
    const slotIndex = Math.max(0, slotNumber - 1);
    const session = rows[slotIndex] || rows[0];

    // Monta a lista de cookies no formato esperado pelo CookieCore
    const cookieList = [];
    if (session.csrf_token) {
      cookieList.push({
        name: "__Host-next-auth.csrf-token",
        value: session.csrf_token,
        domain: "labs.google",
        path: "/",
        secure: true,
        httpOnly: true,
        sameSite: "lax",
      });
    }
    if (session.callback_url) {
      cookieList.push({
        name: "__Secure-next-auth.callback-url",
        value: session.callback_url,
        domain: "labs.google",
        path: "/",
        secure: true,
        sameSite: "lax",
      });
    }
    if (session.session_token) {
      cookieList.push({
        name: "__Secure-next-auth.session-token",
        value: session.session_token,
        domain: "labs.google",
        path: "/",
        secure: true,
        httpOnly: true,
        sameSite: "lax",
      });
    }

    const availableSlots = Array.from({ length: Math.max(rows.length, 4) }, (_, i) => {
      const key = `C${i + 1}`;
      const s = rows[i];
      return {
        key,
        name: s ? s.account_name || `Conta 0${i + 1} (Ultra)` : `Conta 0${i + 1} (Ultra)`,
        has_cookies: Boolean(s?.session_token),
        health: "live",
      };
    });

    // Devolve o formato que o background.js e CookieCore esperam
    return new Response(
      JSON.stringify({
        success: cookieList.length > 0,
        active_slot: slot,
        available_slots: availableSlots,
        cookie_hash: `hash_${session.id}_${slot}_${Date.now()}`,
        user: {
          email: "membro@flowaki.app",
          name: session.account_name || "Membro Aki Pro",
          plan_name: "Solo Pro",
          days_remaining: 30,
          time_display: "30d",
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
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      }
    );
  },
});
