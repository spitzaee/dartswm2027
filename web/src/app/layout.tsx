import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ImageLightbox } from "@/components/ImageLightbox";
import { THEME, THEME_COLOR } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DartsWM2027",
  description: "Das Darts-WM-Tippspiel für die Kollegenrunde",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "DartsWM2027", statusBarStyle: THEME === "mint" ? "default" : "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" data-theme={THEME} className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body>
        {children}
        <ImageLightbox />
      </body>
    </html>
  );
}
