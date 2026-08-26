import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabase } from "@/integrations/supabase/client";

export const APIRoute = createAPIFileRoute("/api/sessions")({
  GET: async () => {
    try {
      const { data, error } = await supabase
        .from("automation_sessions")
        .select("id, account_name, target_url, csrf_token, callback_url, session_token, status, created_at, updated_at")
        .is("deleted_at", null)
        .order("created_at", { ascending: true });

      if (error) {
        return new Response(JSON.stringify({ success: false, error: error.message, sessions: [] }), {
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      return new Response(JSON.stringify({ success: true, sessions: data || [] }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: String(err), sessions: [] }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },

  POST: async ({ request }) => {
    try {
      const body = await request.json();
      const accountName = (body.accountName || body.account_name || "Conta Ultra").trim();
      const targetUrl = (body.targetUrl || body.target_url || "https://labs.google/fx/tools/flow").trim();
      const csrfToken = (body.csrfToken || body.csrf_token || "").trim();
      const callbackUrl = (body.callbackUrl || body.callback_url || "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow").trim();
      const sessionToken = (body.sessionToken || body.session_token || "").trim();
      const isActive = body.isActive !== undefined ? body.isActive : true;

      const payload: Record<string, any> = {
        account_name: accountName,
        target_url: targetUrl,
        is_active: isActive,
        status: "active",
        updated_at: new Date().toISOString(),
      };

      if (csrfToken) payload.csrf_token = csrfToken;
      if (callbackUrl) payload.callback_url = callbackUrl;
      if (sessionToken) payload.session_token = sessionToken;

      let resultData = null;

      if (body.id) {
        // Atualização de conta existente
        const { data, error } = await supabase
          .from("automation_sessions")
          .update(payload)
          .eq("id", body.id)
          .select()
          .single();

        if (error) {
          return new Response(JSON.stringify({ success: false, error: error.message }), {
            status: 400,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          });
        }
        resultData = data;
      } else {
        // Inserção de nova conta
        const { data, error } = await supabase
          .from("automation_sessions")
          .insert(payload)
          .select()
          .single();

        if (error) {
          return new Response(JSON.stringify({ success: false, error: error.message }), {
            status: 400,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          });
        }
        resultData = data;
      }

      return new Response(JSON.stringify({ success: true, session: resultData }), {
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
