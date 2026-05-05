import { extractErrorMessage, http } from "@/lib/http";
import { getBrowserSupabaseClient } from "@/lib/supabase/browserClient";
import { Reservation } from "@/models/Reservation";
import type {
  ReservationChannel,
  ReservationStatus,
} from "@/lib/supabase/database.types";

export interface ReservationFilters {
  /** Filter by single unit id. */
  unitId?: string | null;
  /** Filter by status. */
  status?: ReservationStatus | null;
  /**
   * Date range filter (applies to created_at) using HALF-OPEN intervals:
   * created_at >= start AND created_at < (end + 1 day).
   * The handler converts `endInclusiveDate` to its exclusive upper bound.
   */
  startDate?: Date | null;
  endInclusiveDate?: Date | null;
}

export interface PageRequest {
  /** 1-based page index. */
  page: number;
  pageSize: number;
}

export interface PagedReservations {
  reservations: Reservation[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SyncResult {
  syncedCount: number;
  insertedCount: number;
  updatedCount: number;
}

function nextDay(d: Date): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + 1);
  return next;
}

export class ReservationHandler {
  /**
   * Returns all reservations for the current org, ordered by check_in desc.
   * Used by the dashboard which crunches them client-side via DashboardMetrics.
   */
  static async listAll(): Promise<Reservation[]> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("reservations")
      .select("*")
      .order("check_in", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(Reservation.fromRow);
  }

  /**
   * Filterable + paginated query used by the Reservations page.
   * The date range applies to created_at with the half-open contract.
   */
  static async listPaged(
    filters: ReservationFilters,
    page: PageRequest,
  ): Promise<PagedReservations> {
    const supabase = getBrowserSupabaseClient();

    let query = supabase
      .from("reservations")
      .select("*", { count: "exact" })
      .order("check_in", { ascending: false });

    if (filters.unitId) query = query.eq("unit_id", filters.unitId);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.startDate) {
      query = query.gte("created_at", filters.startDate.toISOString());
    }
    if (filters.endInclusiveDate) {
      const exclusiveEnd = nextDay(filters.endInclusiveDate);
      query = query.lt("created_at", exclusiveEnd.toISOString());
    }

    const from = (page.page - 1) * page.pageSize;
    const to = from + page.pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) throw error;

    return {
      reservations: (data ?? []).map(Reservation.fromRow),
      total: count ?? 0,
      page: page.page,
      pageSize: page.pageSize,
    };
  }

  static async create(input: {
    unitId: string;
    guestName: string;
    checkIn: Date;
    checkOut: Date;
    totalRevenue: number;
    status: ReservationStatus;
    channel: ReservationChannel;
  }): Promise<Reservation> {
    const supabase = getBrowserSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data: appUser, error: appUserError } = await supabase
      .from("app_users")
      .select("org_id")
      .eq("id", user.id)
      .single();
    if (appUserError) throw appUserError;

    const { data, error } = await supabase
      .from("reservations")
      .insert({
        org_id: appUser.org_id,
        unit_id: input.unitId,
        guest_name: input.guestName,
        check_in: input.checkIn.toISOString().slice(0, 10),
        check_out: input.checkOut.toISOString().slice(0, 10),
        total_revenue: input.totalRevenue,
        status: input.status,
        channel: input.channel,
      })
      .select("*")
      .single();
    if (error) throw error;
    return Reservation.fromRow(data);
  }

  /**
   * Triggers the server-side sync route. The route handles fake PMS generation
   * and upsert with org scoping; we just surface the resulting counts.
   */
  static async sync(): Promise<SyncResult> {
    try {
      const { data } = await http.post<SyncResult>("/api/sync");
      return data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Sync failed"));
    }
  }

  /**
   * Bonus: ask Claude to summarize an arbitrary inclusive `[start, end]`
   * window. The server converts `end` to its half-open exclusive upper
   * bound (end + 1 day) so KPI math stays consistent with the dashboard.
   */
  static async summarizeRange(input: {
    start: Date;
    end: Date;
  }): Promise<string> {
    try {
      const { data } = await http.post<{ summary: string }>("/api/summarize", {
        start: input.start.toISOString(),
        end: input.end.toISOString(),
      });
      return data.summary;
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Summary failed"));
    }
  }
}
