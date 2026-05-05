import type { OrganizationRow } from "@/lib/supabase/database.types";

/**
 * Plain DTO that an Organization can be serialized to (e.g. when crossing
 * the server -> client boundary). Always go back through `Organization.fromJSON`
 * on the client so we keep OOP access in components.
 */
export interface OrganizationJSON {
  id: string;
  name: string;
  createdAt: string;
}

export class Organization {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Date;

  constructor(params: { id: string; name: string; createdAt: Date | string }) {
    this.id = params.id;
    this.name = params.name;
    this.createdAt =
      params.createdAt instanceof Date
        ? params.createdAt
        : new Date(params.createdAt);
  }

  static fromRow(row: OrganizationRow): Organization {
    return new Organization({
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
    });
  }

  static fromJSON(json: OrganizationJSON): Organization {
    return new Organization({
      id: json.id,
      name: json.name,
      createdAt: json.createdAt,
    });
  }

  toJSON(): OrganizationJSON {
    return {
      id: this.id,
      name: this.name,
      createdAt: this.createdAt.toISOString(),
    };
  }

  get displayName(): string {
    return this.name.trim() || "Untitled organization";
  }

  get initials(): string {
    return this.displayName
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("");
  }
}
