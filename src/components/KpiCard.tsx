"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { type ReactNode } from "react";
import { colorPalette } from "@/assets/colorPalette";
import { Card } from "./Card";

export type KpiAccent = "primary" | "secondary" | "success" | "warning";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
  /** Color used for the icon chip background. Defaults to "primary". */
  accent?: KpiAccent;
}

const ACCENTS: Record<KpiAccent, { bg: string; fg: string }> = {
  primary: { bg: colorPalette.primary[50], fg: colorPalette.primary[700] },
  secondary: { bg: colorPalette.secondary[50], fg: colorPalette.secondary[700] },
  success: { bg: colorPalette.success[50], fg: colorPalette.success[700] },
  warning: { bg: colorPalette.warning[50], fg: colorPalette.warning[700] },
};

/**
 * Compact dashboard KPI tile: small label, large value, optional hint, with a
 * circular accent-colored icon chip in the top-left corner.
 */
export function KpiCard({
  label,
  value,
  hint,
  icon,
  loading,
  accent = "primary",
}: KpiCardProps) {
  const colors = ACCENTS[accent];

  return (
    <Card
      sx={{ height: "100%" }}
      contentSx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}
    >
      <Stack direction="row" alignItems="flex-start" gap={2}>
        {icon && (
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: colors.bg,
              color: colors.fg,
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        )}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="overline"
            sx={{
              color: colorPalette.text.secondary,
              letterSpacing: "0.08em",
              fontWeight: 600,
              display: "block",
              lineHeight: 1.2,
            }}
          >
            {label}
          </Typography>
          {loading ? (
            <Skeleton width={120} height={36} sx={{ mt: 0.5 }} />
          ) : (
            <Typography
              variant="h2"
              sx={{
                fontSize: "1.85rem",
                lineHeight: 1.15,
                color: colorPalette.text.primary,
                mt: 0.5,
              }}
            >
              {value}
            </Typography>
          )}
        </Box>
      </Stack>
      {hint && (
        <Typography
          variant="body2"
          sx={{
            color: colorPalette.text.secondary,
            mt: 2,
            fontSize: 13,
          }}
        >
          {hint}
        </Typography>
      )}
    </Card>
  );
}
