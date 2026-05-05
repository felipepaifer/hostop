"use client";

import Box from "@mui/material/Box";
import { Fragment, useMemo } from "react";
import { Select } from "@/components/Select";
import { useUnits } from "@/contexts/UnitsContext";
import type { ReservationStatus } from "@/lib/supabase/database.types";
import { DateRangePicker } from "./DateRangePicker";

/**
 * Static catalogue of reservation statuses. Lives here (rather than each call
 * site rebuilding it) so the option list stays in one place as we add new
 * statuses to the backend enum.
 */
const STATUS_OPTIONS: ReadonlyArray<{
  value: ReservationStatus;
  label: string;
}> = [
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
];

/** Identifiers for the filters this component knows how to render. */
export type FilterKey = "unit" | "status" | "dateRange";

interface UnitFilterConfig {
  value: string;
  onChange: (value: string) => void;
}

interface StatusFilterConfig {
  value: ReservationStatus | "";
  onChange: (value: ReservationStatus | "") => void;
}

export interface DataFilterProps {
  /**
   * Which filters to render and in which order, e.g.
   * `["unit", "status", "dateRange"]`. The array drives both visibility and
   * left-to-right layout so callers control the bar's shape with a single
   * declarative prop.
   */
  filters: readonly FilterKey[];
  /** Required when `filters` includes `"unit"`. Controlled by the caller. */
  unit?: UnitFilterConfig;
  /** Required when `filters` includes `"status"`. Controlled by the caller. */
  status?: StatusFilterConfig;
}

/**
 * Generic, configurable filter bar.
 *
 * Composes the project's primitives (`Select`, `DateRangePicker`) into a
 * single responsive grid that adapts to whichever filters the caller asks
 * for. The date filter pulls from `DateRangeContext` so its selection
 * persists across pages — no extra plumbing needed at this layer.
 *
 *  - Dashboard:    `<DataFilter filters={["dateRange"]} />`
 *  - Reservations: `<DataFilter filters={["unit", "status", "dateRange"]}
 *                     unit={...} status={...} />`
 *
 * When a single date filter is requested we skip the grid wrapper entirely so
 * the picker can sit inline with neighbouring page-header buttons without
 * forcing them onto their own row.
 */
export function DataFilter({ filters, unit, status }: DataFilterProps) {
  const { units } = useUnits();

  const unitOptions = useMemo(
    () => units.map((unit) => ({ value: unit.id, label: unit.displayName })),
    [units],
  );

  // Inline mode: a lone date picker should not introduce grid layout; it just
  // renders as-is so it can flex inside whatever Stack/Box the parent uses.
  if (filters.length === 1 && filters[0] === "dateRange") {
    return <DateRangePicker />;
  }

  const renderFilter = (key: FilterKey) => {
    switch (key) {
      case "unit":
        if (!unit) return null;
        return (
          <Select
            size="small"
            label="Unit"
            value={unit.value}
            onChange={unit.onChange}
            options={unitOptions}
            placeholder="All units"
          />
        );
      case "status":
        if (!status) return null;
        return (
          <Select
            size="small"
            label="Status"
            value={status.value}
            onChange={(value) =>
              status.onChange(value as ReservationStatus | "")
            }
            options={STATUS_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            placeholder="All statuses"
          />
        );
      case "dateRange":
        return <DateRangePicker />;
    }
  };

  // Selects flex 1fr so they share leftover space; the date picker collapses
  // to its natural width wherever it appears in the order.
  const columnFor = (key: FilterKey) =>
    key === "dateRange" ? "auto" : "minmax(0, 1fr)";

  const mdColumns = filters.map(columnFor).join(" ");

  return (
    <Box
      sx={{
        display: "grid",
        gap: 1.5,
        gridTemplateColumns: { xs: "1fr", md: mdColumns },
        alignItems: "end",
      }}
    >
      {filters.map((key) => (
        <Fragment key={key}>{renderFilter(key)}</Fragment>
      ))}
    </Box>
  );
}
