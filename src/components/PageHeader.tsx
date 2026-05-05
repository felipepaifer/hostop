"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { type ReactNode } from "react";
import { colorPalette } from "@/assets/colorPalette";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      alignItems={{ xs: "flex-start", md: "center" }}
      justifyContent="space-between"
      gap={2}
      mb={3}
    >
      <Box>
        <Typography variant="h1" sx={{ color: colorPalette.text.primary }}>
          {title}
        </Typography>
        {description && (
          <Typography
            variant="body1"
            sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
          >
            {description}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack direction="row" gap={1.5} flexWrap="wrap">
          {actions}
        </Stack>
      )}
    </Stack>
  );
}
