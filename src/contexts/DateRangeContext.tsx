"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface DateRangeValue {
  /** Inclusive start (00:00 local). */
  start: Date;
  /**
   * Inclusive end date (00:00 local of the END day — same day as the date picker’s “To”).
   * Use `endExclusive` from context for half-open upper bounds.
   *
   * - **Reservations table** (`ReservationHandler.listPaged`): filters `created_at` with
   *   `created_at >= start` and `created_at < endExclusive`.
   * - **Dashboard KPIs** (`KpiGrid`): stay-based metrics use **check-in** in
   *   `[start, endExclusive)` via `DashboardMetrics`.
   */
  end: Date;
}

interface DateRangeContextValue {
  dateRange: DateRangeValue;
  setDateRange: (next: DateRangeValue) => void;
  /** Convenience: end-exclusive upper bound (end + 1 day). */
  endExclusive: Date;
}

const STORAGE_KEY = "hostop:dateRange";

const DateRangeContext = createContext<DateRangeContextValue | null>(null);

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function nextDay(date: Date): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return next;
}

/**
 * Default first-load range: month-to-date (start of the current month →
 * today). Anchoring the upper bound on today (instead of end-of-month) keeps
 * the dashboard's KPIs and the reservations list focused on actuals — future
 * days have no real data, so showing them only dilutes the picture.
 */
function defaultRange(): DateRangeValue {
  const now = new Date();
  return { start: startOfMonth(now), end: startOfDay(now) };
}

function loadRange(): DateRangeValue {
  if (typeof window === "undefined") return defaultRange();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultRange();
    const parsed = JSON.parse(raw) as { start: string; end: string };
    return { start: new Date(parsed.start), end: new Date(parsed.end) };
  } catch {
    return defaultRange();
  }
}

/**
 * Persists the user's last-selected date range across tabs/pages.
 * Per the spec: switching tabs/pages must NOT reset it.
 */
export function DateRangeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dateRange, setDateRangeState] = useState<DateRangeValue>(defaultRange);

  useEffect(() => {
    setDateRangeState(loadRange());
  }, []);

  const setDateRange = useCallback((next: DateRangeValue) => {
    setDateRangeState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          start: next.start.toISOString(),
          end: next.end.toISOString(),
        }),
      );
    }
  }, []);

  const value = useMemo<DateRangeContextValue>(
    () => ({
      dateRange,
      setDateRange,
      endExclusive: nextDay(dateRange.end),
    }),
    [dateRange, setDateRange],
  );

  return (
    <DateRangeContext.Provider value={value}>
      {children}
    </DateRangeContext.Provider>
  );
}

export function useDateRange(): DateRangeContextValue {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error("useDateRange must be used within a DateRangeProvider");
  return ctx;
}
