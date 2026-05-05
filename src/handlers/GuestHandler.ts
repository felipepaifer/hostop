import { extractErrorMessage, http } from "@/lib/http";
import { GuestSummary, type GuestSummaryJSON } from "@/models/GuestSummary";

/** Paged-query input shared by all "load more" surfaces. */
export interface GuestsPageRequest {
  /** Free-text search matched against `guest_name` server-side (ILIKE). */
  searchBy?: string;
  /** Zero-based offset into the result set. */
  offset?: number;
  /** Page size. Server clamps to a sane upper bound. */
  limit?: number;
}

/** Paged-query output mirroring `/api/guests`. */
export interface PagedGuests {
  /** Already hydrated `GuestSummary` instances so callers get OOP getters. */
  guests: GuestSummary[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

interface PagedGuestsResponse {
  guests: GuestSummaryJSON[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

/**
 * Handler for the (derived) Guest entity. There is no `guests` table —
 * guest data lives in `reservations.guest_name` and is rolled up
 * server-side by `/api/guests`. This class exists so the UI / context
 * layer never reaches into the HTTP client directly and stays
 * consistent with the `UnitHandler` / `ReservationHandler` patterns.
 */
export class GuestHandler {
  /**
   * Paginated, optionally-searched list of guests for the caller's org.
   * Returns hydrated `GuestSummary` instances so views can use formatters
   * (`formattedRevenue`, `initials`, …) without duplicating logic.
   */
  static async listPaged(req: GuestsPageRequest = {}): Promise<PagedGuests> {
    const params: Record<string, string | number> = {};
    if (req.searchBy && req.searchBy.trim().length > 0) {
      params.searchBy = req.searchBy.trim();
    }
    if (typeof req.limit === "number") params.limit = req.limit;
    if (typeof req.offset === "number") params.offset = req.offset;

    try {
      const { data } = await http.get<PagedGuestsResponse>("/api/guests", { params });
      return {
        guests: data.guests.map(GuestSummary.fromJSON),
        total: data.total,
        hasMore: data.hasMore,
        limit: data.limit,
        offset: data.offset,
      };
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Failed to load guests"));
    }
  }
}
