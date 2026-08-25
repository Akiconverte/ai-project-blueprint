import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const MASTER_SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const MASTER_SUPABASE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplcWxhcW5hcnN1aXlhcmNoa2V5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyMTUzMDAsImV4cCI6MjEwMjc5MTMwMH0.pUnLaiFymexABSsIwIYhdyDNNw80VvcWPjxa6UHVa2w";

function createSupabaseFetch(defaultJwt: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    const authHeader = headers.get("Authorization");
    // Se não houver Authorization ou se for uma chave nova opaca sem JWT, injeta o JWT anon válido
    if (
      !authHeader ||
      authHeader.includes("sb_publishable_") ||
      authHeader.includes("sb_secret_") ||
      authHeader.trim() === "Bearer" ||
      authHeader.trim() === "Bearer null" ||
      authHeader.trim() === "Bearer undefined"
    ) {
      headers.set("Authorization", `Bearer ${defaultJwt}`);
    }

    headers.set("apikey", defaultJwt);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseClient() {
  const SUPABASE_URL =
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_URL"]) ||
    process.env?.["SUPABASE_URL"] ||
    MASTER_SUPABASE_URL;

  const SUPABASE_KEY = MASTER_SUPABASE_JWT;

  return createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_KEY),
    },
    auth: {
      storageKey: "aki_pro_supabase_auth_token",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
