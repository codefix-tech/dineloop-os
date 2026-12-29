import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DineLoop OS — Restaurant POS & Retention",
    short_name: "DineLoop",
    description:
      "Smart cloud POS billing, Table QR ordering, Kitchen Display (KDS), live delivery tracking & WhatsApp guest retention.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#064e3b",
    lang: "en-IN",
    icons: [
      {
        src: "/icon",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
