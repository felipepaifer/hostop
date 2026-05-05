"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { colorPalette } from "@/assets/colorPalette";

interface PageLoadingSkeletonProps {
  /** Number of "card" rows to render under the header. Defaults to 2. */
  rows?: number;
}

/**
 * Generic page-shaped skeleton used by `loading.tsx` boundaries inside the
 * `(app)` route group.
 *
 * Mirrors the rough silhouette every page in this project shares (a header
 * with title + subtitle on the left, an action area on the right, then one
 * or more wide content cards) so the swap from skeleton to real content
 * doesn't reflow the layout. Pages can drop in their own tailored skeleton
 * at the route level if they want a closer match.
 */
export function PageLoadingSkeleton({ rows = 2 }: PageLoadingSkeletonProps) {
  return (
    <Box>
      {/* Header row — title + subtitle on the left, action placeholder right */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        gap={2}
        mb={3}
      >
        <Stack gap={1} sx={{ flex: 1, minWidth: 0 }}>
          <Skeleton variant="text" width={220} height={40} />
          <Skeleton variant="text" width={320} height={20} />
        </Stack>
        <Skeleton variant="rounded" width={140} height={40} />
      </Stack>

      <Stack gap={2.5}>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={i === 0 ? 96 : 280}
            sx={{ bgcolor: colorPalette.surface.card }}
          />
        ))}
      </Stack>
    </Box>
  );
}
