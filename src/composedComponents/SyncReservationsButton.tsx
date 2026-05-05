"use client";

import Snackbar from "@mui/material/Snackbar";
import Alert, { type AlertColor } from "@mui/material/Alert";
import SyncIcon from "@mui/icons-material/SyncRounded";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ReservationHandler } from "@/handlers/ReservationHandler";
import type { SxProps, Theme } from "@mui/material/styles";

interface SyncReservationsButtonProps {
  /** Optional MUI sx overrides (e.g. to match heights with neighbouring controls). */
  sx?: SxProps<Theme>;
  /**
   * Fired after a successful sync, before the success toast appears. The
   * caller decides what to refetch — for the dashboard that's
   * `useReservations().reload()`, for the reservations page it's the
   * table's imperative `refetch()`. Awaited so the spinner stays visible
   * until the dependent UI has finished refreshing.
   */
  onSuccess?: () => void | Promise<void>;
}

export function SyncReservationsButton({
  sx,
  onSuccess,
}: SyncReservationsButtonProps = {}) {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    severity: AlertColor;
    message: string;
  } | null>(null);

  const handleSync = async () => {
    setLoading(true);
    setToast(null);
    try {
      const result = await ReservationHandler.sync();
      await onSuccess?.();
      setToast({
        severity: "success",
        message: `Synced ${result.syncedCount} reservations (${result.insertedCount} new, ${result.updatedCount} updated).`,
      });
    } catch (err) {
      setToast({
        severity: "error",
        message: err instanceof Error ? err.message : "Sync failed",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        onClick={handleSync}
        loading={loading}
        startIcon={<SyncIcon />}
        variant="contained"
        sx={sx}
      >
        Sync reservations
      </Button>
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        {toast ? (
          <Alert
            severity={toast.severity}
            variant="filled"
            onClose={() => setToast(null)}
          >
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
