"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { UnitHandler } from "@/handlers/UnitHandler";
import { Unit } from "@/models/Unit";
import { useAuth } from "./AuthContext";

interface UnitsContextValue {
  units: Unit[];
  setUnits: (units: Unit[]) => void;
  loading: boolean;
  refresh: () => Promise<void>;
  /**
   * Append a freshly-created Unit to the local cache without re-fetching.
   * Use after a successful `UnitHandler.create(...)` — the API returns the
   * row, so we already have the canonical instance and don't need a round
   * trip just to see it in the list / table.
   */
  addUnit: (unit: Unit) => void;
  getUnitById: (id: string | null | undefined) => Unit | undefined;
}

const UnitsContext = createContext<UnitsContextValue | null>(null);

export function UnitsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) {
      setUnits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const next = await UnitHandler.list();
      setUnits(next);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getUnitById = useCallback(
    (id: string | null | undefined) =>
      units.find((unit) => unit.id === id),
    [units],
  );

  // Functional setter form so we don't read stale `units` if multiple adds
  // happen in the same tick (e.g. a future bulk-create flow).
  const addUnit = useCallback((unit: Unit) => {
    setUnits((previousUnits) => {
      // De-dupe by id in case the same row gets pushed twice (e.g. an
      // optimistic add followed by a refetch landing simultaneously).
      if (previousUnits.some((existing) => existing.id === unit.id)) {
        return previousUnits;
      }
      return [...previousUnits, unit];
    });
  }, []);

  const value = useMemo<UnitsContextValue>(
    () => ({ units, setUnits, loading, refresh, addUnit, getUnitById }),
    [units, loading, refresh, addUnit, getUnitById],
  );

  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>;
}

export function useUnits(): UnitsContextValue {
  const ctx = useContext(UnitsContext);
  if (!ctx) throw new Error("useUnits must be used within a UnitsProvider");
  return ctx;
}
