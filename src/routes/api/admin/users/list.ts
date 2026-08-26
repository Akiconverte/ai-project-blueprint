import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabaseAdmin } from "@/lib/supabase-server";

export const APIRoute = createAPIFileRoute("/api/admin/users/list")({
  GET: async () => {
    try {
      const { data, error } = await supabaseAdmin
        .from("client_users")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return new Response(JSON.stringify({ success: false, error: error.message, users: [] }), {
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      return new Response(JSON.stringify({ success: true, users: data || [] }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: String(err), users: [] }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
});
