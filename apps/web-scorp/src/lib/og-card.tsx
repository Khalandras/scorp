import { ImageResponse } from "next/og";
import { brand } from "@/content/brand";
import { OG_BRAND, OG_SIZE } from "@/lib/og-assets";
import {
  SCORP_SEAL_AXIS_H,
  SCORP_SEAL_AXIS_V,
  SCORP_SEAL_DIAMOND_PATH,
  SCORP_SEAL_OG_OPACITY,
  SCORP_SEAL_RING,
  SCORP_SEAL_VIEWBOX,
} from "@/lib/scorp-seal-mark";

const { bg, gold, goldDim, text, muted } = OG_BRAND;

export async function renderScorpOgCard() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `linear-gradient(145deg, ${bg} 0%, #0e1014 42%, ${bg} 100%)`,
          overflow: "hidden",
        }}
      >
        <svg
          width="1200"
          height="630"
          viewBox="0 0 400 400"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, opacity: 0.35 }}
        >
          <path d="M0 120 Q80 60 200 100 T400 80" fill="none" stroke="#2e3238" strokeWidth="0.8" />
          <path d="M0 220 Q120 180 240 240 T400 200" fill="none" stroke="#3a3f48" strokeWidth="0.6" />
        </svg>
        <div
          style={{
            position: "absolute",
            top: -120,
            left: -80,
            width: 520,
            height: 520,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(201,162,39,0.18) 0%, transparent 68%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -80,
            right: -40,
            width: 400,
            height: 400,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(201,162,39,0.08) 0%, transparent 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 48,
            left: 48,
            right: 48,
            bottom: 48,
            border: "1px solid rgba(201,162,39,0.28)",
            borderRadius: 6,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 72,
            top: 96,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            fontFamily: "Georgia, serif",
            fontSize: 140,
            lineHeight: 0.9,
            color: "rgba(242,239,232,0.045)",
            letterSpacing: -4,
          }}
        >
          <span>SCORP</span>
          <span style={{ color: "rgba(201,162,39,0.06)", marginTop: -8 }}>CORP</span>
        </div>
        <svg
          width="200"
          height="200"
          viewBox={SCORP_SEAL_VIEWBOX}
          style={{ position: "absolute", right: 120, top: 200, opacity: SCORP_SEAL_OG_OPACITY }}
        >
          <circle
            cx={SCORP_SEAL_RING.cx}
            cy={SCORP_SEAL_RING.cy}
            r={SCORP_SEAL_RING.r}
            stroke={gold}
            strokeWidth={SCORP_SEAL_RING.strokeWidth}
            fill="none"
          />
          <path d={SCORP_SEAL_DIAMOND_PATH} stroke={gold} strokeWidth="0.5" fill="none" />
          <line
            x1={SCORP_SEAL_AXIS_V.x1}
            y1={SCORP_SEAL_AXIS_V.y1}
            x2={SCORP_SEAL_AXIS_V.x2}
            y2={SCORP_SEAL_AXIS_V.y2}
            stroke={muted}
            strokeWidth={SCORP_SEAL_AXIS_V.strokeWidth}
          />
          <line
            x1={SCORP_SEAL_AXIS_H.x1}
            y1={SCORP_SEAL_AXIS_H.y1}
            x2={SCORP_SEAL_AXIS_H.x2}
            y2={SCORP_SEAL_AXIS_H.y2}
            stroke={goldDim}
            strokeWidth={SCORP_SEAL_AXIS_H.strokeWidth}
          />
        </svg>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 96px",
            zIndex: 1,
            maxWidth: 820,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 48, height: 1, background: gold, opacity: 0.6 }} />
            <p
              style={{
                fontFamily: "Helvetica, Arial, sans-serif",
                fontSize: 22,
                letterSpacing: 10,
                textTransform: "uppercase",
                color: gold,
                margin: 0,
              }}
            >
              Sinclair Corporation
            </p>
          </div>
          <p
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 96,
              fontWeight: 600,
              color: text,
              margin: "28px 0 0",
              lineHeight: 1.05,
            }}
          >
            {brand.shortName}
          </p>
          <p
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 36,
              fontStyle: "italic",
              color: goldDim,
              margin: "16px 0 0",
            }}
          >
            Maître Zachary Sinclair
          </p>
          <p
            style={{
              fontFamily: "Helvetica, Arial, sans-serif",
              fontSize: 26,
              color: muted,
              margin: "32px 0 0",
              lineHeight: 1.45,
              maxWidth: 640,
            }}
          >
            Los Santos · Legal, Inquiry, Strategy
          </p>
        </div>
        <p
          style={{
            position: "absolute",
            bottom: 56,
            left: 96,
            fontFamily: "Helvetica, Arial, sans-serif",
            fontSize: 18,
            color: "rgba(154,149,140,0.75)",
            margin: 0,
            letterSpacing: 2,
          }}
        >
          {brand.siteHost}
        </p>
      </div>
    ),
    { ...OG_SIZE },
  );
}
