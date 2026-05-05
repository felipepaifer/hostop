"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { colorPalette } from "@/assets/colorPalette";
import { GuestsTable } from "@/composedComponents/GuestsTable";

export default function GuestsPage() {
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
            Guests
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
          >
            Everyone who has stayed with you, rolled up across reservations.
          </Typography>
        </Box>
      </Stack>

      <GuestsTable />
    </Box>
  );
}
