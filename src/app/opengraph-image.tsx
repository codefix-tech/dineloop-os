import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "DineLoop OS — Restaurant POS, QR Ordering & WhatsApp Retention";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background:
            "linear-gradient(135deg, #312e81 0%, #4f46e5 45%, #7c3aed 72%, #f97316 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "24px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            opacity: 0.9,
          }}
        >
          DineLoop OS
        </div>
        <div
          style={{
            marginTop: "24px",
            fontSize: "62px",
            fontWeight: 800,
            lineHeight: 1.08,
            maxWidth: "960px",
          }}
        >
          Smart Restaurant POS, QR Ordering &amp; WhatsApp Retention
        </div>
        <div
          style={{
            marginTop: "24px",
            fontSize: "28px",
            opacity: 0.9,
            maxWidth: "900px",
          }}
        >
          GST Billing • Kitchen Display (KDS) • Live Rider GPS • AI Menu Assistant
        </div>
      </div>
    ),
    { ...size },
  );
}
