import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { brand } from "@/brand";
import "./globals.css";

// Tre skrifter, alle lagret lokalt (OFL-lisens i src/app/fonter/). Se DESIGN.md, «Skrift».
const visning = localFont({
  src: [
    { path: "./fonter/big-shoulders-display-latin-600-normal.woff2", weight: "600" },
    { path: "./fonter/big-shoulders-display-latin-800-normal.woff2", weight: "800" },
  ],
  variable: "--f-visning",
  display: "swap",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

const tekst = localFont({
  src: [
    { path: "./fonter/big-shoulders-text-latin-400-normal.woff2", weight: "400" },
    { path: "./fonter/big-shoulders-text-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--f-tekst",
  display: "swap",
  fallback: ["Arial Narrow", "system-ui", "sans-serif"],
});

const mono = localFont({
  src: [
    { path: "./fonter/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "./fonter/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--f-mono",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(brand.nettadresse),
  title: "Glød – kullgrill i svart stål (demo)",
  description:
    "Glød er et demomerke: en kullgrill i svart stål på tre ben av ask. Siden varmes opp fra kaldt kull til hvit glød mens du ruller.",
  openGraph: {
    title: "Glød – kullgrill i svart stål",
    description: "En trommel av stål på tre ben av ask. Demomerke.",
    images: ["/bilder/hytte-1400.webp"],
    locale: "nb_NO",
    type: "website",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e0c0b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nb" className={`${visning.variable} ${tekst.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
