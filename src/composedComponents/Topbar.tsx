"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HomeIcon from "@mui/icons-material/HomeRounded";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import { useRouter } from "next/navigation";
import { memo } from "react";
import { Button } from "@/components/Button";
import { colorPalette } from "@/assets/colorPalette";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";

/**
 * Top utility bar that sits across the main content area.
 *
 * On md+ screens it shows the workspace name and the sign-out action (the
 * brand & navigation live in the Sidebar). On small screens it also shows a
 * compact logo so users still see the brand.
 *
 * Performance: takes no props, so `memo` lets it skip re-renders when its
 * parent (AppShell) re-renders due to a `children` change on navigation. Its
 * own context subscriptions (auth, organization) are stable across routes.
 */
export const Topbar = memo(function Topbar() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { organization } = useOrganization();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        px: { xs: 2.5, md: 4 },
        height: 64,
        bgcolor: colorPalette.surface.card,
        borderBottom: `1px solid ${colorPalette.surface.border}`,
        position: "sticky",
        top: 0,
        zIndex: 5,
      }}
    >
      {/* Compact logo for small screens (sidebar is hidden < md) */}
      <Stack
        direction="row"
        alignItems="center"
        gap={1.25}
        sx={{ display: { xs: "flex", md: "none" } }}
      >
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
  );
});
