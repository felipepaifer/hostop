"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AuthHandler } from "@/handlers/AuthHandler";
import { getBrowserSupabaseClient } from "@/lib/supabase/browserClient";
import { User } from "@/models/User";

interface AuthContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      const next = await AuthHandler.getCurrentUser();
      setUser(next);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();

    const supabase = getBrowserSupabaseClient();
    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      setUser,
      loading,
      refresh,
      signOut: async () => {
        await AuthHandler.signOut();
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
