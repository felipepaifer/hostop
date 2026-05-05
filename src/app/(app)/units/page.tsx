"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/AddRounded";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { colorPalette } from "@/assets/colorPalette";
import { CreateUnitDialog } from "@/composedComponents/CreateUnitDialog";
import {
  UnitsTable,
  type UnitsTableHandle,
} from "@/composedComponents/UnitsTable";

export default function UnitsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  // Imperative handle to the table's first-page refetch. Used after a
  // successful create so the new unit shows up immediately without
  // waiting for the next mount / nav.
  const tableRef = useRef<UnitsTableHandle>(null);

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
            Units
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
          >
            Manage the rentals in your portfolio.
          </Typography>
        </Box>
        <Button
          startIcon={<AddIcon />}
          onClick={() => setDialogOpen(true)}
          sx={{ height: 40, px: 2 }}
        >
          Add unit
        </Button>
      </Stack>

      <UnitsTable ref={tableRef} onAddUnit={() => setDialogOpen(true)} />

      <CreateUnitDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => tableRef.current?.refetch()}
      />
    </Box>
  );
}
