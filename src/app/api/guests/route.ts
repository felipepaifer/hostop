import { NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/serverClient";
import { GuestSummary } from "@/models/GuestSummary";
import { Reservation } from "@/models/Reservation";

export const runtime = "nodejs";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

/**
 * GET /api/guests?searchBy=&limit=&offset=
 *
 * The schema doesn't model guests as first-class entities — they're
 * derived from `reservations.guest_name`. We:
 *   1. fetch every reservation matching `searchBy` (RLS-scoped),
 *   2. roll them up via `GuestSummary.rollup` (cancellations excluded
 *      from revenue / nights, sorted by revenue desc),
 *   3. slice the result for "load more" pagination.
 *
 * Reservations volume per org is small enough (hundreds) that aggregating
 * in app code is cheap and keeps the math 1:1 with the GuestSummary
 * model used elsewhere.
 *
 * Pagination contract:
 *   - `searchBy` is matched ILIKE against `guest_name` server-side, so we
 *     never even pull rows the user filtered out.
 *   - `total` reflects unique guests after the search filter, before
 *     pagination — it's what the UI labels "X unique guests match".
 */
export async function GET(request: Request) {
  const supabase = getServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const searchBy = (url.searchParams.get("searchBy") ?? "").trim();
  const limit = clampInt(url.searchParams.get("limit"), DEFAULT_LIMIT, 1, MAX_LIMIT);
  const offset = clampInt(url.searchParams.get("offset"), 0, 0, Number.MAX_SAFE_INTEGER);

  let reservationsQuery = supabase.from("reservations").select("*");
  if (searchBy) {
    reservationsQuery = reservationsQuery.ilike(
      "guest_name",
      `%${escapeLike(searchBy)}%`,
    );
  }
  const { data, error } = await reservationsQuery;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const reservations = (data ?? []).map(Reservation.fromRow);
  const guests = GuestSummary.rollup(reservations);

  const total = guests.length;
  const pageSlice = guests.slice(offset, offset + limit);
  const hasMore = offset + pageSlice.length < total;

  return NextResponse.json({
    guests: pageSlice.map((guest) => guest.toJSON()),
    total,
    hasMore,
    limit,
    offset,
  });
}

function clampInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw == null) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (wildcardChar) => `\\${wildcardChar}`);
}
