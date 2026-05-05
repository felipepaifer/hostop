import { Reservation } from "./Reservation";

/**
 * Wire shape for `GuestSummary`. Same reasoning as `UnitStatsJSON`: makes
 * the API <-> handler contract explicit and keeps Dates marshalled as ISO
 * strings.
 */
export interface GuestSummaryJSON {
  name: string;
  totalStays: number;
  totalRevenue: number;
  nightsBooked: number;
  firstStay: string;
  lastStay: string;
  channels: ReadonlyArray<string>;
}

/**
 * Derived view that aggregates reservations by `guest_name`.
 *
 * The schema doesn't model guests as first-class entities, so this is the
 * pragmatic stand-in: collapse all reservations sharing a (case-insensitive,
 * trimmed) guest name into a single row with rolled-up counts. Cancelled
 * stays are kept in `totalStays` but excluded from `totalRevenue` and
 * `nightsBooked`, mirroring the dashboard / unit-stats contract.
 */
export class GuestSummary {
  readonly name: string;
  readonly totalStays: number;
  readonly totalRevenue: number;
  readonly nightsBooked: number;
  readonly firstStay: Date;
  readonly lastStay: Date;
  readonly channels: ReadonlyArray<string>;

  constructor(params: {
    name: string;
    totalStays: number;
    totalRevenue: number;
    nightsBooked: number;
    firstStay: Date;
    lastStay: Date;
    channels: ReadonlyArray<string>;
  }) {
    this.name = params.name;
    this.totalStays = params.totalStays;
    this.totalRevenue = params.totalRevenue;
    this.nightsBooked = params.nightsBooked;
    this.firstStay = params.firstStay;
    this.lastStay = params.lastStay;
    this.channels = params.channels;
  }

  static fromJSON(json: GuestSummaryJSON): GuestSummary {
    return new GuestSummary({
      name: json.name,
      totalStays: json.totalStays,
      totalRevenue: json.totalRevenue,
      nightsBooked: json.nightsBooked,
      firstStay: new Date(json.firstStay),
      lastStay: new Date(json.lastStay),
      channels: json.channels,
    });
  }

  toJSON(): GuestSummaryJSON {
    return {
      name: this.name,
      totalStays: this.totalStays,
      totalRevenue: this.totalRevenue,
      nightsBooked: this.nightsBooked,
      firstStay: this.firstStay.toISOString(),
      lastStay: this.lastStay.toISOString(),
      channels: this.channels,
    };
  }

  /** Group reservations by trimmed lowercase name; empty names are skipped. */
  static rollup(reservations: Reservation[]): GuestSummary[] {
    interface Bucket {
      // Display name uses the casing from the most recent reservation we saw.
      displayName: string;
      stays: number;
      revenue: number;
      nights: number;
      first: Date;
      last: Date;
      channels: Set<string>;
    }

    const bucketsByKey = new Map<string, Bucket>();

    for (const reservation of reservations) {
      const displayName = reservation.guestName.trim();
      if (!displayName) continue;
      const lookupKey = displayName.toLowerCase();
      const existing = bucketsByKey.get(lookupKey);

      if (!existing) {
        bucketsByKey.set(lookupKey, {
          displayName,
          stays: 1,
          revenue: reservation.countsTowardRevenue ? reservation.totalRevenue : 0,
          nights: reservation.countsTowardRevenue ? reservation.nights : 0,
          first: reservation.checkIn,
          last: reservation.checkIn,
          channels: new Set<string>([reservation.channelLabel]),
        });
        continue;
      }

      existing.stays += 1;
      if (reservation.countsTowardRevenue) {
        existing.revenue += reservation.totalRevenue;
        existing.nights += reservation.nights;
      }
      if (reservation.checkIn < existing.first) existing.first = reservation.checkIn;
      if (reservation.checkIn > existing.last) {
        existing.last = reservation.checkIn;
        // Use the casing from the most recent stay so the display name reflects
        // what we saw last.
        existing.displayName = displayName;
      }
      existing.channels.add(reservation.channelLabel);
    }

    return Array.from(bucketsByKey.values())
      .map(
        (bucket) =>
          new GuestSummary({
            name: bucket.displayName,
            totalStays: bucket.stays,
            totalRevenue: bucket.revenue,
            nightsBooked: bucket.nights,
            firstStay: bucket.first,
            lastStay: bucket.last,
            channels: Array.from(bucket.channels),
          }),
      )
      .sort((leftGuest, rightGuest) => {
        // Highest revenue first, then most stays, then most recent.
        if (rightGuest.totalRevenue !== leftGuest.totalRevenue) {
          return rightGuest.totalRevenue - leftGuest.totalRevenue;
        }
        if (rightGuest.totalStays !== leftGuest.totalStays) {
          return rightGuest.totalStays - leftGuest.totalStays;
        }
        return rightGuest.lastStay.getTime() - leftGuest.lastStay.getTime();
      });
  }

  /** First letter of each whitespace-separated word, capped at 2 chars. */
  get initials(): string {
    const nameParts = this.name.split(/\s+/).filter(Boolean);
    const letters = nameParts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase());
    return letters.join("") || "?";
  }

  get formattedRevenue(): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(this.totalRevenue);
  }

  get formattedLastStay(): string {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(this.lastStay);
  }

  get channelsLabel(): string {
    return this.channels.join(", ") || "—";
  }
}
