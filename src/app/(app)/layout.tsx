import { type ReactNode } from "react";
import { AppShell } from "@/composedComponents/AppShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
