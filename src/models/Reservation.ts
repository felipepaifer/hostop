import type {
  ReservationChannel,
  ReservationRow,
  ReservationStatus,
} from "@/lib/supabase/database.types";

export interface ReservationJSON {
  id: string;
  orgId: string;
  unitId: string;
  externalId: string | null;
  guestName: string;
  checkIn: string;
  checkOut: string;
  totalRevenue: number;
  status: ReservationStatus;
  channel: ReservationChannel;
  createdAt: string;
  updatedAt: string;
}

const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  confirmed: "Confirmed",
  pending: "Pending",
  cancelled: "Cancelled",
  completed: "Completed",
};

const RESERVATION_CHANNEL_LABELS: Record<ReservationChannel, string> = {
  airbnb: "Airbnb",
  booking: "Booking.com",
  vrbo: "Vrbo",
  direct: "Direct",
  other: "Other",
};

export class Reservation {
  readonly id: string;
  readonly orgId: string;
  readonly unitId: string;
  readonly externalId: string | null;
  readonly guestName: string;
  readonly checkIn: Date;
  readonly checkOut: Date;
  readonly totalRevenue: number;
  readonly status: ReservationStatus;
  readonly channel: ReservationChannel;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(params: {
    id: string;
    orgId: string;
    unitId: string;
    externalId: string | null;
    guestName: string;
    checkIn: Date | string;
    checkOut: Date | string;
    totalRevenue: number;
    status: ReservationStatus;
    channel: ReservationChannel;
    createdAt: Date | string;
    updatedAt: Date | string;
  }) {
    this.id = params.id;
    this.orgId = params.orgId;
    this.unitId = params.unitId;
    this.externalId = params.externalId;
    this.guestName = params.guestName;
    this.checkIn = params.checkIn instanceof Date ? params.checkIn : new Date(params.checkIn);
    this.checkOut =
      params.checkOut instanceof Date ? params.checkOut : new Date(params.checkOut);
    this.totalRevenue = Number(params.totalRevenue ?? 0);
    this.status = params.status;
    this.channel = params.channel;
    this.createdAt =
      params.createdAt instanceof Date ? params.createdAt : new Date(params.createdAt);
    this.updatedAt =
      params.updatedAt instanceof Date ? params.updatedAt : new Date(params.updatedAt);
  }

  static fromRow(row: ReservationRow): Reservation {
    return new Reservation({
      id: row.id,
      orgId: row.org_id,
      unitId: row.unit_id,
      externalId: row.external_id,
      guestName: row.guest_name,
      checkIn: row.check_in,
      checkOut: row.check_out,
      totalRevenue: Number(row.total_revenue),
      status: row.status,
      channel: row.channel,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  static fromJSON(json: ReservationJSON): Reservation {
    return new Reservation({
      id: json.id,
      orgId: json.orgId,
      unitId: json.unitId,
      externalId: json.externalId,
      guestName: json.guestName,
      checkIn: json.checkIn,
      checkOut: json.checkOut,
      totalRevenue: json.totalRevenue,
      status: json.status,
      channel: json.channel,
      createdAt: json.createdAt,
      updatedAt: json.updatedAt,
    });
  }

  toJSON(): ReservationJSON {
    return {
      id: this.id,
      orgId: this.orgId,
      unitId: this.unitId,
      externalId: this.externalId,
      guestName: this.guestName,
      checkIn: this.checkIn.toISOString(),
      checkOut: this.checkOut.toISOString(),
      totalRevenue: this.totalRevenue,
      status: this.status,
      channel: this.channel,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  /** Number of paid nights (check_out - check_in, minimum 1). */
  get nights(): number {
    const ms = this.checkOut.getTime() - this.checkIn.getTime();
    return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)));
  }

  /** Average nightly rate for this stay. */
  get averageNightlyRate(): number {
    return this.totalRevenue / this.nights;
  }

  get statusLabel(): string {
    return RESERVATION_STATUS_LABELS[this.status];
  }

  get channelLabel(): string {
    return RESERVATION_CHANNEL_LABELS[this.channel];
  }

  get isCancelled(): boolean {
    return this.status === "cancelled";
  }

  /** Cancelled stays don't generate revenue or rooms-sold. */
  get countsTowardRevenue(): boolean {
    return !this.isCancelled;
  }

  get formattedRevenue(): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(this.totalRevenue);
  }

  get formattedDateRange(): string {
    const fmt = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${fmt.format(this.checkIn)} → ${fmt.format(this.checkOut)}`;
  }

  /**
   * True if this reservation was created within [start, endExclusive).
   * Implements the half-open contract from the spec for created_at.
   */
  wasCreatedWithin(start: Date, endExclusive: Date): boolean {
    return this.createdAt >= start && this.createdAt < endExclusive;
  }
}
