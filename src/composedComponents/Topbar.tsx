"use client";

import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HomeIcon from "@mui/icons-material/HomeRounded";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import MenuIcon from "@mui/icons-material/MenuRounded";
import { useRouter } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { Button } from "@/components/Button";
import { colorPalette } from "@/assets/colorPalette";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { SIDEBAR_WIDTH, SidebarContent } from "./Sidebar";

/**
 * Top utility bar that sits across the main content area.
 *
 * On md+ screens it shows the workspace name and the sign-out action (the
 * brand & navigation live in the Sidebar). On small screens the persistent
 * sidebar is hidden, so this bar also hosts:
 *   - a compact brand mark, and
 *   - a hamburger button that opens a temporary `Drawer` containing the
 *     same `SidebarContent` (brand, nav, user profile) used by the desktop
 *     rail. The drawer auto-closes the moment a nav item is tapped.
 *
 * Performance: takes no props, so `memo` lets it skip re-renders when its
 * parent (AppShell) re-renders due to a `children` change on navigation. Its
 * own context subscriptions (auth, organization) are stable across routes.
 */
export const Topbar = memo(function Topbar() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { organization } = useOrganization();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 2, md: 4 },
          height: 64,
          bgcolor: colorPalette.surface.card,
          borderBottom: `1px solid ${colorPalette.surface.border}`,
          position: "sticky",
          top: 0,
          zIndex: 5,
        }}
      >
        {/* Mobile: hamburger + compact logo. The two share the row so the
            sidebar trigger sits in the natural top-left affordance spot. */}
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ display: { xs: "flex", md: "none" } }}
        >
          <IconButton
            aria-label="Open navigation menu"
            aria-controls="mobile-nav-drawer"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
            edge="start"
            sx={{
              color: colorPalette.text.secondary,
              "&:hover": { bgcolor: colorPalette.surface.canvas },
            }}
          >
            <MenuIcon />
          </IconButton>
          <Stack direction="row" alignItems="center" gap={1.25}>
            <Box
              sx={{
                width: 32,
                height: 32,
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
        </Stack>

        <Box sx={{ flex: 1, display: { xs: "none", md: "block" } }}>
          {organization && (
            <Typography variant="body2" sx={{ color: colorPalette.text.secondary }}>
              Workspace · {organization.displayName}
            </Typography>
          )}
        </Box>

        <Button
          variant="text"
          color="inherit"
          onClick={handleSignOut}
          startIcon={<LogoutIcon />}
          sx={{
            color: colorPalette.text.secondary,
            "&:hover": { bgcolor: colorPalette.surface.canvas },
          }}
        >
          Sign out
        </Button>
      </Box>

      {/* Mobile-only navigation drawer. Mounted unconditionally so MUI's
          slide-out transition has a stable element to animate; the `Drawer`
          itself is `display: none` at md+ via the `sx` prop on its paper. */}
      <Drawer
        id="mobile-nav-drawer"
        anchor="left"
        open={mobileNavOpen}
        onClose={closeMobileNav}
        // Prefer best-quality slide on iOS: enables touch-to-swipe-close
        // without the heavier discovery overlay.
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: "block", md: "none" } }}
        PaperProps={{
          sx: {
            width: SIDEBAR_WIDTH,
            bgcolor: colorPalette.surface.card,
            borderRight: `1px solid ${colorPalette.surface.border}`,
          },
        }}
      >
        <SidebarContent onAfterNavigate={closeMobileNav} />
      </Drawer>
    </>
  );
});
