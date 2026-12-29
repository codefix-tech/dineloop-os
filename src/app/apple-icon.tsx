import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#064E3B",
          borderRadius: "40px",
        }}
      >
        <svg width="132" height="132" viewBox="0 0 64 64" fill="none">
          <path
            d="M44.5 24.5A15 15 0 1 0 47 32"
            stroke="#FFFFFF"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M40.5 25.5H46.5V19.5"
            stroke="#F59E0B"
            strokeWidth="4.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
