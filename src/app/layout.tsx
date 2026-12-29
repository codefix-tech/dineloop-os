import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://dineloop.store").replace(/\/$/, "");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#064e3b",
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "DineLoop OS — Restaurant POS, QR Ordering & WhatsApp Retention",
    template: "%s | DineLoop OS",
  },
  description:
    "All-in-one cloud restaurant software for India: GST POS billing, Table QR ordering, Kitchen Display (KDS), live rider GPS delivery tracking, AI Menu Assistant & automated WhatsApp retention campaigns.",
  keywords: [
    "restaurant POS India",
    "QR menu ordering",
    "restaurant billing software",
    "GST POS billing",
    "WhatsApp restaurant marketing",
    "kitchen display system KDS",
    "cafe management software",
    "live delivery tracking restaurant",
    "DineLoop OS",
    "DineLoop OS India",
    "dineloop.store",
    "DineLoop restaurant software",
  ],
  authors: [{ name: "DineLoop OS", url: appUrl }],
  creator: "DineLoop OS",
  publisher: "DineLoop OS",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/icon", sizes: "96x96", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon",
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: appUrl,
    siteName: "DineLoop OS",
    title: "DineLoop OS — Smart Restaurant POS, QR Ordering & WhatsApp Retention",
    description:
      "Turn walk-in guests into repeat regulars with GST POS billing, QR table ordering, live rider GPS delivery tracking & AI-powered WhatsApp campaigns.",
  },
  twitter: {
    card: "summary_large_image",
    title: "DineLoop OS — Restaurant POS, QR Ordering & WhatsApp Retention",
    description:
      "Cloud POS, Table QR Ordering, KDS, live delivery tracking & automated WhatsApp retention for Indian restaurants & cafes.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
