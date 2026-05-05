"use client";

import { createTheme } from "@mui/material/styles";
import { colorPalette } from "./colorPalette";

export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: {
      light: colorPalette.primary[300],
      main: colorPalette.primary.main,
      dark: colorPalette.primary[800],
      contrastText: colorPalette.primary.contrastText,
    },
    secondary: {
      light: colorPalette.secondary[300],
      main: colorPalette.secondary.main,
      dark: colorPalette.secondary[800],
      contrastText: colorPalette.secondary.contrastText,
    },
    success: {
      light: colorPalette.success[300],
      main: colorPalette.success.main,
      dark: colorPalette.success[700],
      contrastText: colorPalette.success.contrastText,
    },
    warning: {
      light: colorPalette.warning[300],
      main: colorPalette.warning.main,
      dark: colorPalette.warning[700],
      contrastText: colorPalette.warning.contrastText,
    },
    error: {
      light: colorPalette.danger[300],
      main: colorPalette.danger.main,
      dark: colorPalette.danger[700],
      contrastText: colorPalette.danger.contrastText,
    },
    background: {
      default: colorPalette.surface.canvas,
      paper: colorPalette.surface.card,
    },
    text: {
      primary: colorPalette.text.primary,
      secondary: colorPalette.text.secondary,
      disabled: colorPalette.text.muted,
    },
    divider: colorPalette.surface.divider,
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily:
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontWeight: 700, fontSize: "2rem", letterSpacing: "-0.02em" },
    h2: { fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.01em" },
    h3: { fontWeight: 600, fontSize: "1.25rem" },
    h4: { fontWeight: 600, fontSize: "1.125rem" },
    h5: { fontWeight: 600, fontSize: "1rem" },
    h6: { fontWeight: 600, fontSize: "0.875rem" },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 10,
          paddingInline: 18,
          paddingBlock: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: `1px solid ${colorPalette.surface.border}`,
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 14 },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: "small",
        fullWidth: true,
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 10 },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: colorPalette.surface.sunken,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          color: colorPalette.text.secondary,
          textTransform: "uppercase",
          fontSize: "0.72rem",
          letterSpacing: "0.04em",
        },
      },
    },
  },
});
