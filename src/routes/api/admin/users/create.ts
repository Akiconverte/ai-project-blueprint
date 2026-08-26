import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabaseAdmin } from "@/lib/supabase-server";

export const APIRoute = createAPIFileRoute("/api/admin/users/create")({
  POST: async ({ request }) => {
    try {
      const body = await request.json();
      const { name, email, password = "123456", planName = "Solo Pro", value = 1, unit = "hours" } = body;

      if (!email) {
        return new Response(JSON.stringify({ success: false, error: "E-mail é obrigatório." }), {
          status: 400,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      // Calcula expiração
      let durationMs = 3600000;
      if (unit === "minutes") durationMs = Number(value) * 60 * 1000;
      else if (unit === "hours") durationMs = Number(value) * 3600 * 1000;
      else if (unit === "days") durationMs = Number(value) * 86400 * 1000;
      else if (unit === "months") durationMs = Number(value) * 30 * 86400 * 1000;

      const expiresAt = new Date(Date.now() + durationMs).toISOString();

      // 1. Tenta criar usuário no Supabase Auth
      try {
        await supabaseAdmin.auth.admin.createUser({
          email: email.toLowerCase().trim(),
          password: password || "123456",
          user_metadata: { name },
          email_confirm: true,
        });
      } catch (_authErr) {}

      // 2. Upsert na tabela client_users
      const { data: existing } = await supabaseAdmin
        .from("client_users")
        .select("id")
        .eq("email", email.toLowerCase().trim())
        .maybeSingle();

      let result;
      if (existing) {
        const { data, error } = await supabaseAdmin
          .from("client_users")
          .update({
            name,
            plan_name: planName,
            role: "user",
            expires_at: expiresAt,
            is_active: true,
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) throw error;
        result = data;
      } else {
        const { data, error } = await supabaseAdmin
          .from("client_users")
          .insert({
            name,
            email: email.toLowerCase().trim(),
            plan_name: planName,
            role: "user",
            expires_at: expiresAt,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;
        result = data;
      }

      return new Response(JSON.stringify({ success: true, user: result }), {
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
