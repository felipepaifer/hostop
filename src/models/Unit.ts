import type { UnitRow } from "@/lib/supabase/database.types";

export interface UnitJSON {
  id: string;
  orgId: string;
  nickname: string;
  city: string;
  bedrooms: number;
  baseNightlyRate: number;
  createdAt: string;
}

export class Unit {
  readonly id: string;
  readonly orgId: string;
  readonly nickname: string;
  readonly city: string;
  readonly bedrooms: number;
  readonly baseNightlyRate: number;
  readonly createdAt: Date;

  constructor(params: {
    id: string;
    orgId: string;
    nickname: string;
    city: string;
    bedrooms: number;
    baseNightlyRate: number;
    createdAt: Date | string;
  }) {
    this.id = params.id;
    this.orgId = params.orgId;
    this.nickname = params.nickname;
    this.city = params.city;
    this.bedrooms = params.bedrooms;
    this.baseNightlyRate = Number(params.baseNightlyRate ?? 0);
    this.createdAt =
      params.createdAt instanceof Date
        ? params.createdAt
        : new Date(params.createdAt);
  }

  static fromRow(row: UnitRow): Unit {
    return new Unit({
      id: row.id,
      orgId: row.org_id,
      nickname: row.nickname,
      city: row.city,
      bedrooms: row.bedrooms,
      baseNightlyRate: Number(row.base_nightly_rate),
      createdAt: row.created_at,
    });
  }

  static fromJSON(json: UnitJSON): Unit {
    return new Unit({
      id: json.id,
      orgId: json.orgId,
      nickname: json.nickname,
      city: json.city,
      bedrooms: json.bedrooms,
      baseNightlyRate: json.baseNightlyRate,
      createdAt: json.createdAt,
    });
  }

  toJSON(): UnitJSON {
    return {
      id: this.id,
      orgId: this.orgId,
      nickname: this.nickname,
      city: this.city,
      bedrooms: this.bedrooms,
      baseNightlyRate: this.baseNightlyRate,
      createdAt: this.createdAt.toISOString(),
    };
  }

  get displayName(): string {
    return this.nickname.trim() || "Unit";
  }

  get displayLocation(): string {
    return this.city.trim();
  }

  get formattedNightlyRate(): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(this.baseNightlyRate);
  }
}
