import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Courier_Prime, Inter } from "next/font/google";
import AppShell from "@/components/AppShell";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["600", "700", "800"] });
const courier = Courier_Prime({ variable: "--font-courier", subsets: ["latin"], weight: ["700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Stamped · Count the countries you've been to", template: "%s · Stamped" },
  description: "Tap a map, tick a list or swipe through cards to count the countries, islands, US states and Canadian provinces you've visited. Free, no sign-up needed.",
  applicationName: "Stamped",
  openGraph: { type: "website", siteName: "Stamped", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Stamped", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1e6" },
    { media: "(prefers-color-scheme: dark)", color: "#12151f" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${barlow.variable} ${courier.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
