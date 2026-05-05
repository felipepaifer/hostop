import { extractErrorMessage, http } from "@/lib/http";
import { getBrowserSupabaseClient } from "@/lib/supabase/browserClient";
import { User } from "@/models/User";

/**
 * Handles all authentication round-trips. Lives on the client (browser).
 * Server-side code should use getServerSupabaseClient directly.
 */
export class AuthHandler {
  static async signUp(params: {
    email: string;
    password: string;
    organizationName?: string;
  }): Promise<{ userId: string | null; needsEmailConfirmation: boolean }> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          organization_name: params.organizationName?.trim() || "",
        },
      },
    });
    if (error) throw error;
    return {
      userId: data.user?.id ?? null,
      needsEmailConfirmation: !data.session,
    };
  }

  static async signInWithPassword(params: {
    email: string;
    password: string;
  }): Promise<void> {
    const supabase = getBrowserSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: params.email,
      password: params.password,
    });
    if (error) throw error;
  }

  static async signOut(): Promise<void> {
    const supabase = getBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Returns the current app_users row for the signed-in auth user, as a `User`
   * model instance. Returns null when no one is signed in.
   *
   * Self-healing: if there is a signed-in auth user but no matching
   * `app_users` row (e.g. they signed up before the SQL trigger from
   * `0001_init.sql` was installed), this calls `/api/bootstrap` to create
   * an organization + app_users row server-side, then re-queries.
   */
  static async getCurrentUser(): Promise<User | null> {
    const supabase = getBrowserSupabaseClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return null;

    const { data, error } = await supabase
      .from("app_users")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error) throw error;
    if (data) return User.fromRow(data);

    // Missing app_users row → ask the server to bootstrap an org for this
    // auth user using the service role, then re-query through RLS.
    await AuthHandler.bootstrapOrg();
    const { data: retried, error: retryError } = await supabase
      .from("app_users")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();
    if (retryError) throw retryError;
    if (!retried) return null;
    return User.fromRow(retried);
  }

  /**
   * Calls the server-side bootstrap endpoint that ensures the current auth
   * user has an `app_users` row + organization. No-op if one already exists.
   */
  private static async bootstrapOrg(): Promise<void> {
    try {
      await http.post("/api/bootstrap");
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Bootstrap failed"));
    }
  }
}
