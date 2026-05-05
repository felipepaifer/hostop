import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/composedComponents/AppProviders";

export const metadata: Metadata = {
  title: "HostOp",
  description: "Multi-tenant short-term rental analytics dashboard.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
