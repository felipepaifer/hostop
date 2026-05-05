"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CalendarTodayIcon from "@mui/icons-material/CalendarTodayRounded";
import ArrowForwardIcon from "@mui/icons-material/ArrowForwardRounded";
import { useEffect, useId, useRef, useState } from "react";
import { colorPalette } from "@/assets/colorPalette";
import { useDateRange, type DateRangeValue } from "@/contexts/DateRangeContext";

/**
 * Visual height of the input row, in px. Matches the rendered height of an
 * MUI `size="small"` outlined input so the picker lines up cleanly with the
 * neighbouring `Select` filters in `DataFilter`.
 */
const INPUT_HEIGHT = 40;

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromIsoDate(value: string): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

interface DateFieldProps {
  /** Accessible label for the underlying input (not visually rendered). */
  ariaLabel: string;
  value: string;
  onChange: (next: string) => void;
  /** ISO yyyy-mm-dd lower bound (inclusive) — used to grey-out earlier days. */
  min?: string;
  /** ISO yyyy-mm-dd upper bound (inclusive) — used to grey-out later days. */
  max?: string;
}

/**
 * One half of the date range. The entire cell is one big click target that
 * pops the native calendar via `HTMLInputElement.showPicker()`.
 *
 * Why we don't rely on the browser's default behavior: clicking on the
 * *value text* of an `<input type="date">` does NOT open the picker in any
 * mainstream browser — only the small calendar indicator does, and we hide
 * that indicator on purpose so the cell reads as plain text. We therefore
 * intercept clicks (and Enter / Space) at the cell level and call
 * `showPicker()` ourselves.
 *
 * Implementation notes:
 *   - We use `onMouseDown` instead of `onClick`. The browser ALSO focuses
 *     the input on mousedown, and Safari refuses to honor `showPicker()`
 *     unless it's invoked while the element is already focused; doing it
 *     in onMouseDown sidesteps the race entirely.
 *   - We don't stopPropagation on the input itself — that's what was
 *     swallowing clicks on the displayed date text and leaving the picker
 *     closed.
 */
function DateField({ ariaLabel, value, onChange, min, max }: DateFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPicker = () => {
    const inputElement = inputRef.current;
    if (!inputElement) return;
    // Focus before showPicker — Safari requires it; Chrome/Firefox don't
    // care, so it's a safe no-op there.
    inputElement.focus();
    if (typeof inputElement.showPicker === "function") {
      try {
        inputElement.showPicker();
      } catch {
        /* showPicker() can throw if the element isn't visible / focused.
           Falling through silently is fine: keyboard users can still
           navigate the input and the rare browser without showPicker
           support will still let them edit the value via keyboard. */
      }
    }
  };

  return (
    <Box
      onMouseDown={(mouseEvent) => {
        // Suppress the default focus-on-mousedown chain so we control the
        // exact moment focus + showPicker happen. Without this, Chrome can
        // race and open then immediately close the picker on the same tick.
        mouseEvent.preventDefault();
        openPicker();
      }}
      sx={{
        display: "flex",
        alignItems: "center",
        px: 1.25,
        flex: "1 1 0",
        minWidth: 0,
        height: "100%",
        cursor: "pointer",
        "&:hover": { bgcolor: colorPalette.surface.canvas },
        "&:focus-within": { bgcolor: colorPalette.surface.canvas },
        transition: "background-color 120ms ease",
      }}
    >
      <Box
        component="input"
        ref={inputRef}
        type="date"
        value={value}
        min={min}
        max={max}
        aria-label={ariaLabel}
        onChange={(changeEvent) => onChange(changeEvent.target.value)}
        onKeyDown={(keyboardEvent) => {
          // Enter / Space on the focused input opens the picker. Default
          // browser behavior is to submit the parent form on Enter, which
          // would be very surprising here.
          if (keyboardEvent.key === "Enter" || keyboardEvent.key === " ") {
            keyboardEvent.preventDefault();
            openPicker();
          }
        }}
        sx={{
          appearance: "none",
          border: 0,
          outline: "none",
          background: "transparent",
          font: "inherit",
          fontSize: 14,
          fontWeight: 500,
          color: colorPalette.text.primary,
          padding: 0,
          width: "100%",
          minWidth: 0,
          cursor: "pointer",
          colorScheme: "light",
          // Hide the browser's calendar indicator — the entire cell already
          // opens the picker, so the small icon would be redundant noise.
          "&::-webkit-calendar-picker-indicator": {
            display: "none",
            WebkitAppearance: "none",
          },
          "&::-webkit-inner-spin-button, &::-webkit-clear-button": {
            display: "none",
          },
        }}
      />
    </Box>
  );
}

/**
 * Inclusive [start, end] date range, rendered with the same stacked
 * label-above-input pattern as our `TextField` / `Select` primitives so it
 * lines up flush with neighbouring filters inside `DataFilter`.
 *
 * Enforces `start <= end` two ways:
 *   1. Sets `min`/`max` on the native inputs so the calendar greys-out invalid days.
 *   2. Auto-corrects on commit (e.g. picking a `From` later than `To` bumps `To`).
 *
 * The shared `DateRangeContext` persists the last selection across tabs/pages
 * per the spec.
 */
export function DateRangePicker() {
  const { dateRange, setDateRange } = useDateRange();
  const reactId = useId();
  const labelId = `daterange-${reactId}`;
  const [draft, setDraft] = useState({
    start: toIsoDate(dateRange.start),
    end: toIsoDate(dateRange.end),
  });

  useEffect(() => {
    setDraft({
      start: toIsoDate(dateRange.start),
      end: toIsoDate(dateRange.end),
    });
  }, [dateRange.start, dateRange.end]);

  const commit = (nextStartIso: string, nextEndIso: string) => {
    const start = fromIsoDate(nextStartIso);
    const end = fromIsoDate(nextEndIso);
    if (!start || !end) return;
    const value: DateRangeValue = { start, end };
    setDateRange(value);
  };

  const handleStartChange = (nextStart: string) => {
    if (!nextStart) return;
    let nextEnd = draft.end;
    if (fromIsoDate(nextStart)! > fromIsoDate(nextEnd)!) {
      nextEnd = nextStart;
    }
    setDraft({ start: nextStart, end: nextEnd });
    commit(nextStart, nextEnd);
  };

  const handleEndChange = (nextEnd: string) => {
    if (!nextEnd) return;
    let nextStart = draft.start;
    if (fromIsoDate(nextEnd)! < fromIsoDate(nextStart)!) {
      nextStart = nextEnd;
    }
    setDraft({ start: nextStart, end: nextEnd });
    commit(nextStart, nextEnd);
  };

  return (
    <Stack
      gap={0.75}
      sx={{ width: { xs: "100%", sm: 320 }, flexShrink: 0 }}
    >
      <Typography
        id={labelId}
        component="span"
        variant="body2"
        sx={{
          fontWeight: 500,
          fontSize: 13,
          lineHeight: 1.3,
          color: colorPalette.text.primary,
        }}
      >
        Date range
      </Typography>

      <Stack
        role="group"
        aria-labelledby={labelId}
        direction="row"
        alignItems="center"
        sx={{
          bgcolor: colorPalette.surface.card,
          border: `1px solid ${colorPalette.surface.border}`,
          borderRadius: 1,
          height: INPUT_HEIGHT,
          overflow: "hidden",
          transition: "border-color 120ms ease, box-shadow 120ms ease",
          "&:hover": { borderColor: colorPalette.text.muted },
          "&:focus-within": {
            borderColor: colorPalette.primary[400],
            boxShadow: `0 0 0 3px ${colorPalette.primary[100]}`,
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pl: 1.25,
            pr: 0.25,
            color: colorPalette.text.secondary,
            pointerEvents: "none",
          }}
        >
          <CalendarTodayIcon sx={{ fontSize: 16 }} />
        </Box>

        <DateField
          ariaLabel="Start date"
          value={draft.start}
          onChange={handleStartChange}
          max={draft.end}
        />

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: colorPalette.text.muted,
            pointerEvents: "none",
          }}
        >
          <ArrowForwardIcon sx={{ fontSize: 16 }} />
        </Box>

        <DateField
          ariaLabel="End date"
          value={draft.end}
          onChange={handleEndChange}
          min={draft.start}
        />
      </Stack>
    </Stack>
  );
}
