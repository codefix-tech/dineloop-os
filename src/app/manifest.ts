import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DineLoop OS — Restaurant POS & Retention",
    short_name: "DineLoop",
    description:
      "Smart cloud POS billing, Table QR ordering, Kitchen Display (KDS), live delivery tracking & WhatsApp guest retention.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    lang: "en-IN",
  };
}
