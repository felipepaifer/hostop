import { extractErrorMessage, http } from "@/lib/http";
import { getBrowserSupabaseClient } from "@/lib/supabase/browserClient";
import { Unit } from "@/models/Unit";
import { UnitStats, type UnitStatsJSON } from "@/models/UnitStats";

export interface CreateUnitInput {
  nickname: string;
  city: string;
  bedrooms: number;
  baseNightlyRate: number;
}

/** Paged-query input shared by all "load more" surfaces. */
export interface UnitsPageRequest {
  /** Free-text search matched against the unit nickname (server-side ILIKE). */
  searchBy?: string;
  /** Zero-based offset into the result set. */
  offset?: number;
  /** Page size. Server clamps to a sane upper bound. */
  limit?: number;
}

/** Paged-query output mirroring `/api/units`. */
export interface PagedUnits {
  /** Already hydrated `UnitStats` instances so callers get OOP getters. */
  stats: UnitStats[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

interface PagedUnitsResponse {
  units: UnitStatsJSON[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

export class UnitHandler {
  static async list(): Promise<Unit[]> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("units")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(Unit.fromRow);
  }

  /**
   * Paginated, optionally-searched list of units with their rolled-up
   * reservation stats. Hits `/api/units` so aggregation runs server-side
   * and stays consistent with the dashboard's revenue contract.
   *
   * Returns hydrated `UnitStats` instances (not raw JSON) so the table
   * can use `.formattedRevenue`, `.formattedLastStay`, etc. without
   * re-implementing formatters.
   */
  static async listPaged(req: UnitsPageRequest = {}): Promise<PagedUnits> {
    // Build the params object axios will serialize. Skip empty values so
    // the resulting URL stays clean (e.g. no `?searchBy=&limit=...`).
    const params: Record<string, string | number> = {};
    if (req.searchBy && req.searchBy.trim().length > 0) {
      params.searchBy = req.searchBy.trim();
    }
    if (typeof req.limit === "number") params.limit = req.limit;
    if (typeof req.offset === "number") params.offset = req.offset;

    try {
      const { data } = await http.get<PagedUnitsResponse>("/api/units", { params });
      return {
        stats: data.units.map(UnitStats.fromJSON),
        total: data.total,
        hasMore: data.hasMore,
        limit: data.limit,
        offset: data.offset,
      };
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Failed to load units"));
    }
  }

  static async getById(id: string): Promise<Unit | null> {
    const supabase = getBrowserSupabaseClient();
    const { data, error } = await supabase
      .from("units")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return Unit.fromRow(data);
  }

  /**
   * Creates a unit scoped to the caller's org. RLS rejects writes with the
   * wrong `org_id`, so we look it up first and pass it explicitly.
   */
  static async create(input: CreateUnitInput): Promise<Unit> {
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
      .from("units")
      .insert({
        org_id: appUser.org_id,
        nickname: input.nickname,
        city: input.city,
        bedrooms: input.bedrooms,
        base_nightly_rate: input.baseNightlyRate,
      })
      .select("*")
      .single();
    if (error) throw error;
    return Unit.fromRow(data);
  }

  static async delete(id: string): Promise<void> {
    const supabase = getBrowserSupabaseClient();
    const { error } = await supabase.from("units").delete().eq("id", id);
    if (error) throw error;
  }
}
