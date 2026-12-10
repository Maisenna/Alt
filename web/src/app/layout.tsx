import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { brand } from "@/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: `${brand.name} – ${brand.tagline.toLowerCase()}`,
  description:
    "droned samler Remote ID, DJI DroneID, kamera og mikrofon i ett kart med varsler. Bare deteksjon og varsling, aldri jamming.",
  openGraph: {
    title: `${brand.name} – ${brand.tagline.toLowerCase()}`,
    description: "Ett kart for Remote ID, DJI DroneID, kamera og mikrofon. Bare deteksjon og varsling.",
    locale: "nb_NO",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nb" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        {/* Skjuler innhold som skal tones inn bare når JavaScript kjører. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
