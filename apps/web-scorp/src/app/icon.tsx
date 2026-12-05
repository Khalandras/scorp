import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0c",
          borderRadius: 6,
          border: "1px solid #c9a227",
          color: "#c9a227",
          fontSize: 14,
          fontWeight: 600,
          fontFamily: "Georgia, serif",
        }}
      >
        S
      </div>
    ),
    { ...size },
  );
}
