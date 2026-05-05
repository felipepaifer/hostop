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
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import MeetingRoomIcon from "@mui/icons-material/MeetingRoomRounded";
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
import { TextField } from "@/components/TextField";
import { colorPalette } from "@/assets/colorPalette";
import { UnitHandler } from "@/handlers/UnitHandler";
import { UnitStats } from "@/models/UnitStats";

interface UnitsTableProps {
  /**
   * Fired by the empty-state CTA so the parent can open the
   * `CreateUnitDialog` it owns.
   */
  onAddUnit?: () => void;
}

export interface UnitsTableHandle {
  /** Re-fetch the first page from scratch (used after creating a unit). */
  refetch: () => Promise<void>;
}

const PAGE_SIZE = 25;
// Free-text search debounce — small enough to feel snappy, big enough to
// avoid one request per keystroke while the user is still typing.
const SEARCH_DEBOUNCE_MS = 250;

const nightlyRateFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const UnitsTable = forwardRef<UnitsTableHandle, UnitsTableProps>(
  function UnitsTable({ onAddUnit }, ref) {
    // Two pieces of search state: the live input value and the debounced
    // query that actually gets sent to the server. Decoupling them avoids
    // hammering the API while the user is still typing.
    const [searchInput, setSearchInput] = useState("");
    const [searchBy, setSearchBy] = useState("");

    const [stats, setStats] = useState<UnitStats[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Sequence guard: if the user changes filters faster than the network
    // responds, only the most recent fetch wins.
    const fetchSeqRef = useRef(0);

    // Debounce the search input -> committed query value.
    useEffect(() => {
      const handle = setTimeout(() => {
        setSearchBy(searchInput.trim());
      }, SEARCH_DEBOUNCE_MS);
      return () => clearTimeout(handle);
    }, [searchInput]);

    /** Re-fetch the first page from scratch, discarding accumulated rows. */
    const refetchFirstPage = useCallback(async () => {
      const mySeq = ++fetchSeqRef.current;
      setLoading(true);
      setError(null);
      setStats([]);
      setTotal(0);
      try {
        const result = await UnitHandler.listPaged({
          searchBy,
          offset: 0,
          limit: PAGE_SIZE,
        });
        if (mySeq !== fetchSeqRef.current) return;
        setStats(result.stats);
        setTotal(result.total);
      } catch (err) {
        if (mySeq !== fetchSeqRef.current) return;
        setError(err instanceof Error ? err.message : "Failed to load units");
      } finally {
        if (mySeq === fetchSeqRef.current) setLoading(false);
      }
    }, [searchBy]);

    // Re-fetch the first page any time the committed search query changes.
    useEffect(() => {
      refetchFirstPage();
    }, [refetchFirstPage]);

    // Imperative refetch so parents (e.g. CreateUnitDialog onCreated) can
    // refresh the table without coupling to its internal state.
    useImperativeHandle(ref, () => ({ refetch: refetchFirstPage }), [refetchFirstPage]);

    const loadMore = async () => {
      if (loadingMore || loading) return;
      if (stats.length >= total) return;
      setLoadingMore(true);
      setError(null);
      try {
        const result = await UnitHandler.listPaged({
          searchBy,
          offset: stats.length,
          limit: PAGE_SIZE,
        });
        setStats((prev) => [...prev, ...result.stats]);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load more units");
      } finally {
        setLoadingMore(false);
      }
    };

    const hasMore = !loading && stats.length < total;

    const summaryLabel = loading
      ? "Loading units…"
      : total === 0
        ? searchBy
          ? "No units match your search"
          : "No units yet"
        : searchBy
          ? `${total.toLocaleString()} of your units match "${searchBy}"`
          : `${total.toLocaleString()} unit${total === 1 ? "" : "s"} in your portfolio`;

    return (
      <Card contentSx={{ p: { xs: 2.5, md: 3 }, "&:last-child": { pb: { xs: 2.5, md: 3 } } }}>
        {/* ---------- Search + summary ---------- */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          gap={1.5}
          alignItems={{ xs: "stretch", md: "end" }}
          justifyContent="space-between"
          sx={{ mb: 2 }}
        >
          <Box sx={{ width: { xs: "100%", md: 320 } }}>
            <TextField
              size="small"
              label="Search"
              placeholder="Search units by name"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </Box>
          <Typography
            variant="body2"
            sx={{ color: colorPalette.text.secondary, pb: 0.5 }}
          >
            {summaryLabel}
          </Typography>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TableContainer
          sx={{
            border: `1px solid ${colorPalette.surface.border}`,
            borderRadius: 2,
            // Allow horizontal scrolling when the table can't fit the
            // viewport (narrow screens, long location names, etc.) so
            // columns never wrap or get squeezed into illegible widths.
            overflowX: "auto",
            overflowY: "hidden",
            bgcolor: colorPalette.surface.card,
            // Tame the scrollbar so it doesn't visually break the card.
            "&::-webkit-scrollbar": { height: 8 },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: colorPalette.surface.border,
              borderRadius: 4,
            },
          }}
        >
          <Table
            sx={{
              // Force the table to honor its natural column widths and
              // overflow horizontally instead of squeezing labels onto
              // multiple lines.
              minWidth: 800,
              "& th, & td": { whiteSpace: "nowrap" },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220 }}>Unit</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Location</TableCell>
                <TableCell align="right" sx={{ minWidth: 100 }}>
                  Bedrooms
                </TableCell>
                <TableCell align="right" sx={{ minWidth: 120 }}>
                  Nightly rate
                </TableCell>
                <TableCell align="right" sx={{ minWidth: 90 }}>
                  Stays
                </TableCell>
                <TableCell align="right" sx={{ minWidth: 110 }}>
                  Revenue
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i} sx={{ "& td": { py: 1.5 } }}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton width="80%" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : stats.length > 0 ? (
                <>
                  {stats.map((s, idx) => (
                    <TableRow
                      key={s.unit.id}
                      hover
                      sx={{
                        "& td": { py: 1.5 },
                        ...(idx === stats.length - 1 && !loadingMore
                          ? { "& td": { py: 1.5, borderBottom: 0 } }
                          : {}),
                      }}
                    >
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {s.unit.displayName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: colorPalette.text.secondary }}
                        >
                          {s.lastStay
                            ? `Last stay ${s.formattedLastStay}`
                            : "No stays yet"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {s.unit.displayLocation || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          sx={{
                            color: colorPalette.text.primary,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {s.unit.bedrooms}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          sx={{
                            color: colorPalette.text.primary,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {nightlyRateFmt.format(s.unit.baseNightlyRate)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          sx={{
                            color: colorPalette.text.secondary,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {s.reservationCount.toLocaleString()}
                        </Typography>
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
                          {s.formattedRevenue}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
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
                  <TableCell colSpan={6} sx={{ py: 6, borderBottom: 0 }}>
                    <Stack alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: colorPalette.primary[50],
                          color: colorPalette.primary[700],
                        }}
                      >
                        <MeetingRoomIcon />
                      </Box>
                      <Box sx={{ textAlign: "center", maxWidth: 360 }}>
                        <Typography
                          variant="body1"
                          fontWeight={600}
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {searchBy
                            ? "No units match your search"
                            : "No units in your portfolio yet"}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
                        >
                          {searchBy
                            ? "Try a different name, or clear the search."
                            : "Add your first unit so you can start tracking reservations and revenue against it."}
                        </Typography>
                      </Box>
                      {!searchBy && onAddUnit && (
                        <Button onClick={onAddUnit}>Add your first unit</Button>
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
                Load {Math.min(PAGE_SIZE, total - stats.length)} more
              </Button>
            ) : (
              stats.length > PAGE_SIZE && (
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
                {stats.length.toLocaleString()}
              </Box>{" "}
              of {total.toLocaleString()}
            </Typography>
          </Stack>
        )}
      </Card>
    );
  },
);
