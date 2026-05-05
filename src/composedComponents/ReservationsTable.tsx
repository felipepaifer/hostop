"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import InboxIcon from "@mui/icons-material/InboxRounded";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import RestartAltIcon from "@mui/icons-material/RestartAltRounded";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { colorPalette } from "@/assets/colorPalette";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useUnits } from "@/contexts/UnitsContext";
import { ReservationHandler } from "@/handlers/ReservationHandler";
import { Reservation } from "@/models/Reservation";
import type { ReservationStatus } from "@/lib/supabase/database.types";
import { DataFilter } from "./DataFilter";

const PAGE_SIZE = 20;

export interface ReservationsTableHandle {
  /** Re-fetch the first page from scratch. Used by the sync button. */
  refetch: () => Promise<void>;
}

export const ReservationsTable = forwardRef<ReservationsTableHandle>(
  function ReservationsTable(_props, ref) {
  const { dateRange, setDateRange } = useDateRange();
  const { getUnitById } = useUnits();

  const [unitId, setUnitId] = useState<string | "">("");
  const [status, setStatus] = useState<ReservationStatus | "">("");

  /**
   * "Load more" pagination state. We accumulate results across page fetches
   * (instead of jumping to a numbered page) so the UI feels infinite-scroll
   * style: hit "Load more" → next 20 rows append to what's already on screen.
   * Resetting any filter rewinds to a fresh first page.
   */
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track which fetch is the "current" one so a slow filter change doesn't
  // overwrite a faster, more recent fetch.
  const fetchSeqRef = useRef(0);

  /** Re-fetch the first page from scratch, discarding any accumulated rows. */
  const refetchFirstPage = useCallback(async () => {
    const mySeq = ++fetchSeqRef.current;
    setLoading(true);
    setError(null);
    setReservations([]);
    setTotal(0);
    try {
      const result = await ReservationHandler.listPaged(
        {
          unitId: unitId || null,
          status: status || null,
          startDate: dateRange.start,
          endInclusiveDate: dateRange.end,
        },
        { page: 1, pageSize: PAGE_SIZE },
      );
      if (mySeq !== fetchSeqRef.current) return;
      setReservations(result.reservations);
      setTotal(result.total);
    } catch (err) {
      if (mySeq !== fetchSeqRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load reservations");
    } finally {
      if (mySeq === fetchSeqRef.current) setLoading(false);
    }
  }, [unitId, status, dateRange.start, dateRange.end]);

  // Re-fetch the FIRST page (and clear accumulated rows) any time filters change.
  useEffect(() => {
    refetchFirstPage();
  }, [refetchFirstPage]);

  // Expose `refetch` so the parent (e.g. SyncReservationsButton via `onSuccess`)
  // can imperatively reload the table after a write.
  useImperativeHandle(ref, () => ({ refetch: refetchFirstPage }), [refetchFirstPage]);

  const loadMore = async () => {
    if (loadingMore || loading) return;
    if (reservations.length >= total) return;
    const nextPage = Math.floor(reservations.length / PAGE_SIZE) + 1;
    setLoadingMore(true);
    setError(null);
    try {
      const result = await ReservationHandler.listPaged(
        {
          unitId: unitId || null,
          status: status || null,
          startDate: dateRange.start,
          endInclusiveDate: dateRange.end,
        },
        { page: nextPage, pageSize: PAGE_SIZE },
      );
      setReservations((prev) => [...prev, ...result.reservations]);
      // Total can shift if data changed between pages — keep it in sync.
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more reservations");
    } finally {
      setLoadingMore(false);
    }
  };

  const hasFilters = unitId !== "" || status !== "";
  const hasMore = !loading && reservations.length < total;

  const resetFilters = () => {
    setUnitId("");
    setStatus("");
    // Reset to current month so the date range picker is also "default".
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setDateRange({ start: monthStart, end: monthEnd });
  };

  return (
    <Card contentSx={{ p: { xs: 2.5, md: 3 }, "&:last-child": { pb: { xs: 2.5, md: 3 } } }}>
      {/* ---------- Filters toolbar ---------- */}
      <Box sx={{ mb: 2 }}>
        <DataFilter
          filters={["unit", "status", "dateRange"]}
          unit={{ value: unitId, onChange: setUnitId }}
          status={{ value: status, onChange: setStatus }}
        />
      </Box>

      {/* ---------- Active filter summary + reset ---------- */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1.5}
        flexWrap="wrap"
        sx={{ mb: 1.5 }}
      >
        <Typography variant="body2" sx={{ color: colorPalette.text.secondary }}>
          {loading
            ? "Loading reservations…"
            : total === 0
              ? "No reservations match these filters"
              : `${total.toLocaleString()} reservation${total === 1 ? "" : "s"} match these filters`}
        </Typography>
        {hasFilters && (
          <Button
            variant="text"
            size="small"
            startIcon={<RestartAltIcon />}
            onClick={resetFilters}
            sx={{ color: colorPalette.text.secondary }}
          >
            Clear filters
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* ---------- Table ---------- */}
      <TableContainer
        sx={{
          border: `1px solid ${colorPalette.surface.border}`,
          borderRadius: 2,
          // Horizontal scroll instead of column squeeze on narrow viewports.
          overflowX: "auto",
          overflowY: "hidden",
          bgcolor: colorPalette.surface.card,
          "&::-webkit-scrollbar": { height: 8 },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: colorPalette.surface.border,
            borderRadius: 4,
          },
        }}
      >
        <Table
          sx={{
            minWidth: 880,
            "& th, & td": { whiteSpace: "nowrap" },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: 200 }}>Guest</TableCell>
              <TableCell sx={{ minWidth: 180 }}>Unit</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Stay</TableCell>
              <TableCell sx={{ minWidth: 110 }}>Channel</TableCell>
              <TableCell sx={{ minWidth: 110 }}>Status</TableCell>
              <TableCell align="right" sx={{ minWidth: 100 }}>
                Revenue
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton width="80%" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : reservations.length > 0 ? (
              <>
                {reservations.map((reservation) => {
                  const unit = getUnitById(reservation.unitId);
                  return (
                    <TableRow
                      key={reservation.id}
                      hover
                      sx={{ "& td": { py: 1.5 } }}
                    >
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {reservation.guestName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: colorPalette.text.secondary }}
                        >
                          {reservation.nights} night
                          {reservation.nights === 1 ? "" : "s"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {unit?.displayName ?? "—"}
                        </Typography>
                        {unit && (
                          <Typography
                            variant="caption"
                            sx={{ color: colorPalette.text.secondary }}
                          >
                            {unit.displayLocation}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {reservation.formattedDateRange}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.secondary }}
                        >
                          {reservation.channelLabel}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={reservation.status}
                          label={reservation.statusLabel}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{
                            color: colorPalette.text.primary,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {reservation.formattedRevenue}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {loadingMore &&
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={`more-${i}`} sx={{ "& td": { py: 1.5 } }}>
                      {Array.from({ length: 6 }).map((__, j) => (
                        <TableCell key={j}>
                          <Skeleton width="80%" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
              </>
            ) : (
              <TableRow>
                <TableCell colSpan={6} sx={{ p: 0, border: "none" }}>
                  <Stack
                    alignItems="center"
                    justifyContent="center"
                    gap={1.5}
                    sx={{ py: 6, color: colorPalette.text.secondary }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: "50%",
                        bgcolor: colorPalette.surface.canvas,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <InboxIcon sx={{ color: colorPalette.text.muted }} />
                    </Box>
                    <Box sx={{ textAlign: "center", maxWidth: 320 }}>
                      <Typography
                        variant="body1"
                        fontWeight={600}
                        sx={{ color: colorPalette.text.primary }}
                      >
                        No reservations match your filters
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        Try widening the date range or clearing the unit / status
                        filters.
                      </Typography>
                    </Box>
                    {hasFilters && (
                      <Button
                        variant="text"
                        size="small"
                        startIcon={<RestartAltIcon />}
                        onClick={resetFilters}
                      >
                        Clear filters
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* ---------- Footer: Load more (centered) + count ---------- */}
      {!loading && total > 0 && (
        <Stack alignItems="center" gap={1} mt={3}>
          {hasMore ? (
            <Button
              variant="outlined"
              color="inherit"
              loading={loadingMore}
              onClick={loadMore}
              startIcon={<KeyboardArrowDownIcon />}
              sx={{
                minWidth: 200,
                borderColor: colorPalette.surface.border,
                color: colorPalette.text.primary,
                "&:hover": {
                  borderColor: colorPalette.text.muted,
                  bgcolor: colorPalette.surface.canvas,
                },
              }}
            >
              Load {Math.min(PAGE_SIZE, total - reservations.length)} more
            </Button>
          ) : (
            reservations.length > PAGE_SIZE && (
              <Typography
                variant="body2"
                sx={{ color: colorPalette.text.muted, fontStyle: "italic" }}
              >
                You&rsquo;ve reached the end
              </Typography>
            )
          )}
          <Typography variant="caption" sx={{ color: colorPalette.text.secondary }}>
            Showing{" "}
            <Box
              component="span"
              sx={{ color: colorPalette.text.primary, fontWeight: 600 }}
            >
              {reservations.length.toLocaleString()}
            </Box>{" "}
            of {total.toLocaleString()}
          </Typography>
        </Stack>
      )}
    </Card>
  );
  },
);
