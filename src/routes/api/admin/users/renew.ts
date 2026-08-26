import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabaseAdmin } from "@/lib/supabase-server";

export const APIRoute = createAPIFileRoute("/api/admin/users/renew")({
  POST: async ({ request }) => {
    try {
      const body = await request.json();
      const { id, value, unit } = body;

      let durationMs = 3600000;
      if (unit === "minutes") durationMs = Number(value) * 60 * 1000;
      else if (unit === "hours") durationMs = Number(value) * 3600 * 1000;
      else if (unit === "days") durationMs = Number(value) * 86400 * 1000;
      else if (unit === "months") durationMs = Number(value) * 30 * 86400 * 1000;

      const { data: user, error: fetchErr } = await supabaseAdmin
        .from("client_users")
        .select("*")
        .eq("id", id)
        .single();

      if (fetchErr || !user) {
        return new Response(JSON.stringify({ success: false, error: "Usuário não encontrado" }), {
          status: 404,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      let baseTime = Date.now();
      if (user.expires_at) {
        const exp = new Date(user.expires_at).getTime();
        if (exp > Date.now()) baseTime = exp;
      }

      const nextExpiresAt = new Date(baseTime + durationMs).toISOString();

      const { data: updated, error: updateErr } = await supabaseAdmin
        .from("client_users")
        .update({ expires_at: nextExpiresAt, is_active: true })
        .eq("id", id)
        .select()
        .single();

      if (updateErr) throw updateErr;

      return new Response(JSON.stringify({ success: true, user: updated }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: String(err) }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
});
