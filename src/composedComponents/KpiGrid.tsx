"use client";

import Box from "@mui/material/Box";
import AttachMoneyIcon from "@mui/icons-material/AttachMoneyRounded";
import EventAvailableIcon from "@mui/icons-material/EventAvailableRounded";
import HotelIcon from "@mui/icons-material/HotelRounded";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLongRounded";
import { useMemo } from "react";
import { KpiCard } from "@/components/KpiCard";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useReservations } from "@/contexts/ReservationsContext";
import { useUnits } from "@/contexts/UnitsContext";
import { DashboardMetrics } from "@/models/DashboardMetrics";

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const percentFmt = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

const monthDayFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const yearFmt = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
});

/**
 * Headline KPIs for the selected date range. All four metrics share the same
 * `[start, endExclusive)` window applied to **check-in** dates; see
 * `DashboardMetrics` for the contract.
 */
export function KpiGrid() {
  const { dateRange, endExclusive } = useDateRange();
  const { reservations, loading: reservationsLoading } = useReservations();
  const { units, loading: unitsLoading } = useUnits();

  const loading = reservationsLoading || unitsLoading;

  const metrics = useMemo(
    () => DashboardMetrics.for(reservations, units),
    [reservations, units],
  );

  const start = dateRange.start;
  const endEx = endExclusive;

  const totalRevenue = metrics.totalRevenueInRange(start, endEx);
  const totalReservations = metrics.totalReservationsInRange(start, endEx);
  const occupancy = metrics.occupancyInRange(start, endEx);
  const adr = metrics.adrInRange(start, endEx);

  const sameYear = dateRange.start.getFullYear() === dateRange.end.getFullYear();
  const checkInWindow = sameYear
    ? `${monthDayFmt.format(dateRange.start)} – ${monthDayFmt.format(dateRange.end)}, ${yearFmt.format(dateRange.end)}`
    : `${monthDayFmt.format(dateRange.start)} ${yearFmt.format(dateRange.start)} – ${monthDayFmt.format(dateRange.end)} ${yearFmt.format(dateRange.end)}`;

  return (
    <Box
      sx={{
        display: "grid",
        gap: 2.5,
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, 1fr)",
          lg: "repeat(4, 1fr)",
        },
      }}
    >
      <KpiCard
        accent="primary"
        label="Revenue"
        value={currencyFmt.format(totalRevenue)}
        hint={`Check-in window · ${checkInWindow}`}
        icon={<AttachMoneyIcon />}
        loading={loading}
      />
      <KpiCard
        accent="secondary"
        label="Reservations"
        value={totalReservations.toLocaleString()}
        hint="Non-cancelled stays with check-in in range"
        icon={<ReceiptLongIcon />}
        loading={loading}
      />
      <KpiCard
        accent="success"
        label="Occupancy"
        value={percentFmt.format(occupancy)}
        hint={
          units.length
            ? `${units.length} units × days in range`
            : "Add units to measure occupancy"
        }
        icon={<EventAvailableIcon />}
        loading={loading}
      />
      <KpiCard
        accent="warning"
        label="ADR"
        value={currencyFmt.format(adr)}
        hint="Revenue ÷ room-nights sold"
        icon={<HotelIcon />}
        loading={loading}
      />
    </Box>
  );
}
