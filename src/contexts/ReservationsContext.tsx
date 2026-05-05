"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ReservationHandler } from "@/handlers/ReservationHandler";
import { Reservation } from "@/models/Reservation";
import { useAuth } from "./AuthContext";

interface ReservationsContextValue {
  reservations: Reservation[];
  setReservations: (reservations: Reservation[]) => void;
  loading: boolean;
  refresh: () => Promise<void>;
  /** Imperatively replace the working set with a freshly-loaded copy. */
  reload: () => Promise<void>;
}

const ReservationsContext = createContext<ReservationsContextValue | null>(null);

export function ReservationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) {
      setReservations([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const next = await ReservationHandler.listAll();
      setReservations(next);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<ReservationsContextValue>(
    () => ({
      reservations,
      setReservations,
      loading,
      refresh,
      reload: refresh,
    }),
    [reservations, loading, refresh],
  );

  return (
    <ReservationsContext.Provider value={value}>
      {children}
    </ReservationsContext.Provider>
  );
}

export function useReservations(): ReservationsContextValue {
  const ctx = useContext(ReservationsContext);
  if (!ctx) {
    throw new Error("useReservations must be used within a ReservationsProvider");
  }
  return ctx;
}
