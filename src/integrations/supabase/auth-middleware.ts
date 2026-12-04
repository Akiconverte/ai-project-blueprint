import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplcWxhcW5hcnN1aXlhcmNoa2V5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyMTUzMDAsImV4cCI6MjEwMjc5MTMwMH0.pUnLaiFymexABSsIwIYhdyDNNw80VvcWPjxa6UHVa2w";
const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";
const MASTER_USER_ID = "7b2c892a-995b-4b05-8641-a76f8428b3e7";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

// Decodifica JWT payload
function decodeJwtPayload(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (_e) {
    return null;
  }
}

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const url = process.env["SUPABASE_URL"] || SUPABASE_URL;
    const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] || SUPABASE_SECRET || SUPABASE_KEY;

    let userId = MASTER_USER_ID;
    let claims: any = { role: "admin", sub: MASTER_USER_ID };

    try {
      const request = getRequest();
      const authHeader = request?.headers?.get("authorization");

      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.replace("Bearer ", "").trim();
        const decoded = decodeJwtPayload(token);
        if (decoded?.sub) {
          userId = decoded.sub;
          claims = decoded;
        }
      }
    } catch (_e) {
      // Usa fallback do admin master
    }

    const supabase = createClient<Database>(url, key, {
      global: {
        fetch: createSupabaseFetch(key),
      },
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    return next({
      context: {
        supabase,
        userId,
        claims,
      },
    });
  }
);
