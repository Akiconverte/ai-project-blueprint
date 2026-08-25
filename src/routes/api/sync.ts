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

    // Devolve o formato que o fake-models-main e CookieCore esperam internamente
    return new Response(
      JSON.stringify({
        success: true,
        accountName: session.account_name,
        targetUrl: "https://labs.google/fx/api/auth/session",
        credentials: {
          csrfToken: session.csrf_token,
          callbackUrl: session.callback_url,
          sessionToken: session.session_token,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  },
});
