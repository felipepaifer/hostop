import type { ReservationChannel } from "@/lib/supabase/database.types";
import { Reservation } from "./Reservation";
import { Unit } from "./Unit";

export interface RevenueByMonthPoint {
  /** ISO month label, e.g. "2025-04". */
  monthKey: string;
  /** Display label, e.g. "Apr 2025". */
  label: string;
  revenue: number;
  reservations: number;
}

export interface ChannelBreakdownPoint {
  channel: ReservationChannel;
  /** Pretty label, e.g. "Airbnb". */
  label: string;
  reservations: number;
  revenue: number;
}

/**
 * KPI engine for the dashboard. Pure: takes the data and returns derived values.
 *
 * Contract (stay-based, using **check_in** on each reservation):
 *   - Cancelled stays are excluded from revenue, nights, and counts.
 *   - **Room-nights sold** = sum of `nights` for stays whose check-in falls in the window.
 *   - **Room-nights available** = `units.length × calendar days` in `[start, endExclusive)`
 *     (half-open). Occupancy = room-nights sold ÷ room-nights available.
 *   - **ADR** = total revenue ÷ room-nights sold (classic revenue per room-night).
 *
 * This is independent of the reservations-table **created_at** filter used on the
 * list page (half-open contract there).
 */
export class DashboardMetrics {
  private readonly reservations: Reservation[];
  private readonly units: Unit[];

  constructor(reservations: Reservation[], units: Unit[]) {
    this.reservations = reservations;
    this.units = units;
  }

  static for(reservations: Reservation[], units: Unit[]): DashboardMetrics {
    return new DashboardMetrics(reservations, units);
  }

  /** Reservations whose check_in is in [start, endExclusive) and that count toward revenue. */
  private revenueReservationsInRange(start: Date, endExclusive: Date): Reservation[] {
    return this.reservations.filter(
      (reservation) =>
        reservation.countsTowardRevenue &&
        reservation.checkIn >= start &&
        reservation.checkIn < endExclusive,
    );
  }

  totalRevenueInRange(start: Date, endExclusive: Date): number {
    return this.revenueReservationsInRange(start, endExclusive).reduce(
      (sum, reservation) => sum + reservation.totalRevenue,
      0,
    );
  }

  totalReservationsInRange(start: Date, endExclusive: Date): number {
    return this.revenueReservationsInRange(start, endExclusive).length;
  }

  /** Sum of nights for revenue-counting stays whose check_in is in the range. */
  roomsSoldInRange(start: Date, endExclusive: Date): number {
    return this.revenueReservationsInRange(start, endExclusive).reduce(
      (sum, reservation) => sum + reservation.nights,
      0,
    );
  }

  /** totalUnits × calendar days in `[start, endExclusive)` (half-open). */
  roomNightsAvailableInRange(start: Date, endExclusive: Date): number {
    const days = calendarDaysHalfOpen(start, endExclusive);
    return this.units.length * days;
  }

  /** totalUnits * daysInMonth for the month containing `anyDateInMonth`. */
  roomsAvailableForMonth(anyDateInMonth: Date): number {
    const monthStart = startOfMonth(anyDateInMonth);
    const monthEnd = startOfNextMonth(anyDateInMonth);
    return this.roomNightsAvailableInRange(monthStart, monthEnd);
  }

  /**
   * Occupancy for any calendar window: room-nights sold ÷ room-nights available.
   * For a full calendar month, use `start = startOfMonth` and `endExclusive = startOfNextMonth`.
   */
  occupancyInRange(start: Date, endExclusive: Date): number {
    const available = this.roomNightsAvailableInRange(start, endExclusive);
    if (available === 0) return 0;
    return this.roomsSoldInRange(start, endExclusive) / available;
  }

  occupancyRateForMonth(anyDateInMonth: Date): number {
    const monthStart = startOfMonth(anyDateInMonth);
    const monthEnd = startOfNextMonth(anyDateInMonth);
    return this.occupancyInRange(monthStart, monthEnd);
  }

  /** Average daily rate = revenue / rooms sold (nights). */
  adrInRange(start: Date, endExclusive: Date): number {
    const sold = this.roomsSoldInRange(start, endExclusive);
    if (sold === 0) return 0;
    return this.totalRevenueInRange(start, endExclusive) / sold;
  }

  /**
   * Bucket revenue & reservation counts by check_in month for the last `count` months
   * ending at the month containing `anchor` (inclusive).
   */
  revenueByMonth(count: number, anchor: Date = new Date()): RevenueByMonthPoint[] {
    const points: RevenueByMonthPoint[] = [];
    // Walk from the oldest bucket to the most recent so the returned array
    // is already in chronological order for the chart.
    for (let monthsAgo = count - 1; monthsAgo >= 0; monthsAgo--) {
      const monthDate = addMonths(startOfMonth(anchor), -monthsAgo);
      const start = startOfMonth(monthDate);
      const end = startOfNextMonth(monthDate);
      const monthKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
      const label = start.toLocaleString("en-US", {
        month: "short",
        year: "numeric",
      });
      points.push({
        monthKey,
        label,
        revenue: this.totalRevenueInRange(start, end),
        reservations: this.totalReservationsInRange(start, end),
      });
    }
    return points;
  }

  /**
   * Reservation count + revenue per booking channel for stays with check-in
   * inside `[start, endExclusive)`. Returns one entry per channel that has at
   * least one revenue-counting reservation in the range, sorted by descending
   * reservation count.
   */
  channelBreakdownInRange(
    start: Date,
    endExclusive: Date,
  ): ChannelBreakdownPoint[] {
    const labels: Record<ReservationChannel, string> = {
      airbnb: "Airbnb",
      booking: "Booking.com",
      vrbo: "Vrbo",
      direct: "Direct",
      other: "Other",
    };
    const buckets = new Map<ReservationChannel, ChannelBreakdownPoint>();
    for (const reservation of this.revenueReservationsInRange(start, endExclusive)) {
      const existing = buckets.get(reservation.channel) ?? {
        channel: reservation.channel,
        label: labels[reservation.channel],
        reservations: 0,
        revenue: 0,
      };
      existing.reservations += 1;
      existing.revenue += reservation.totalRevenue;
      buckets.set(reservation.channel, existing);
    }
    return Array.from(buckets.values()).sort(
      (leftBucket, rightBucket) =>
        rightBucket.reservations - leftBucket.reservations,
    );
  }
}

// ---- Date helpers (local-time, intentionally simple) ------------------------

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfNextMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

/** Calendar days in `[start, endExclusive)` in local time (DST-safe counting). */
function calendarDaysHalfOpen(start: Date, endExclusive: Date): number {
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const end = new Date(
    endExclusive.getFullYear(),
    endExclusive.getMonth(),
    endExclusive.getDate(),
  );
  let dayCount = 0;
  while (cursor < end) {
    dayCount += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(1, dayCount);
}
