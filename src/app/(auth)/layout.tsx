import { type ReactNode } from "react";

/**
 * Auth section layout. The actual two-column scaffold lives in
 * `AuthSplitLayout` and is composed inside each page so the page can pass
 * `title` / `subtitle` / `footer` slots.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
