"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DonutLargeIcon from "@mui/icons-material/DonutLargeRounded";
import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card } from "@/components/Card";
import { colorPalette } from "@/assets/colorPalette";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useReservations } from "@/contexts/ReservationsContext";
import { useUnits } from "@/contexts/UnitsContext";
import { DashboardMetrics } from "@/models/DashboardMetrics";

const SLICE_COLORS = [
  colorPalette.chart.series1,
  colorPalette.chart.series2,
  colorPalette.chart.series3,
  colorPalette.chart.series4,
  colorPalette.chart.series5,
];

const integerFmt = new Intl.NumberFormat("en-US");
const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/**
 * Donut chart showing the share of reservations per booking channel for the
 * current date-range window. Uses the same `[start, endExclusive)` window as
 * the KPIs, so values stay consistent across the dashboard.
 */
export function ReservationsByChannelCard() {
  const { dateRange, endExclusive } = useDateRange();
  const { reservations, loading: reservationsLoading } = useReservations();
  const { units, loading: unitsLoading } = useUnits();
  const loading = reservationsLoading || unitsLoading;

  const data = useMemo(() => {
    const metrics = DashboardMetrics.for(reservations, units);
    return metrics.channelBreakdownInRange(dateRange.start, endExclusive);
  }, [reservations, units, dateRange.start, endExclusive]);

  const total = data.reduce((sum, d) => sum + d.reservations, 0);

  // Hide the centered "Total / N" overlay while the user is hovering the
  // donut so it never visually competes with the tooltip. The tooltip is
  // already z-indexed above, but suppressing the overlay also makes the
  // interaction feel intentional rather than like a stacking quirk.
  const [hoveringSlice, setHoveringSlice] = useState(false);

  return (
    <Card
      title="Reservations by channel"
      subtitle="Breakdown of reservations by booking channel"
      contentSx={{ pt: 0 }}
    >
      {loading ? (
        <Skeleton variant="rounded" height={220} />
      ) : total === 0 ? (
        <EmptyState />
      ) : (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          gap={3}
          alignItems={{ xs: "stretch", sm: "center" }}
        >
          <Box sx={{ width: { xs: "100%", sm: 180 }, height: 180, position: "relative" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="reservations"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={84}
                  stroke="none"
                  paddingAngle={2}
                  onMouseEnter={() => setHoveringSlice(true)}
                  onMouseLeave={() => setHoveringSlice(false)}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry.channel}
                      fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  // Recharts renders the tooltip inside the chart's wrapper,
                  // which by default sits in the same stacking context as
                  // the absolutely-positioned center "Total" overlay below.
                  // Bumping the z-index here (and disabling the focus
                  // outline Recharts adds) keeps the tooltip on top.
                  wrapperStyle={{ zIndex: 10, outline: "none" }}
                  cursor={false}
                  contentStyle={{
                    borderRadius: 12,
                    border: `1px solid ${colorPalette.surface.border}`,
                    background: colorPalette.surface.card,
                    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                    padding: "8px 12px",
                  }}
                  itemStyle={{
                    color: colorPalette.text.primary,
                    fontSize: 13,
                    fontWeight: 500,
                    padding: 0,
                  }}
                  labelStyle={{ display: "none" }}
                  separator=""
                  formatter={(value: number, _name, item) => [
                    `${item.payload.label}: ${integerFmt.format(value)} (${currencyFmt.format(item.payload.revenue)})`,
                    "",
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
                opacity: hoveringSlice ? 0 : 1,
                transition: "opacity 120ms ease-out",
              }}
            >
              <Typography
                variant="overline"
                sx={{
                  color: colorPalette.text.secondary,
                  letterSpacing: "0.08em",
                  fontWeight: 600,
                  lineHeight: 1,
                }}
              >
                Total
              </Typography>
              <Typography variant="h3" sx={{ color: colorPalette.text.primary }}>
                {integerFmt.format(total)}
              </Typography>
            </Box>
          </Box>

          <Stack gap={1.25} sx={{ flex: 1, minWidth: 0 }}>
            {data.map((entry, idx) => {
              const pct = total > 0 ? entry.reservations / total : 0;
              return (
                <Stack
                  key={entry.channel}
                  direction="row"
                  alignItems="center"
                  gap={1.25}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: SLICE_COLORS[idx % SLICE_COLORS.length],
                      flexShrink: 0,
                    }}
                  />
                  <Typography
                    variant="body2"
                    sx={{ flex: 1, color: colorPalette.text.primary, fontWeight: 500 }}
                  >
                    {entry.label}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: colorPalette.text.secondary, fontVariantNumeric: "tabular-nums" }}
                  >
                    {integerFmt.format(entry.reservations)} ·{" "}
                    {(pct * 100).toFixed(0)}%
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      )}
    </Card>
  );
}

function EmptyState() {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      gap={1.5}
      sx={{
        py: 4,
        color: colorPalette.text.secondary,
        textAlign: "center",
      }}
    >
      <DonutLargeIcon sx={{ fontSize: 36, color: colorPalette.text.muted }} />
      <Typography variant="body2">
        No reservations in the selected range. Sync to populate this card.
      </Typography>
    </Stack>
  );
}
