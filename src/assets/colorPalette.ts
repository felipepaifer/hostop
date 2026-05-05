/**
 * Centralized color tokens for the entire HostOp app.
 *
 * NEVER use a raw color string ("#fff", "rgb(...)", "red") inside components or pages.
 * Always import from this palette so the theme stays consistent and themable.
 *
 * Usage examples:
 *   import { colorPalette } from "@/assets/colorPalette";
 *   <Box sx={{ bgcolor: colorPalette.surface.canvas }} />
 *   className="text-primary-600 bg-surface-card"
 */

export const colorPalette = {
  primary: {
    50: "#eef4ff",
    100: "#dbe6ff",
    200: "#bccfff",
    300: "#8eaeff",
    400: "#5a82ff",
    500: "#3357fa",
    600: "#1f3ce0",
    700: "#1a2eb4",
    800: "#1a2a91",
    900: "#1a2a73",
    main: "#1f3ce0",
    contrastText: "#ffffff",
  },
  secondary: {
    50: "#f5f3ff",
    100: "#ece9fe",
    200: "#dbd5fe",
    300: "#bfb2fc",
    400: "#9d86f8",
    500: "#7e5cf0",
    600: "#693ee2",
    700: "#592ec7",
    800: "#4a28a2",
    900: "#3e2483",
    main: "#693ee2",
    contrastText: "#ffffff",
  },
  neutral: {
    0: "#ffffff",
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#0f172a",
    1000: "#000000",
  },
  success: {
    50: "#ecfdf5",
    100: "#d1fae5",
    300: "#6ee7b7",
    500: "#10b981",
    600: "#059669",
    700: "#047857",
    main: "#10b981",
    contrastText: "#ffffff",
  },
  warning: {
    50: "#fffbeb",
    100: "#fef3c7",
    300: "#fcd34d",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
    main: "#f59e0b",
    contrastText: "#ffffff",
  },
  danger: {
    50: "#fef2f2",
    100: "#fee2e2",
    300: "#fca5a5",
    500: "#ef4444",
    600: "#dc2626",
    700: "#b91c1c",
    main: "#ef4444",
    contrastText: "#ffffff",
  },
  surface: {
    canvas: "#f5f7fb",
    card: "#ffffff",
    sunken: "#eef1f7",
    overlay: "rgba(15, 23, 42, 0.55)",
    border: "#e2e8f0",
    divider: "#edf0f5",
  },
  text: {
    primary: "#0f172a",
    secondary: "#475569",
    muted: "#94a3b8",
    inverse: "#ffffff",
  },
  chart: {
    series1: "#1f3ce0",
    series2: "#693ee2",
    series3: "#10b981",
    series4: "#f59e0b",
    series5: "#ef4444",
    grid: "#e2e8f0",
    axis: "#94a3b8",
  },
  status: {
    confirmed: { bg: "#d1fae5", fg: "#047857" },
    pending: { bg: "#fef3c7", fg: "#b45309" },
    cancelled: { bg: "#fee2e2", fg: "#b91c1c" },
    completed: { bg: "#dbe6ff", fg: "#1a2eb4" },
  },
} as const;

export type ColorPalette = typeof colorPalette;
