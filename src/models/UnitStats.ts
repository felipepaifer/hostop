import { Reservation } from "./Reservation";
import { Unit, type UnitJSON } from "./Unit";

/**
 * Wire shape for `UnitStats`. Keeping it explicit means the API route and the
 * client handler share one source of truth and we don't accidentally rely on
 * Date instances surviving JSON round-trips.
 */
export interface UnitStatsJSON {
  unit: UnitJSON;
  reservationCount: number;
  nightsSold: number;
  revenue: number;
  /** ISO timestamp, or `null` when the unit has no non-cancelled stays. */
  lastStay: string | null;
}

/**
 * Derived view that pairs a `Unit` with rolled-up reservation metrics.
 *
 * Stays consistent with the dashboard's revenue contract:
 *   - **Cancelled stays are excluded** from `revenue` and `reservationCount`.
 *   - `lastStay` is the most recent **check-in** date across non-cancelled stays.
 *   - `nightsSold` is the sum of `nights` across non-cancelled stays.
 *
 * Exposes formatters for the table UI so views never re-implement currency /
 * date formatting locally.
 */
export class UnitStats {
  readonly unit: Unit;
  readonly reservationCount: number;
  readonly nightsSold: number;
  readonly revenue: number;
  readonly lastStay: Date | null;

  constructor(params: {
    unit: Unit;
    reservationCount: number;
    nightsSold: number;
    revenue: number;
    lastStay: Date | null;
  }) {
    this.unit = params.unit;
    this.reservationCount = params.reservationCount;
    this.nightsSold = params.nightsSold;
    this.revenue = params.revenue;
    this.lastStay = params.lastStay;
  }

  static fromJSON(json: UnitStatsJSON): UnitStats {
    return new UnitStats({
      unit: Unit.fromJSON(json.unit),
      reservationCount: json.reservationCount,
      nightsSold: json.nightsSold,
      revenue: json.revenue,
      lastStay: json.lastStay ? new Date(json.lastStay) : null,
    });
  }

  toJSON(): UnitStatsJSON {
    return {
      unit: this.unit.toJSON(),
      reservationCount: this.reservationCount,
      nightsSold: this.nightsSold,
      revenue: this.revenue,
      lastStay: this.lastStay ? this.lastStay.toISOString() : null,
    };
  }

  /**
   * Build per-unit stats for every unit in the portfolio. Units with zero
   * reservations are still returned (so they show up in the table and the
   * user can see they exist), with all metrics at zero.
   */
  static rollup(units: Unit[], reservations: Reservation[]): UnitStats[] {
    const bucketsByUnitId = new Map<
      string,
      { count: number; nights: number; revenue: number; lastStay: Date | null }
    >();

    for (const reservation of reservations) {
      if (!reservation.countsTowardRevenue) continue;
      const bucket = bucketsByUnitId.get(reservation.unitId) ?? {
        count: 0,
        nights: 0,
        revenue: 0,
        lastStay: null as Date | null,
      };
      bucket.count += 1;
      bucket.nights += reservation.nights;
      bucket.revenue += reservation.totalRevenue;
      if (!bucket.lastStay || reservation.checkIn > bucket.lastStay) {
        bucket.lastStay = reservation.checkIn;
      }
      bucketsByUnitId.set(reservation.unitId, bucket);
    }

    return units.map((unit) => {
      const bucket = bucketsByUnitId.get(unit.id);
      return new UnitStats({
        unit,
        reservationCount: bucket?.count ?? 0,
        nightsSold: bucket?.nights ?? 0,
        revenue: bucket?.revenue ?? 0,
        lastStay: bucket?.lastStay ?? null,
      });
    });
  }

  get formattedRevenue(): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(this.revenue);
  }

  get formattedLastStay(): string {
    if (!this.lastStay) return "—";
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(this.lastStay);
  }
}
