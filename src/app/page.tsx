import { redirect } from "next/navigation";
import { getServerSupabaseClient } from "@/lib/supabase/serverClient";

export default async function HomePage() {
  const supabase = getServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  redirect(user ? "/dashboard" : "/login");
}
