import type { AppUserRow } from "@/lib/supabase/database.types";

export interface UserJSON {
  id: string;
  orgId: string;
  email: string;
  createdAt: string;
}

export class User {
  readonly id: string;
  readonly orgId: string;
  readonly email: string;
  readonly createdAt: Date;

  constructor(params: {
    id: string;
    orgId: string;
    email: string;
    createdAt: Date | string;
  }) {
    this.id = params.id;
    this.orgId = params.orgId;
    this.email = params.email;
    this.createdAt =
      params.createdAt instanceof Date
        ? params.createdAt
        : new Date(params.createdAt);
  }

  static fromRow(row: AppUserRow): User {
    return new User({
      id: row.id,
      orgId: row.org_id,
      email: row.email,
      createdAt: row.created_at,
    });
  }

  static fromJSON(json: UserJSON): User {
    return new User({
      id: json.id,
      orgId: json.orgId,
      email: json.email,
      createdAt: json.createdAt,
    });
  }

  toJSON(): UserJSON {
    return {
      id: this.id,
      orgId: this.orgId,
      email: this.email,
      createdAt: this.createdAt.toISOString(),
    };
  }

  get displayName(): string {
    return this.email.split("@")[0] ?? this.email;
  }

  get initials(): string {
    const local = this.email.split("@")[0] ?? "";
    return (local.charAt(0) + (local.charAt(1) ?? "")).toUpperCase();
  }
}
