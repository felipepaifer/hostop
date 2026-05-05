import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import {
  getSupabaseAnonKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from "./env";

/**
 * Server-side Supabase client bound to the current request's cookies.
 * Use inside Server Components, Route Handlers, and Server Actions.
 *
 * Cookie writes from Server Components are intentionally swallowed: Next.js
 * forbids mutating cookies during render. Token refreshes happen in the
 * middleware instead, so this is safe.
 */
export function getServerSupabaseClient() {
  const cookieStore = cookies();

  return createServerClient<Database>(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: CookieOptions;
          }>,
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Called from a Server Component during render - ignore.
          }
        },
      },
    },
  );
}

/**
 * Privileged service-role client. Bypasses RLS - use ONLY in trusted
 * server code (route handlers, edge functions) and never in user code.
 * We still always pass `org_id` explicitly to keep tenant scoping safe.
 */
export function getServiceRoleSupabaseClient() {
  return createClient<Database>(getSupabaseUrl(), getSupabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
