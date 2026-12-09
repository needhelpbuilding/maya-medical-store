import type { Metadata, Viewport } from "next";
import "@/styles/maya-theme.css";
import "./globals.css";
import { brandFontVariables } from "@/theme/fonts";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://medical.mayahospital.care";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Maya Medical Store | Price list, stock and pharmacists",
  description:
    "Maya Medical Store at Maya Hospital, Lakhimpur Kheri: medicine price list (PTR and PTC), weekly stock and registered pharmacist details, disclosed under the UPFSDA self-disclosure direction.",
  icons: { icon: "/brand/favicon.png", apple: "/brand/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#123f7a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={brandFontVariables} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
