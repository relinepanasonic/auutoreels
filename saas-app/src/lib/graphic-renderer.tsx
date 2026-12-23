import React from "react";
import { ImageResponse } from "next/og";
import type { BrandKitJson, GraphicSlideSpec } from "@/lib/studio-types";

function parseHex(hex: string): [number, number, number] {
  const clean = (hex || "").replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length !== 6) return [15, 23, 42];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function getLum(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function darken(hex: string, factor = 0.62): string {
  const [r, g, b] = parseHex(hex);
  const f = (n: number) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, "0");
  return `#${f(r)}${f(g)}${f(b)}`;
}

function resolveGraphicPalette(bk?: BrandKitJson) {
  const primary = bk?.colors?.primary || "#FBFBFD";
  const gold = bk?.colors?.gold || "#14B1FF";
  const accent = bk?.colors?.accent || "#F59E0B";
  const bgDark = bk?.colors?.bgDark || "#0F172A";

  const isLight = getLum(primary) > 0.62 || getLum(bgDark) > 0.62;
  if (isLight) {
    const canvas60 = getLum(primary) > 0.62 ? primary : bgDark;
    const brand30 = getLum(primary) > 0.62 ? gold : primary;
    const brand30Deep = getLum(brand30) > 0.25 ? darken(brand30, 0.58) : brand30;
    const accent10 = getLum(accent) < 0.45 ? "#FACC15" : accent;
    return {
      isLight: true,
      canvas60,
      brand30,
      brand30Deep,
      accent10,
      ink: "#0F172A",
      inkMuted: "#475569",
      cardBg: "#FFFFFF",
      borderSubtle: "rgba(15, 23, 42, 0.10)",
    };
  }

  return {
    isLight: false,
    canvas60: bgDark,
    brand30: primary,
    brand30Deep: darken(primary, 0.65),
    accent10: gold,
    ink: "#FFFFFF",
    inkMuted: "#CBD5E1",
    cardBg: "#111C2E",
    borderSubtle: "rgba(255, 255, 255, 0.12)",
  };
}

/**
 * Renders a crisp 1080x1350 (Instagram 4:5 Portrait) PNG buffer using Next.js built-in ImageResponse
 * styled strictly with the workspace's 60-30-10 Brand Identity! (Rp0 render cost, <0.4s per slide).
 */
export async function renderGraphicSlidePng(opts: {
  slide: GraphicSlideSpec;
  totalSlides: number;
  brandKit?: BrandKitJson;
  brandName: string;
  handle: string;
  pillar: string;
}): Promise<Buffer> {
  const { slide, totalSlides, brandKit, brandName, handle, pillar } = opts;
  const pal = resolveGraphicPalette(brandKit);
  const watermark = (brandKit?.watermarkText || handle.replace(/^@/, "") || brandName).toUpperCase();
  const isCover = slide.role === "cover" || slide.slideNumber === 1;
  const isCta = slide.role === "cta" || (totalSlides > 1 && slide.slideNumber === totalSlides);

  const img = new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1350px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: isCta ? pal.brand30Deep : pal.canvas60,
          color: isCta ? "#FFFFFF" : pal.ink,
          fontFamily: "sans-serif",
          position: "relative",
          padding: "56px 64px",
        }}
      >
        {/* Top 30% Brand Accent Bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "18px",
            display: "flex",
            background: `linear-gradient(90deg, ${pal.brand30} 0%, ${pal.brand30} 82%, ${pal.accent10} 100%)`,
          }}
        />

        {/* Header: Pillar Badge + Brand Handle Watermark */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 24px",
              borderRadius: "999px",
              backgroundColor: isCta ? "rgba(255,255,255,0.16)" : pal.cardBg,
              border: `3px solid ${isCta ? "rgba(255,255,255,0.35)" : pal.brand30}`,
            }}
          >
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "999px",
                backgroundColor: pal.accent10,
              }}
            />
            <span
              style={{
                fontSize: "22px",
                fontWeight: 800,
                letterSpacing: "2px",
                color: isCta ? "#FFFFFF" : pal.brand30Deep,
              }}
            >
              {(slide.eyebrow || pillar || "INSIGHT").toUpperCase().slice(0, 28)}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 24px",
              borderRadius: "999px",
              backgroundColor: isCta ? pal.accent10 : pal.brand30,
            }}
          >
            <span
              style={{
                fontSize: "20px",
                fontWeight: 900,
                letterSpacing: "1.5px",
                color: isCta ? "#0F172A" : "#FFFFFF",
              }}
            >
              {watermark.slice(0, 24)}
            </span>
          </div>
        </div>

        {/* Center Hero Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            padding: "32px 0",
            gap: "28px",
          }}
        >
          {isCover ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: pal.cardBg,
                borderRadius: "36px",
                border: `4px solid ${pal.brand30}`,
                overflow: "hidden",
                boxShadow: "0 24px 60px rgba(15, 23, 42, 0.14)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: pal.brand30,
                  padding: "44px 48px",
                  gap: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignSelf: "flex-start",
                    padding: "8px 22px",
                    borderRadius: "999px",
                    backgroundColor: pal.accent10,
                    color: "#0F172A",
                    fontSize: "22px",
                    fontWeight: 900,
                    letterSpacing: "1.5px",
                  }}
                >
                  {totalSlides > 1 ? `SLIDE 1 / ${totalSlides} • WAJIB SIMPAN` : "INSIGHT PENTING"}
                </div>
                <div
                  style={{
                    fontSize: "66px",
                    fontWeight: 900,
                    lineHeight: 1.12,
                    color: "#FFFFFF",
                  }}
                >
                  {slide.headline}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "44px 48px",
                  gap: "22px",
                }}
              >
                <div
                  style={{
                    width: "120px",
                    height: "10px",
                    borderRadius: "999px",
                    backgroundColor: pal.accent10,
                  }}
                />
                <div
                  style={{
                    fontSize: "34px",
                    fontWeight: 600,
                    lineHeight: 1.4,
                    color: pal.inkMuted,
                  }}
                >
                  {slide.body}
                </div>
              </div>
            </div>
          ) : isCta ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: "32px",
                padding: "48px 36px",
                borderRadius: "36px",
                backgroundColor: "rgba(255,255,255,0.10)",
                border: "3px solid rgba(255,255,255,0.28)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  padding: "12px 28px",
                  borderRadius: "999px",
                  backgroundColor: pal.accent10,
                  color: "#0F172A",
                  fontSize: "24px",
                  fontWeight: 900,
                  letterSpacing: "2px",
                }}
              >
                LANGKAH SELANJUTNYA
              </div>
              <div
                style={{
                  fontSize: "64px",
                  fontWeight: 900,
                  lineHeight: 1.14,
                  color: "#FFFFFF",
                }}
              >
                {slide.headline}
              </div>
              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 600,
                  lineHeight: 1.42,
                  color: "rgba(255,255,255,0.90)",
                }}
              >
                {slide.body}
              </div>
              <div
                style={{
                  display: "flex",
                  padding: "24px 48px",
                  borderRadius: "999px",
                  backgroundColor: pal.accent10,
                  color: "#0F172A",
                  fontSize: "30px",
                  fontWeight: 900,
                  marginTop: "12px",
                }}
              >
                {slide.footerCta || brandKit?.defaultCta || `FOLLOW ${handle.toUpperCase()}`}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "28px",
                backgroundColor: pal.cardBg,
                borderRadius: "36px",
                border: `4px solid ${pal.brand30}`,
                padding: "48px",
                boxShadow: "0 20px 50px rgba(15, 23, 42, 0.12)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "76px",
                    height: "76px",
                    borderRadius: "22px",
                    backgroundColor: pal.brand30,
                    color: "#FFFFFF",
                    fontSize: "38px",
                    fontWeight: 900,
                  }}
                >
                  {String(slide.slideNumber).padStart(2, "0")}
                </div>
                <div
                  style={{
                    fontSize: "50px",
                    fontWeight: 900,
                    lineHeight: 1.15,
                    color: pal.ink,
                    flex: 1,
                  }}
                >
                  {slide.headline}
                </div>
              </div>

              {slide.statValue && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    padding: "28px 34px",
                    borderRadius: "24px",
                    backgroundColor: pal.brand30,
                    gap: "6px",
                  }}
                >
                  <div style={{ fontSize: "74px", fontWeight: 900, color: pal.accent10 }}>
                    {slide.statValue}
                  </div>
                  <div style={{ fontSize: "26px", fontWeight: 700, color: "#FFFFFF" }}>
                    {slide.statLabel || slide.body}
                  </div>
                </div>
              )}

              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 600,
                  lineHeight: 1.42,
                  color: pal.inkMuted,
                }}
              >
                {slide.body}
              </div>

              {slide.bullets && slide.bullets.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "6px" }}>
                  {slide.bullets.slice(0, 4).map((b, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "18px",
                        padding: "18px 24px",
                        borderRadius: "18px",
                        backgroundColor: pal.isLight ? "#F1F5F9" : "rgba(255,255,255,0.06)",
                        borderLeft: `8px solid ${i === 0 ? pal.accent10 : pal.brand30}`,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "26px",
                          fontWeight: 900,
                          color: pal.brand30Deep,
                        }}
                      >
                        ✓
                      </span>
                      <span
                        style={{
                          fontSize: "27px",
                          fontWeight: 700,
                          color: pal.ink,
                        }}
                      >
                        {b}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer: Slide Progress Dots + Swipe Cue */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            paddingTop: "16px",
            borderTop: `2px solid ${isCta ? "rgba(255,255,255,0.22)" : pal.borderSubtle}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const active = idx + 1 === slide.slideNumber;
              return (
                <div
                  key={idx}
                  style={{
                    width: active ? "44px" : "14px",
                    height: "14px",
                    borderRadius: "999px",
                    backgroundColor: active
                      ? isCta
                        ? pal.accent10
                        : pal.brand30
                      : isCta
                      ? "rgba(255,255,255,0.32)"
                      : "rgba(15,23,42,0.18)",
                  }}
                />
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "24px",
              fontWeight: 800,
              color: isCta ? pal.accent10 : pal.brand30Deep,
            }}
          >
            {totalSlides > 1 && slide.slideNumber < totalSlides
              ? `GESER KE KANAN → (${slide.slideNumber}/${totalSlides})`
              : `${handle} • SIMPAN & SHARE`}
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
    }
  );

  const ab = await img.arrayBuffer();
  return Buffer.from(ab);
}
