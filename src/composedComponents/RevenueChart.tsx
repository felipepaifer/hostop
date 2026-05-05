"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ShowChartIcon from "@mui/icons-material/ShowChartRounded";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/Card";
import { colorPalette } from "@/assets/colorPalette";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useReservations } from "@/contexts/ReservationsContext";
import { useUnits } from "@/contexts/UnitsContext";
import { DashboardMetrics } from "@/models/DashboardMetrics";

const MONTHS_TO_SHOW = 6;

const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const anchorFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

/**
 * Monthly revenue buckets by **check-in month**, aligned with the dashboard date picker:
 * shows the last six calendar months ending at the month that contains the selected “To” date.
 */
export function RevenueChart() {
  const { dateRange } = useDateRange();
  const { reservations, loading: reservationsLoading } = useReservations();
  const { units, loading: unitsLoading } = useUnits();
  const loading = reservationsLoading || unitsLoading;

  const anchor = dateRange.end;

  const data = useMemo(() => {
    const metrics = DashboardMetrics.for(reservations, units);
    return metrics.revenueByMonth(MONTHS_TO_SHOW, anchor);
  }, [reservations, units, anchor]);

  const subtitle = `Six months ending ${anchorFmt.format(anchor)} · revenue by check-in month`;

  const isEmpty = !loading && data.every((point) => point.revenue === 0);

  return (
    <Card
      title="Revenue by month"
      subtitle={subtitle}
      contentSx={{ height: 340, pt: 1, position: "relative" }}
    >
      {loading ? (
        <Skeleton variant="rounded" height="100%" />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid
              vertical={false}
              stroke={colorPalette.chart.grid}
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="label"
              stroke={colorPalette.chart.axis}
              tick={{ fontSize: 12, fill: colorPalette.text.secondary }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke={colorPalette.chart.axis}
              tick={{ fontSize: 12, fill: colorPalette.text.secondary }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => compactCurrency.format(Number(value))}
            />
            <Tooltip
              cursor={{ fill: colorPalette.surface.sunken }}
              contentStyle={{
                borderRadius: 12,
                border: `1px solid ${colorPalette.surface.border}`,
                background: colorPalette.surface.card,
                boxShadow: "0 4px 18px rgba(15, 23, 42, 0.08)",
              }}
              formatter={(value: number, name) => [
                fullCurrency.format(Number(value)),
                name === "revenue" ? "Revenue" : name,
              ]}
            />
            <Bar
              dataKey="revenue"
              fill={colorPalette.chart.series1}
              radius={[8, 8, 0, 0]}
              maxBarSize={56}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
      {isEmpty && (
        <Stack
          alignItems="center"
          justifyContent="center"
          gap={1}
          sx={{
            position: "absolute",
            inset: 0,
            pt: 4,
            pointerEvents: "none",
            color: colorPalette.text.secondary,
          }}
        >
          <ShowChartIcon sx={{ fontSize: 32, color: colorPalette.text.muted }} />
          <Typography variant="body2" sx={{ textAlign: "center", maxWidth: 260 }}>
            No revenue yet. Sync reservations to populate this chart.
          </Typography>
        </Stack>
      )}
    </Card>
  );
}
