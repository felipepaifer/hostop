"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef } from "react";
import { colorPalette } from "@/assets/colorPalette";
import {
  ReservationsTable,
  type ReservationsTableHandle,
} from "@/composedComponents/ReservationsTable";
import { SyncReservationsButton } from "@/composedComponents/SyncReservationsButton";
import { useReservations } from "@/contexts/ReservationsContext";

export default function ReservationsPage() {
  const tableRef = useRef<ReservationsTableHandle>(null);
  // Refresh the global context too so derived views (`/units`, `/guests`,
  // dashboard KPIs) pick up newly-synced rows on next mount.
  const { reload: reloadReservationsContext } = useReservations();

  const handleSyncSuccess = async () => {
    await Promise.all([
      tableRef.current?.refetch(),
      reloadReservationsContext(),
    ]);
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h1" sx={{ color: colorPalette.text.primary }}>
            Reservations
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
          >
            All reservations across your portfolio.
          </Typography>
        </Box>
        <SyncReservationsButton onSuccess={handleSyncSuccess} />
      </Stack>
      <ReservationsTable ref={tableRef} />
    </Box>
  );
}
