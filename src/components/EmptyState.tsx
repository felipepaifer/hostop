"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { type ReactNode } from "react";
import { colorPalette } from "@/assets/colorPalette";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Box
      sx={{
        py: 6,
        px: 3,
        textAlign: "center",
        border: `1px dashed ${colorPalette.surface.border}`,
        borderRadius: 3,
        bgcolor: colorPalette.surface.sunken,
      }}
    >
      <Typography variant="h4" sx={{ color: colorPalette.text.primary }}>
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          sx={{ mt: 1, color: colorPalette.text.secondary }}
        >
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}
