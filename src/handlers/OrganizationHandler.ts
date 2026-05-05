import { getBrowserSupabaseClient } from "@/lib/supabase/browserClient";
import { Organization } from "@/models/Organization";

export class OrganizationHandler {
  /**
   * Returns the org for the current signed-in user (RLS does the scoping for us).
   * Always returns an `Organization` instance so callers get OOP getters.
   */
  static async getCurrent(): Promise<Organization | null> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("organizations")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return Organization.fromRow(data);
  }

  static async getById(id: string): Promise<Organization | null> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("organizations")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return Organization.fromRow(data);
  }
}
