"use client";

import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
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
import PeopleIcon from "@mui/icons-material/PeopleAltRounded";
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
import { GuestHandler } from "@/handlers/GuestHandler";
import { GuestSummary } from "@/models/GuestSummary";

export interface GuestsTableHandle {
  /** Re-fetch the first page from scratch (used after a sync). */
  refetch: () => Promise<void>;
}

const PAGE_SIZE = 25;
const SEARCH_DEBOUNCE_MS = 250;

export const GuestsTable = forwardRef<GuestsTableHandle>(
  function GuestsTable(_props, ref) {
    // Decouple raw input from the committed query so we don't fire a
    // request on every keystroke.
    const [searchInput, setSearchInput] = useState("");
    const [searchBy, setSearchBy] = useState("");

    const [guests, setGuests] = useState<GuestSummary[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Sequence guard so a slow filter change can't overwrite a fresher result.
    const fetchSeqRef = useRef(0);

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
      setGuests([]);
      setTotal(0);
      try {
        const result = await GuestHandler.listPaged({
          searchBy,
          offset: 0,
          limit: PAGE_SIZE,
        });
        if (mySeq !== fetchSeqRef.current) return;
        setGuests(result.guests);
        setTotal(result.total);
      } catch (err) {
        if (mySeq !== fetchSeqRef.current) return;
        setError(err instanceof Error ? err.message : "Failed to load guests");
      } finally {
        if (mySeq === fetchSeqRef.current) setLoading(false);
      }
    }, [searchBy]);

    useEffect(() => {
      refetchFirstPage();
    }, [refetchFirstPage]);

    useImperativeHandle(ref, () => ({ refetch: refetchFirstPage }), [refetchFirstPage]);

    const loadMore = async () => {
      if (loadingMore || loading) return;
      if (guests.length >= total) return;
      setLoadingMore(true);
      setError(null);
      try {
        const result = await GuestHandler.listPaged({
          searchBy,
          offset: guests.length,
          limit: PAGE_SIZE,
        });
        setGuests((prev) => [...prev, ...result.guests]);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load more guests");
      } finally {
        setLoadingMore(false);
      }
    };

    const hasMore = !loading && guests.length < total;

    const summaryLabel = loading
      ? "Loading guests…"
      : total === 0
        ? searchBy
          ? "No guests match your search"
          : "No guests yet"
        : searchBy
          ? `${total.toLocaleString()} guest${total === 1 ? "" : "s"} match "${searchBy}"`
          : `${total.toLocaleString()} unique guest${total === 1 ? "" : "s"}`;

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
              placeholder="Search guests by name"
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
              minWidth: 760,
              "& th, & td": { whiteSpace: "nowrap" },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220 }}>Guest</TableCell>
                <TableCell sx={{ minWidth: 140 }}>Channels</TableCell>
                <TableCell align="right" sx={{ minWidth: 80 }}>
                  Stays
                </TableCell>
                <TableCell align="right" sx={{ minWidth: 80 }}>
                  Nights
                </TableCell>
                <TableCell sx={{ minWidth: 120 }}>Last stay</TableCell>
                <TableCell align="right" sx={{ minWidth: 110 }}>
                  Revenue
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i} sx={{ "& td": { py: 1.5 } }}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton width="80%" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : guests.length > 0 ? (
                <>
                  {guests.map((g, idx) => (
                    <TableRow
                      key={g.name}
                      hover
                      sx={{
                        "& td": { py: 1.5 },
                        ...(idx === guests.length - 1 && !loadingMore
                          ? { "& td": { py: 1.5, borderBottom: 0 } }
                          : {}),
                      }}
                    >
                      <TableCell>
                        <Stack direction="row" alignItems="center" gap={1.5}>
                          <Avatar
                            sx={{
                              width: 36,
                              height: 36,
                              bgcolor: colorPalette.primary[50],
                              color: colorPalette.primary[700],
                              fontSize: 13,
                              fontWeight: 700,
                            }}
                          >
                            {g.initials}
                          </Avatar>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            sx={{ color: colorPalette.text.primary }}
                          >
                            {g.name}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.secondary }}
                        >
                          {g.channelsLabel}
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
                          {g.totalStays.toLocaleString()}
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
                          {g.nightsBooked.toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {g.formattedLastStay}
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
                          {g.formattedRevenue}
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
                        <PeopleIcon />
                      </Box>
                      <Box sx={{ textAlign: "center", maxWidth: 360 }}>
                        <Typography
                          variant="body1"
                          fontWeight={600}
                          sx={{ color: colorPalette.text.primary }}
                        >
                          {searchBy
                            ? "No guests match your search"
                            : "No guests yet"}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: colorPalette.text.secondary, mt: 0.5 }}
                        >
                          {searchBy
                            ? "Try a different name, or clear the search."
                            : "Sync reservations to populate your guest list."}
                        </Typography>
                      </Box>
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
                Load {Math.min(PAGE_SIZE, total - guests.length)} more
              </Button>
            ) : (
              guests.length > PAGE_SIZE && (
                <Typography
                  variant="caption"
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
                {guests.length.toLocaleString()}
              </Box>{" "}
              of {total.toLocaleString()}
            </Typography>
          </Stack>
        )}
      </Card>
    );
  },
);
