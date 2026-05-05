import { NextResponse } from "next/server";
import { getServerSupabaseClient } from "@/lib/supabase/serverClient";
import { Reservation } from "@/models/Reservation";
import { Unit } from "@/models/Unit";
import { UnitStats } from "@/models/UnitStats";

export const runtime = "nodejs";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

/**
 * GET /api/units?searchBy=&limit=&offset=
 *
 * Returns the caller's units paginated for "load more" UX, each one paired
 * with its rolled-up reservation metrics (`UnitStats`). RLS on the
 * `units` and `reservations` tables guarantees we only ever see the
 * caller's organization, but we still resolve the user explicitly so
 * unauthenticated requests fail fast with a 401.
 *
 * Why aggregate in app code:
 *   - The dataset per org is small (tens of units, hundreds of stays) so a
 *     single roll-up pass is cheap.
 *   - It keeps the math identical to `UnitStats.rollup` used elsewhere
 *     (dashboard, etc.) so cancellation handling stays consistent.
 *
 * Pagination contract:
 *   - `searchBy` is matched case-insensitively against the unit nickname.
 *   - Sorting is stable (revenue desc, then nickname asc) so paged slices
 *     don't shuffle as the user clicks "Load more".
 *   - `total` is the count of units matching `searchBy` (after filter,
 *     before pagination), not the page size.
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

  // Pull units matching the search filter (RLS scopes to the caller's org).
  let unitsQuery = supabase.from("units").select("*");
  if (searchBy) {
    // ILIKE is case-insensitive; escape the user's input to neuter wildcards.
    unitsQuery = unitsQuery.ilike("nickname", `%${escapeLike(searchBy)}%`);
  }
  const { data: unitRows, error: unitsError } = await unitsQuery;
  if (unitsError) {
    return NextResponse.json({ error: unitsError.message }, { status: 500 });
  }
  const units = (unitRows ?? []).map(Unit.fromRow);

  // Reservations for the org are needed to compute every unit's stats.
  // We grab them all because they're already small and any per-unit
  // aggregation pushed to SQL would diverge from the canonical
  // `UnitStats.rollup` logic (incl. how it treats cancellations).
  const { data: reservationRows, error: reservationsError } = await supabase
    .from("reservations")
    .select("*");
  if (reservationsError) {
    return NextResponse.json({ error: reservationsError.message }, { status: 500 });
  }
  const reservations = (reservationRows ?? []).map(Reservation.fromRow);

  const stats = UnitStats.rollup(units, reservations).sort((leftStat, rightStat) => {
    // Highest revenue first (matches the dashboard's ranking), then a
    // stable secondary by nickname so units with $0 revenue keep a
    // deterministic order across pages.
    if (rightStat.revenue !== leftStat.revenue) {
      return rightStat.revenue - leftStat.revenue;
    }
    return leftStat.unit.displayName.localeCompare(rightStat.unit.displayName);
  });

  const total = stats.length;
  const pageSlice = stats.slice(offset, offset + limit);
  const hasMore = offset + pageSlice.length < total;

  return NextResponse.json({
    units: pageSlice.map((stat) => stat.toJSON()),
    total,
    hasMore,
    limit,
    offset,
  });
}

/**
 * Parse + clamp an integer-valued query param. Falls back to `fallback`
 * when missing or unparseable; clamps the result into `[min, max]`.
 */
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

/**
 * Escape `%` and `_` (SQL LIKE wildcards) plus backslash so user input
 * matches literally. Without this, a search for "10%" would behave like
 * a "starts with 10" pattern.
 */
function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (wildcardChar) => `\\${wildcardChar}`);
}
