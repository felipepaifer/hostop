"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { colorPalette } from "@/assets/colorPalette";
import { DataFilter } from "@/composedComponents/DataFilter";
import { KpiGrid } from "@/composedComponents/KpiGrid";
import { ReservationsByChannelCard } from "@/composedComponents/ReservationsByChannelCard";
import { RevenueChart } from "@/composedComponents/RevenueChart";
import { SummarizeRangeButton } from "@/composedComponents/SummarizeRangeButton";
import { useDateRange } from "@/contexts/DateRangeContext";

const longDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export default function DashboardPage() {
  const { dateRange } = useDateRange();

  const rangeLabel = `${longDateFmt.format(dateRange.start)} – ${longDateFmt.format(dateRange.end)}`;

  return (
    <Box>
      {/* ---------------- Page header ---------------- */}
      <Stack
        direction={{ xs: "column", lg: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", lg: "flex-end" }}
        gap={2.5}
      >
        <Box>
          <Typography variant="h1" sx={{ color: colorPalette.text.primary }}>
            Dashboard
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: colorPalette.text.secondary, mt: 0.75 }}
          >
            Performance overview · stays with check-in in{" "}
            <Box
              component="span"
              sx={{ color: colorPalette.text.primary, fontWeight: 600 }}
            >
              {rangeLabel}
            </Box>
          </Typography>
        </Box>

        {/* Page-level filter — primary actions ("Add unit", "Sync reservations")
            now live on their respective entity pages (/units, /reservations). */}
        <DataFilter filters={["dateRange"]} />
      </Stack>

      {/* ---------------- Body ---------------- */}
      <Stack gap={3} mt={4}>
        <KpiGrid />

        <RevenueChart />

        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
          }}
        >
          <ReservationsByChannelCard />
          <SummarizeRangeButton />
        </Box>
      </Stack>
    </Box>
  );
}
