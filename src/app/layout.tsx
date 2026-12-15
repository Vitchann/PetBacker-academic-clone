import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/backend/auth";
import { appUrl } from "@/backend/url";
import { ToastProvider } from "@/frontend/components/overlays";
import { BottomNav, SiteFooter, SiteHeader } from "@/frontend/components/shell";
import "./globals.css";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(appUrl()),
    title: { default: "PetBacker academic prototype", template: "%s | PetBacker academic prototype" },
    description: "A student prototype of a pet care marketplace: find a Backer, request a service, compare quotations and book.",
    robots: { index: false },
  };
}
export const viewport: Viewport = { themeColor: "#7959ad", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
          Skip to content
        </a>
        <ToastProvider>
          <SiteHeader signedIn={Boolean(user)} />
          <main id="main" className="min-h-[60vh]">
            {children}
          </main>
          <SiteFooter />
          <BottomNav />
        </ToastProvider>
      </body>
    </html>
  );
}
