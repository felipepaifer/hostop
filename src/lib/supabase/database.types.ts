/**
 * Hand-written database types matching `supabase/migrations/0001_init.sql`.
 *
 * Shape follows the GenericSchema contract from @supabase/postgrest-js:
 *   - Tables include a `Relationships` field (we leave it empty since we don't
 *     query nested relations, but the field MUST be present for type inference).
 */

export type ReservationStatus =
  | "confirmed"
  | "pending"
  | "cancelled"
  | "completed";

export type ReservationChannel =
  | "airbnb"
  | "booking"
  | "vrbo"
  | "direct"
  | "other";

export type OrganizationRow = {
  id: string;
  name: string;
  created_at: string;
};

export type AppUserRow = {
  id: string;
  org_id: string;
  email: string;
  created_at: string;
};

export type UnitRow = {
  id: string;
  org_id: string;
  nickname: string;
  city: string;
  bedrooms: number;
  base_nightly_rate: number;
  created_at: string;
};

export type ReservationRow = {
  id: string;
  org_id: string;
  unit_id: string;
  external_id: string | null;
  guest_name: string;
  check_in: string;
  check_out: string;
  total_revenue: number;
  status: ReservationStatus;
  channel: ReservationChannel;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: OrganizationRow;
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: Partial<OrganizationRow>;
        Relationships: [];
      };
      app_users: {
        Row: AppUserRow;
        Insert: {
          id: string;
          org_id: string;
          email: string;
          created_at?: string;
        };
        Update: Partial<AppUserRow>;
        Relationships: [];
      };
      units: {
        Row: UnitRow;
        Insert: {
          id?: string;
          org_id: string;
          nickname: string;
          city: string;
          bedrooms?: number;
          base_nightly_rate?: number;
          created_at?: string;
        };
        Update: Partial<UnitRow>;
        Relationships: [];
      };
      reservations: {
        Row: ReservationRow;
        Insert: {
          id?: string;
          org_id: string;
          unit_id: string;
          external_id?: string | null;
          guest_name: string;
          check_in: string;
          check_out: string;
          total_revenue?: number;
          status?: ReservationStatus;
          channel?: ReservationChannel;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<ReservationRow>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_org_id: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
    Enums: {
      reservation_status: ReservationStatus;
      reservation_channel: ReservationChannel;
    };
  };
};
