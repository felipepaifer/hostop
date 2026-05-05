import { NextResponse } from "next/server";
import {
  getServerSupabaseClient,
  getServiceRoleSupabaseClient,
} from "@/lib/supabase/serverClient";

export const runtime = "nodejs";

/**
 * Self-healing endpoint: makes sure the currently signed-in `auth.users`
 * has a matching `app_users` row + organization. Callers (typically
 * `AuthHandler.getCurrentUser`) hit this when they detect a missing row,
 * which usually means:
 *   - the SQL trigger from migration `0001_init.sql` wasn't installed yet
 *     when this user signed up, OR
 *   - the trigger errored at signup time for some reason.
 *
 * Behaviour:
 *   - If the user already has an `app_users` row → return it as-is (200).
 *   - If not → create an organization (named after their email local part,
 *     or the `organization_name` from `raw_user_meta_data`) AND an
 *     `app_users` row, then return the new row.
 *
 * Uses the service-role client to bypass RLS on insert. Always scopes by
 * the authenticated user id from the cookie session, so a user can never
 * bootstrap an org on someone else's behalf.
 */
export async function POST() {
  const supabase = getServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getServiceRoleSupabaseClient();

  // Already bootstrapped?
  const { data: existing, error: existingError } = await admin
    .from("app_users")
    .select("id, org_id, email, created_at")
    .eq("id", user.id)
    .maybeSingle();
  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 500 });
  }
  if (existing) {
    return NextResponse.json({ appUser: existing, created: false });
  }

  // Otherwise create an org and link this user to it.
  const metaName = (user.user_metadata?.organization_name as string | undefined)?.trim();
  const fallbackName = `${(user.email ?? "user").split("@")[0]}'s workspace`;
  const orgName = metaName && metaName.length > 0 ? metaName : fallbackName;

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: orgName })
    .select("id, name, created_at")
    .single();
  if (orgError || !org) {
    return NextResponse.json(
      { error: orgError?.message ?? "Could not create organization" },
      { status: 500 },
    );
  }

  const { data: appUser, error: appUserError } = await admin
    .from("app_users")
    .insert({
      id: user.id,
      org_id: org.id,
      email: user.email ?? "",
    })
    .select("id, org_id, email, created_at")
    .single();
  if (appUserError || !appUser) {
    return NextResponse.json(
      { error: appUserError?.message ?? "Could not create app_users row" },
      { status: 500 },
    );
  }

  return NextResponse.json({ appUser, created: true });
}
