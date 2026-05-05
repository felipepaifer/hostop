"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";

let cachedClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Browser-side Supabase client (singleton). Reads/writes the auth cookies
 * that the server client (and middleware) also use, so the session stays in sync.
 */
export function getBrowserSupabaseClient() {
  if (!cachedClient) {
    cachedClient = createBrowserClient<Database>(
      getSupabaseUrl(),
      getSupabaseAnonKey(),
    );
  }
  return cachedClient;
}
