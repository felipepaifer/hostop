"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v14-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { type ReactNode } from "react";
import { theme } from "@/assets/theme";
import { AuthProvider } from "@/contexts/AuthContext";
import { DateRangeProvider } from "@/contexts/DateRangeContext";
import { OrganizationProvider } from "@/contexts/OrganizationContext";
import { ReservationsProvider } from "@/contexts/ReservationsContext";
import { UnitsProvider } from "@/contexts/UnitsContext";

/**
 * Single root provider tree. Order matters: contexts that depend on the
 * authenticated user (org, units, reservations) must sit inside AuthProvider.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <OrganizationProvider>
            <UnitsProvider>
              <ReservationsProvider>
                <DateRangeProvider>{children}</DateRangeProvider>
              </ReservationsProvider>
            </UnitsProvider>
          </OrganizationProvider>
        </AuthProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
