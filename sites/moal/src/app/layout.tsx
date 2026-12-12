import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { brand } from "@/brand";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(brand.nettadresse),
  title: "moal – launch your fund (demo)",
  description: "moal is a design demo of an investing platform where Guides share portfolios and followers copy their trades.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d0d0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>{children}</body>
    </html>
  );
}
