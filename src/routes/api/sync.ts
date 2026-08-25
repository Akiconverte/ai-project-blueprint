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

    // Acha a sessão correspondente ao "CX" (onde X é o index 1-based)
    const slotIndex = parseInt(slot.replace("C", ""), 10) - 1;
    const session = rows[slotIndex];

    if (!session) {
      return new Response(JSON.stringify({ message: "Slot not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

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

    const availableSlots = rows.map((_, idx) => `C${idx + 1}`);

    // Devolve o formato que o background.js e CookieCore esperam
    return new Response(
      JSON.stringify({
        success: true,
        active_slot: slot,
        available_slots: availableSlots.length > 0 ? availableSlots : ["C1"],
        cookie_hash: `hash_${session.id}_${Date.now()}`,
        user: {
          email: "Workspace Member",
          name: session.account_name || "FlowAki User",
          plan_name: "Workspace Member",
          days_remaining: 30,
          time_display: "30d",
        },
        cookies: cookieList,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  },
});
