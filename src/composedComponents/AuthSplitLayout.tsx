"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HomeIcon from "@mui/icons-material/HomeRounded";
import CheckCircleIcon from "@mui/icons-material/CheckCircleRounded";
import { type ReactNode } from "react";
import { colorPalette } from "@/assets/colorPalette";

interface AuthSplitLayoutProps {
  /** Big headline above the form (e.g. "Welcome back"). */
  title: string;
  /** Sub-line under the title. */
  subtitle: string;
  /** Form / card content. */
  children: ReactNode;
  /** Footer slot, e.g. "Don't have an account? Create one". */
  footer?: ReactNode;
}

const HIGHLIGHTS = [
  "Multi-channel reservations in one workspace",
  "Live revenue, occupancy, and ADR analytics",
  "AI-written monthly performance summaries",
];

/**
 * Two-column auth scaffold:
 *   - Left: brand panel with gradient + value props (hidden on small screens).
 *   - Right: scrollable form area, vertically centered, with a max-width card.
 *
 * All colors come from `colorPalette`. The brand panel collapses gracefully
 * below the lg breakpoint so the form takes the full viewport on phones.
 */
export function AuthSplitLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthSplitLayoutProps) {
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.05fr) minmax(0, 1fr)" },
        bgcolor: colorPalette.surface.canvas,
      }}
    >
      {/* ---------------- Brand panel ---------------- */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          position: "relative",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 6,
          color: colorPalette.text.inverse,
          background: `linear-gradient(135deg, ${colorPalette.primary[700]} 0%, ${colorPalette.secondary[700]} 100%)`,
          overflow: "hidden",
        }}
      >
        {/* Decorative orbs */}
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(600px 400px at 10% 10%, ${colorPalette.primary[400]}55, transparent 60%),
                         radial-gradient(700px 500px at 90% 90%, ${colorPalette.secondary[400]}55, transparent 60%)`,
            pointerEvents: "none",
          }}
        />

        {/* Top: logo */}
        <Stack direction="row" alignItems="center" gap={1.5} sx={{ position: "relative" }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "rgba(255,255,255,0.18)",
              backdropFilter: "blur(8px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          >
            <HomeIcon fontSize="small" />
          </Box>
          <Typography variant="h5" sx={{ color: "inherit", letterSpacing: "-0.01em" }}>
            HostOp
          </Typography>
        </Stack>

        {/* Middle: pitch */}
        <Stack gap={3} sx={{ position: "relative", maxWidth: 520 }}>
          <Typography
            variant="h1"
            sx={{
              color: "inherit",
              fontSize: { md: "2rem", lg: "2.5rem", xl: "3rem" },
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
            }}
          >
            Run your short-term rental portfolio with confidence.
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: "rgba(255,255,255,0.85)", fontSize: "1.05rem" }}
          >
            HostOp ingests reservations from every channel and turns them into the
            metrics that actually move the business: revenue, occupancy, ADR.
          </Typography>
          <Stack gap={1.5} mt={1}>
            {HIGHLIGHTS.map((line) => (
              <Stack key={line} direction="row" gap={1.25} alignItems="flex-start">
                <CheckCircleIcon
                  fontSize="small"
                  sx={{ mt: "2px", color: "rgba(255,255,255,0.95)" }}
                />
                <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.92)" }}>
                  {line}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>

        {/* Bottom: footer */}
        <Typography
          variant="caption"
          sx={{ position: "relative", color: "rgba(255,255,255,0.7)" }}
        >
          © {new Date().getFullYear()} HostOp · Built for the engineering trial
        </Typography>
      </Box>

      {/* ---------------- Form panel ---------------- */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 3, sm: 5, md: 6 },
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 440 }}>
          {/* Compact mobile-only logo (brand panel is hidden) */}
          <Stack
            direction="row"
            alignItems="center"
            gap={1.5}
            mb={4}
            sx={{ display: { xs: "flex", md: "none" } }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: colorPalette.primary.main,
                color: colorPalette.primary.contrastText,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HomeIcon fontSize="small" />
            </Box>
            <Typography variant="h5">HostOp</Typography>
          </Stack>

          <Stack gap={1} mb={4}>
            <Typography
              variant="h1"
              sx={{ color: colorPalette.text.primary, fontSize: { xs: "1.75rem", sm: "2rem" } }}
            >
              {title}
            </Typography>
            <Typography variant="body1" sx={{ color: colorPalette.text.secondary }}>
              {subtitle}
            </Typography>
          </Stack>

          {children}

          {footer && (
            <Box
              sx={{
                mt: 3,
                pt: 3,
                borderTop: `1px solid ${colorPalette.surface.border}`,
                textAlign: "center",
              }}
            >
              {footer}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
