import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

export const alt = "HH Goa 2026 Frame Generator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  const C = BRAND.colors;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: C.green,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: `radial-gradient(circle at 18% 15%, ${C.yellow}26, transparent 55%)`,
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 96,
            fontWeight: 700,
            color: C.yellow,
            letterSpacing: -2,
          }}
        >
          HACKER HOUSE
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 96,
            fontWeight: 700,
            color: C.yellow,
            letterSpacing: -2,
            marginTop: -12,
          }}
        >
          GOA
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            padding: "10px 28px",
            borderRadius: 999,
            border: `3px solid ${C.yellow}`,
            fontSize: 28,
            color: C.cream,
            letterSpacing: 4,
          }}
        >
          2026 FRAME GENERATOR · #FrameInGoa
        </div>
      </div>
    ),
    { ...size }
  );
}
