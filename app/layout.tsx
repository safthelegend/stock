import { FOOD_SYMBOLS } from "@/lib/stb/foods";
import { THEME_BOOT_SCRIPT } from "@/lib/stb/theme";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://stocktheblock.com"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.png", type: "image/png", sizes: "96x96" },
    ],
    apple: [{ url: "/assets/apple-touch-icon.png?v=2", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

/* <html>/<body> attributes are set per page before first paint (PageSetup's
   inline script), hence suppressHydrationWarning. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint, so switching modes never
            flashes the default palette (same script the old pages inlined). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <svg
          style={{ display: "none" }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: FOOD_SYMBOLS }}
        />
        {children}
      </body>
    </html>
  );
}
