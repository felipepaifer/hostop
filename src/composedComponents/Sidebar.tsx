"use client";

import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HomeIcon from "@mui/icons-material/HomeRounded";
import DashboardIcon from "@mui/icons-material/SpaceDashboardRounded";
import ReservationsIcon from "@mui/icons-material/EventNoteRounded";
import UnitsIcon from "@mui/icons-material/MeetingRoomRounded";
import GuestsIcon from "@mui/icons-material/PeopleAltRounded";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  memo,
  useCallback,
  useEffect,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { colorPalette } from "@/assets/colorPalette";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
}

const PRIMARY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <DashboardIcon /> },
  { label: "Reservations", href: "/reservations", icon: <ReservationsIcon /> },
  { label: "Units", href: "/units", icon: <UnitsIcon /> },
  { label: "Guests", href: "/guests", icon: <GuestsIcon /> },
];

/** Width of the fixed left rail at the lg breakpoint and up. */
export const SIDEBAR_WIDTH = 260;

/**
 * Persistent left navigation rail. Hidden below the `md` breakpoint — the
 * `Topbar` renders a hamburger button + temporary `Drawer` (with the same
 * `SidebarContent`) for that viewport instead.
 *
 * Performance: this component takes no props, so wrapping it with `memo`
 * lets it skip re-renders when its parent (AppShell) re-renders due to a
 * `children` change on navigation. The pathname-driven re-render is then
 * scoped to `<NavLinkList>` only, leaving the brand and user profile static.
 */
export const Sidebar = memo(function Sidebar() {
  return (
    <Box
      component="aside"
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        position: "fixed",
        top: 0,
        bottom: 0,
        left: 0,
        bgcolor: colorPalette.surface.card,
        borderRight: `1px solid ${colorPalette.surface.border}`,
        zIndex: 10,
      }}
    >
      <SidebarContent />
    </Box>
  );
});

/**
 * Inner brand + nav + user profile stack, decoupled from any positioning.
 * Used by both the persistent desktop `Sidebar` and the mobile `Drawer`
 * rendered from `Topbar`, so the two share one source of truth.
 *
 * `onAfterNavigate` lets the mobile drawer close itself the moment the
 * user picks a destination, instead of waiting for the route to commit.
 */
export function SidebarContent({
  onAfterNavigate,
}: {
  onAfterNavigate?: () => void;
}) {
  return (
    <Stack sx={{ height: "100%", minHeight: 0 }}>
      <SidebarBrand />
      <NavLinkList onAfterNavigate={onAfterNavigate} />
      <SidebarUserProfile />
    </Stack>
  );
}

// ---------- Brand: fully static, never re-renders ---------------------------

const SidebarBrand = memo(function SidebarBrand() {
  return (
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ px: 3, py: 2.5 }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          bgcolor: colorPalette.primary.main,
          color: colorPalette.primary.contrastText,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <HomeIcon fontSize="small" />
      </Box>
      <Typography variant="h5" sx={{ letterSpacing: "-0.01em" }}>
        HostOp
      </Typography>
    </Stack>
  );
});

// ---------- Nav: isolated `usePathname()` subscription ----------------------
// Splitting this out means only THIS subtree re-renders on navigation; the
// brand above and the user profile below stay untouched.

const NavLinkList = memo(function NavLinkList({
  onAfterNavigate,
}: {
  /** Optional hook called once the navigation has been kicked off — used by
   *  the mobile drawer to close itself in the same tick as the click. */
  onAfterNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  // `pendingHref` is the link the user just clicked, set synchronously on
  // click so we can flip the active state in the same paint frame — long
  // before the new page's JS bundle finishes loading. We deliberately do NOT
  // wrap `router.push` in `startTransition` here: a transition would tell
  // React to keep the old page's UI mounted while loading, suppressing the
  // route's `loading.tsx` Suspense fallback. We want the opposite — the
  // page slot should swap to the loading skeleton instantly. So the active
  // state is "optimistic" via React state, but the navigation itself runs
  // as a normal urgent update so Next.js shows `loading.tsx`.
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // Clear pendingHref once the URL catches up. This is the natural "done"
  // signal regardless of whether the new page is fully data-loaded yet.
  useEffect(() => {
    if (pendingHref && pathname && pathname.startsWith(pendingHref)) {
      setPendingHref(null);
    }
  }, [pendingHref, pathname]);

  const navigate = useCallback(
    (href: string) => {
      if (href === pathname) {
        // Even when we don't actually push, let the caller close the
        // drawer — tapping the active link in the mobile drawer should
        // still dismiss it.
        onAfterNavigate?.();
        return;
      }
      setPendingHref(href);
      router.push(href);
      onAfterNavigate?.();
    },
    [pathname, router, onAfterNavigate],
  );

  // Optimistic active-href: prefer the just-clicked target over the current
  // URL. Once the navigation commits, pathname catches up and pendingHref is
  // cleared, so the two converge with no flicker.
  const activeHref = pendingHref ?? pathname;

  return (
    <Stack
      gap={0.25}
      sx={{ px: 1.5, py: 1.5, flex: 1, minHeight: 0, overflowY: "auto" }}
    >
      {PRIMARY_NAV.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={isActive(activeHref, item.href)}
          onNavigate={navigate}
        />
      ))}
    </Stack>
  );
});

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface NavLinkProps {
  item: NavItem;
  active: boolean;
  onNavigate: (href: string) => void;
}

/**
 * `active` is computed by the parent so memo can do shallow compare on a
 * boolean instead of recomputing per-link from a fresh `pathname` string.
 * Result: on navigation only the previously-active and newly-active links
 * re-render — the unchanged ones skip via `memo`.
 *
 * The wrapping element is still a real `<Link>` (so the `href` is in the
 * HTML for SEO, prefetching, right-click → "Open in new tab", and middle
 * click). The `onClick` only intercepts plain left-clicks so it can route
 * the navigation through `useTransition`, which flips the active state in
 * the same paint frame as the click.
 */
const NavLink = memo(function NavLink({
  item,
  active,
  onNavigate,
}: NavLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Let the browser handle "open in new tab" / "open in new window" gestures.
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onNavigate(item.href);
  };

  return (
    <Box
      component={Link}
      href={item.href}
      onClick={handleClick}
      aria-current={active ? "page" : undefined}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1.1,
        borderRadius: 2,
        fontSize: 14,
        fontWeight: 600,
        textDecoration: "none",
        transition: "background-color 120ms ease, color 120ms ease",
        color: active ? colorPalette.primary[700] : colorPalette.text.secondary,
        bgcolor: active ? colorPalette.primary[50] : "transparent",
        "&:hover": {
          bgcolor: active ? colorPalette.primary[50] : colorPalette.surface.canvas,
          color: active ? colorPalette.primary[700] : colorPalette.text.primary,
        },
      }}
    >
      <Box sx={{ display: "flex", color: "inherit" }}>{item.icon}</Box>
      <span>{item.label}</span>
    </Box>
  );
});

// ---------- User profile: only re-renders when the user object changes ------

const SidebarUserProfile = memo(function SidebarUserProfile() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.25}
      sx={{
        px: 2.5,
        py: 2,
        borderTop: `1px solid ${colorPalette.surface.divider}`,
      }}
    >
      <Avatar
        sx={{
          width: 36,
          height: 36,
          bgcolor: colorPalette.primary.main,
          color: colorPalette.primary.contrastText,
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        {user.initials}
      </Avatar>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            color: colorPalette.text.primary,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {user.displayName}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: colorPalette.text.secondary,
            display: "block",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {user.email}
        </Typography>
      </Box>
    </Stack>
  );
});
