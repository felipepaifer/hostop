import { NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/serverClient";
import { DashboardMetrics } from "@/models/DashboardMetrics";
import { Reservation } from "@/models/Reservation";
import { Unit } from "@/models/Unit";
import { AnthropicService } from "@/ai/services/AnthropicService";

export const runtime = "nodejs";

interface RequestBody {
  /** Inclusive start of the date range (ISO datetime). */
  start?: string;
  /** Inclusive end of the date range (ISO datetime). */
  end?: string;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});
const longDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const monthFmt = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

function nextDay(d: Date): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + 1);
  return next;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Best-effort human label for the chosen window. We special-case "the
 * range covers exactly one calendar month" because "April 2026" reads
 * better than "Apr 1, 2026 to Apr 30, 2026". Everything else falls back
 * to "<start> to <end>" (using the word "to" so the dash-stripper in the
 * prompt doesn't have to clean up an en-dash later).
 */
function buildPeriodLabel(start: Date, endInclusive: Date): string {
  const startMonth = startOfMonth(start);
  const endMonthBoundary = new Date(
    endInclusive.getFullYear(),
    endInclusive.getMonth() + 1,
    0,
  );
  const isWholeMonth =
    isSameDay(start, startMonth) &&
    isSameDay(endInclusive, endMonthBoundary) &&
    start.getMonth() === endInclusive.getMonth() &&
    start.getFullYear() === endInclusive.getFullYear();

  if (isWholeMonth) {
    return monthFmt.format(start);
  }
  return `${longDateFmt.format(start)} to ${longDateFmt.format(endInclusive)}`;
}

export async function POST(request: Request) {
  const supabase = getServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as RequestBody;

  // Default to the current calendar month if the client didn't pass a range.
  // Keeps the endpoint usable from cURL / smoke tests without ceremony.
  const fallbackEnd = new Date();
  const fallbackStart = startOfMonth(fallbackEnd);

  const start = body.start ? new Date(body.start) : fallbackStart;
  const endInclusive = body.end ? new Date(body.end) : fallbackEnd;

  if (Number.isNaN(start.getTime()) || Number.isNaN(endInclusive.getTime())) {
    return NextResponse.json(
      { error: "Invalid 'start' or 'end' in request body." },
      { status: 400 },
    );
  }
  if (endInclusive < start) {
    return NextResponse.json(
      { error: "'end' must be on or after 'start'." },
      { status: 400 },
    );
  }

  // The dashboard contract treats the date range as inclusive on both ends;
  // DashboardMetrics expects half-open `[start, endExclusive)`, so we add
  // a day to the end of the user's selection.
  const endExclusive = nextDay(endInclusive);

  // RLS scopes both queries to the caller's org.
  const [{ data: reservationRows }, { data: unitRows }] = await Promise.all([
    supabase.from("reservations").select("*"),
    supabase.from("units").select("*"),
  ]);

  const reservations = (reservationRows ?? []).map(Reservation.fromRow);
  const units = (unitRows ?? []).map(Unit.fromRow);
  const metrics = DashboardMetrics.for(reservations, units);

  const totalRevenue = metrics.totalRevenueInRange(start, endExclusive);
  const totalReservations = metrics.totalReservationsInRange(start, endExclusive);
  const occupancy = metrics.occupancyInRange(start, endExclusive);
  const adr = metrics.adrInRange(start, endExclusive);

  const periodLabel = buildPeriodLabel(start, endInclusive);

  if (!AnthropicService.isEnabled) {
    const fallback =
      `${periodLabel} brought in ${currency.format(totalRevenue)} across ` +
      `${totalReservations} reservations, with an average daily rate of ` +
      `${currency.format(adr)} and ${percent.format(occupancy)} occupancy. ` +
      `Set ANTHROPIC_API_KEY to get a Claude-written narrative.`;
    return NextResponse.json({ summary: fallback });
  }

  try {
    const summary = await AnthropicService.summarizePerformance({
      periodLabel,
      totalRevenueFormatted: currency.format(totalRevenue),
      totalReservations,
      occupancyFormatted: percent.format(occupancy),
      adrFormatted: currency.format(adr),
      activeUnits: units.length,
    });
    return NextResponse.json({ summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Claude call failed" },
      { status: 502 },
    );
  }
}
