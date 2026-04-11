import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 7,
          background: "linear-gradient(135deg, #f3a33c 0%, #e16c0e 100%)",
          display: "flex",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <svg
          viewBox="0 0 100 100"
          width="32"
          height="32"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {/* Fork — 3 tines */}
          <rect x="28" y="18" width="5" height="21" rx="2.5" fill="white" />
          <rect x="35" y="18" width="5" height="21" rx="2.5" fill="white" />
          <rect x="42" y="18" width="5" height="21" rx="2.5" fill="white" />
          {/* Fork — handle */}
          <rect x="33" y="37" width="9" height="28" rx="4.5" fill="white" />
          {/* Knife */}
          <path
            d="M57 18 C57 18 66 22 66 36 L66 78 Q66 82 61.5 82 Q57 82 57 78 Z"
            fill="white"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
