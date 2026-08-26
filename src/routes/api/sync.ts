import { createAPIFileRoute } from "@tanstack/react-start/api";
import { supabaseAdmin } from "@/lib/supabase-server";

export const APIRoute = createAPIFileRoute("/api/sync")({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const slotParam = (url.searchParams.get("slot") || "C1").toUpperCase();
    const sessionIdParam = url.searchParams.get("sessionId") || "";
    const clientEmail = (url.searchParams.get("email") || "").toLowerCase().trim();
    const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";
    const isAdminUser = clientEmail === MASTER_ADMIN_EMAIL.toLowerCase();

    // 1. Rejeição imediata se não houver email informado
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
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        },
      );
    }

    // 2. Validação do usuário e expiração real no Supabase
    let isExpired = false;
    let isBlocked = false;
    let daysRemaining = isAdminUser ? 3650 : 30;
    let timeDisplay = isAdminUser ? "Vitalício" : "30d";
    let planName = isAdminUser ? "Master Lifetime" : "Solo Pro";
    let clientName = isAdminUser ? "Administrador Master" : "Cliente Aki Pro";

    if (!isAdminUser) {
      let foundUser = false;
      try {
        const { data: userRecords } = await supabaseAdmin
          .from("client_users")
          .select("*")
          .eq("email", clientEmail);

        if (userRecords && userRecords.length > 0) {
          const u = userRecords[0];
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

    // Se estiver expirado, bloqueado ou não cadastrado, encerra com 403 e sem cookies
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
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        },
      );
    }

    let authUserId = null;
    try {
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
      if (listData && listData.users) {
        const u = listData.users.find(u => u.email?.toLowerCase() === clientEmail.toLowerCase());
        if (u) authUserId = u.id;
      }
    } catch (e) {}

    // 3. Busca sessões ativas do Google Flow
    let fetchQuery = supabaseAdmin
      .from("automation_sessions")
      .select("id, account_name, csrf_token, callback_url, session_token")
      .is("deleted_at", null)
      .order("created_at", { ascending: true });
      
    if (authUserId && !isAdminUser) {
        fetchQuery = fetchQuery.eq("user_id", authUserId);
    }

    const { data: rows, error } = await fetchQuery;

    if (error || !rows || rows.length === 0) {
      return new Response(
        JSON.stringify({ success: false, message: "No sessions available", cookies: [] }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        },
      );
    }

    // Identifica a sessão pelo UUID ou pelo slot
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

    // 4. Monta a lista de cookies apenas para a sessão solicitada
    const cookieList = [];
    if (targetSession) {
      if (targetSession.csrf_token) {
        cookieList.push({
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
        cookieList.push({
          name: "__Secure-next-auth.callback-url",
          value: targetSession.callback_url,
          domain: "labs.google",
          path: "/",
          secure: true,
          sameSite: "lax",
        });
      }
      if (targetSession.session_token) {
        cookieList.push({
          name: "__Secure-next-auth.session-token",
          value: targetSession.session_token,
          domain: "labs.google",
          path: "/",
          secure: true,
          httpOnly: true,
          sameSite: "lax",
        });
      }
    }

    // 5. Lista limpa e opaca de slots (sem vazar dados sensíveis)
    const availableSlots = rows.map((session, i) => ({
      id: session.id,
      key: `C${i + 1}`,
      name: `Session ${i + 1}`,
      label: session.account_name || `Session ${i + 1}`,
    }));

    return new Response(
      JSON.stringify({
        success: cookieList.length > 0,
        active_slot: activeSlotKey,
        active_session_id: targetSession?.id || "",
        available_slots: availableSlots,
        cookie_hash: `hash_${targetSession?.id}_${Date.now()}`,
        user: {
          email: clientEmail,
          name: targetSession?.account_name || clientName,
          plan_name: planName,
          role: isAdminUser ? "admin" : "user",
          days_remaining: daysRemaining,
          time_display: timeDisplay,
          is_expired: false,
          is_blocked: false,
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
      },
    );
  },
});
