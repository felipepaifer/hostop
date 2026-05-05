"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesomeRounded";
import { useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { colorPalette } from "@/assets/colorPalette";
import { useDateRange } from "@/contexts/DateRangeContext";
import { ReservationHandler } from "@/handlers/ReservationHandler";

const longDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const monthFmt = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Same labelling logic the API uses (see `/api/summarize/route.ts`):
 * if the chosen window covers exactly one calendar month it reads as
 * "April 2026"; otherwise as "Apr 1, 2026 to Jun 30, 2026". Mirrored
 * client-side so the preview text matches what the AI is asked to
 * summarize.
 */
function buildPeriodLabel(start: Date, endInclusive: Date): string {
  const monthStart = new Date(start.getFullYear(), start.getMonth(), 1);
  const monthEnd = new Date(
    endInclusive.getFullYear(),
    endInclusive.getMonth() + 1,
    0,
  );
  const isWholeMonth =
    isSameDay(start, monthStart) &&
    isSameDay(endInclusive, monthEnd) &&
    start.getMonth() === endInclusive.getMonth() &&
    start.getFullYear() === endInclusive.getFullYear();

  if (isWholeMonth) {
    return monthFmt.format(start);
  }
  return `${longDateFmt.format(start)} to ${longDateFmt.format(endInclusive)}`;
}

/**
 * AI summary card. Calls `/api/summarize` with the **entire** selected
 * date range so the recap covers the same window as the dashboard's
 * KPIs and chart, rather than a single calendar month.
 */
export function SummarizeRangeButton() {
  const { dateRange } = useDateRange();
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const periodLabel = useMemo(
    () => buildPeriodLabel(dateRange.start, dateRange.end),
    [dateRange.start, dateRange.end],
  );

  const handleClick = async () => {
    setLoading(true);
    setError(null);
    setSummary(null);
    try {
      const text = await ReservationHandler.summarizeRange({
        start: dateRange.start,
        end: dateRange.end,
      });
      setSummary(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate summary");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      title="AI summary"
      subtitle="Insights and performance highlights"
      action={
        <Button
          startIcon={<AutoAwesomeIcon />}
          onClick={handleClick}
          loading={loading}
          variant="outlined"
          size="small"
        >
          Summarize period
        </Button>
      }
      contentSx={{ pt: 1 }}
    >
      <Stack gap={1.5}>
        {error && <Alert severity="error">{error}</Alert>}
        {summary ? (
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: colorPalette.surface.canvas,
              color: colorPalette.text.primary,
              border: `1px solid ${colorPalette.surface.border}`,
            }}
          >
            <Typography variant="body2">{summary}</Typography>
          </Box>
        ) : (
          !loading && (
            <Typography variant="body2" sx={{ color: colorPalette.text.secondary }}>
              Generates a plain-English recap covering{" "}
              <Box component="span" sx={{ fontWeight: 600 }}>
                {periodLabel}
              </Box>{" "}
              (your selected date range).
            </Typography>
          )
        )}
      </Stack>
    </Card>
  );
}
