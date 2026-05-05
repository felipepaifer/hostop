import { PageLoadingSkeleton } from "@/composedComponents/PageLoadingSkeleton";

/**
 * Shared loading UI for every authenticated route under `(app)/`.
 *
 * Next.js wraps each page in a Suspense boundary whose fallback is this
 * file, so the moment a navigation starts we swap the page slot for the
 * skeleton — the sidebar / topbar (which live in the persistent layout)
 * stay mounted and interactive. A page can override this with its own
 * `loading.tsx` next to its `page.tsx` if it wants a tailored shape.
 */
export default function AppLoading() {
  return <PageLoadingSkeleton />;
}
