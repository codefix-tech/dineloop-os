import type { Metadata, Viewport } from "next";
import "./globals.css";

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://dineloop.store").replace(/\/$/, "");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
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
  ],
  authors: [{ name: "DineLoop OS", url: appUrl }],
  creator: "DineLoop OS",
  publisher: "DineLoop OS",
  alternates: {
    canonical: "/",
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
    <html lang="en-IN">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
