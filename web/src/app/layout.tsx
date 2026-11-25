import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ImageLightbox } from "@/components/ImageLightbox";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DartsWM2027",
  description: "Das Darts-WM-Tippspiel für die Kollegenrunde",
  appleWebApp: { capable: true, title: "DartsWM2027", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0a0c10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} antialiased`}>
      <body>
        {children}
        <ImageLightbox />
      </body>
    </html>
  );
}
