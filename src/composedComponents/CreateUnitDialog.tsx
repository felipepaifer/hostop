"use client";

import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { useUnits } from "@/contexts/UnitsContext";
import { UnitHandler } from "@/handlers/UnitHandler";
import type { Unit } from "@/models/Unit";

interface CreateUnitDialogProps {
  open: boolean;
  onClose: () => void;
  /**
   * Fired after a unit is successfully created. The dialog already updates
   * the global `UnitsContext` cache itself (so the filter dropdown stays in
   * sync), but consumers driven by their own server endpoint (e.g. the
   * paginated `UnitsTable`) need a hook to imperatively refetch.
   */
  onCreated?: (unit: Unit) => void | Promise<void>;
}

export function CreateUnitDialog({ open, onClose, onCreated }: CreateUnitDialogProps) {
  const { addUnit } = useUnits();
  const [nickname, setNickname] = useState("");
  const [city, setCity] = useState("");
  const [bedrooms, setBedrooms] = useState("1");
  const [baseNightlyRate, setBaseNightlyRate] = useState("150");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setNickname("");
    setCity("");
    setBedrooms("1");
    setBaseNightlyRate("150");
    setError(null);
  };

  const handleClose = () => {
    if (loading) return;
    reset();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // The handler returns the canonical Unit (built from the inserted row),
      // so we splice it straight into the context — no second round trip to
      // re-list every unit just to see the one we already have in hand.
      const created = await UnitHandler.create({
        nickname,
        city,
        bedrooms: Number.parseInt(bedrooms, 10) || 1,
        baseNightlyRate: Number.parseFloat(baseNightlyRate) || 0,
      });
      addUnit(created);
      // Awaited so the dialog's spinner stays visible until the parent's
      // refetch (e.g. the UnitsTable on /units) finishes.
      await onCreated?.(created);
      reset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create unit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Add a unit"
      actions={
        <>
          <Button variant="text" color="inherit" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading} type="submit">
            Create unit
          </Button>
        </>
      }
    >
      <Stack component="form" gap={2} onSubmit={handleSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Nickname"
          placeholder="Sunset Loft"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          required
        />
        <TextField
          label="City"
          placeholder="Lisbon"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
        />
        <Stack direction="row" gap={2}>
          <TextField
            label="Bedrooms"
            type="number"
            inputProps={{ min: 0, step: 1 }}
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            required
          />
          <TextField
            label="Base nightly rate (USD)"
            type="number"
            inputProps={{ min: 0, step: 1 }}
            value={baseNightlyRate}
            onChange={(e) => setBaseNightlyRate(e.target.value)}
            required
          />
        </Stack>
      </Stack>
    </Dialog>
  );
}
