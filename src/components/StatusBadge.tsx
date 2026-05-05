"use client";

import Box from "@mui/material/Box";
import { colorPalette } from "@/assets/colorPalette";
import type { ReservationStatus } from "@/lib/supabase/database.types";

const STATUS_TOKEN_BY_STATUS: Record<
  ReservationStatus,
  keyof typeof colorPalette.status
> = {
  confirmed: "confirmed",
  pending: "pending",
  cancelled: "cancelled",
  completed: "completed",
};

interface StatusBadgeProps {
  status: ReservationStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const token = STATUS_TOKEN_BY_STATUS[status];
  const tokens = colorPalette.status[token];
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        px: 1.25,
        py: 0.4,
        borderRadius: 999,
        bgcolor: tokens.bg,
        color: tokens.fg,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: "0.02em",
      }}
    >
      {label}
    </Box>
  );
}
