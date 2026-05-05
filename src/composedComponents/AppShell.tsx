"use client";

import Box from "@mui/material/Box";
import { type ReactNode } from "react";
import { colorPalette } from "@/assets/colorPalette";
import { Sidebar, SIDEBAR_WIDTH } from "./Sidebar";
import { Topbar } from "./Topbar";

/**
 * App-wide chrome: persistent left sidebar (md+) + top utility bar +
 * scrollable content well. Pages are responsible for their own padding —
 * we provide a consistent canvas color and a max-width container.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: colorPalette.surface.canvas }}>
      <Sidebar />
      <Box
        sx={{
          ml: { xs: 0, md: `${SIDEBAR_WIDTH}px` },
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Topbar />
        <Box
          component="main"
          sx={{
            flex: 1,
            px: { xs: 2.5, md: 4 },
            py: { xs: 3, md: 4 },
            maxWidth: 1440,
            mx: "auto",
            width: "100%",
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
