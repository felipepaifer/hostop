"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { OrganizationHandler } from "@/handlers/OrganizationHandler";
import { Organization } from "@/models/Organization";
import { useAuth } from "./AuthContext";

interface OrganizationContextValue {
  organization: Organization | null;
  setOrganization: (organization: Organization | null) => void;
  loading: boolean;
  refresh: () => Promise<void>;
}

const OrganizationContext = createContext<OrganizationContextValue | null>(null);

export function OrganizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) {
      setOrganization(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const next = await OrganizationHandler.getCurrent();
      setOrganization(next);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<OrganizationContextValue>(
    () => ({ organization, setOrganization, loading, refresh }),
    [organization, loading, refresh],
  );

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization(): OrganizationContextValue {
  const ctx = useContext(OrganizationContext);
  if (!ctx) {
    throw new Error("useOrganization must be used within an OrganizationProvider");
  }
  return ctx;
}
