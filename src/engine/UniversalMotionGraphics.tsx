import React from 'react';
import {
  AbsoluteFill,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { cinzel, jakarta, oswald, playfair } from '../brand/theme';
import { FloatingParticles } from '../components/MotionPrimitives';
import { BeatSpec, BrandKit, SceneSpec } from './types';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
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

function getLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function darkenHex(hex: string, factor = 0.65): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r * factor)}${toHex(g * factor)}${toHex(b * factor)}`;
}

function brightenHex(hex: string, mixWhite = 0.28): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r + (255 - r) * mixWhite)}${toHex(g + (255 - g) * mixWhite)}${toHex(b + (255 - b) * mixWhite)}`;
}

function hexToGlowRgba(hex: string, alpha = 0.26): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface BrandPalette603010 {
  isLight: boolean;
  canvas60: string;
  brand30: string;
  brand30Deep: string;
  brand30Soft: string;
  accent10: string;
  accent10Bright: string;
  danger: string;
  ink: string;
  inkMuted: string;
  cardBg: string;
  cardShadow: string;
  gridStroke: string;
  halftone: boolean;
}

/**
 * True 60-30-10 Brand Identity Resolver:
 * - When user picks a LIGHT 60% Base color (e.g. White #fbfefd + Blue #14b1ff + Yellow #b07903):
 *   60% Clean Bright White Canvas | 30% Bold Brand Blue Cards/Banners/Headers | 10% High-Energy Yellow Highlights/CTA
 * - When user picks a DARK 60% Base color (e.g. Navy #0F172A + Emerald #10B981 + Gold #F5B82E):
 *   60% Deep Studio Dark Canvas | 30% Brand Primary Glow/Accents | 10% Gold Pop Highlights
 */
export function resolveBrandPalette(brand: BrandKit): BrandPalette603010 {
  const preset = brand.stylePreset || 'dark-studio';
  const primaryHex = brand.colors.primary || '#10B981';
  const goldHex = brand.colors.gold || '#F5B82E';
  const accentHex = brand.colors.accent || '#F97316';
  const bgHex = brand.colors.bgDark || '#0F172A';

  const primaryIsLight = getLuminance(primaryHex) > 0.62;
  const bgIsLight = getLuminance(bgHex) > 0.62;
  const presetForcesLight =
    preset === 'clean-white' || preset === 'cartoon-comic' || preset === 'paper-cutout';

  const isLight = primaryIsLight || bgIsLight || presetForcesLight;

  if (isLight) {
    const canvas60 = primaryIsLight
      ? primaryHex
      : bgIsLight
      ? bgHex
      : preset === 'cartoon-comic'
      ? '#FFFBEB'
      : preset === 'paper-cutout'
      ? '#F5EFE6'
      : '#FBFBFD';

    // When primary is white (60% canvas), slot 2 (gold) is the 30% Brand color (e.g. Blue #14b1ff)
    // and slot 3 (accent) is the 10% Pop Accent (e.g. Yellow/Amber #b07903 -> boosted bright gold #FACC15 on dark pills)
    const brand30 = primaryIsLight ? goldHex : primaryHex;
    const brand30Deep = getLuminance(brand30) > 0.25 ? darkenHex(brand30, 0.58) : brand30;
    const accent10 = accentHex;
    // Ensure yellow/amber accents pop vividly on dark/blue backgrounds
    const accentLum = getLuminance(accent10);
    const accent10Bright = accentLum < 0.45 ? '#FACC15' : brightenHex(accent10, 0.2);

    return {
      isLight: true,
      canvas60,
      brand30,
      brand30Deep,
      brand30Soft: hexToGlowRgba(brand30, 0.12),
      accent10,
      accent10Bright,
      danger: brand.colors.danger || '#EF4444',
      ink: '#0F172A',
      inkMuted: '#475569',
      cardBg: '#FFFFFF',
      cardShadow: `0 22px 52px ${hexToGlowRgba(brand30Deep, 0.18)}, 0 6px 16px rgba(15,23,42,0.08)`,
      gridStroke: hexToGlowRgba(brand30, 0.11),
      halftone: preset === 'cartoon-comic',
    };
  }

  // Dark 60-30-10 Studio Mode
  const brand30 = primaryHex;
  const accent10 = goldHex;
  return {
    isLight: false,
    canvas60: bgHex,
    brand30,
    brand30Deep: darkenHex(brand30, 0.6),
    brand30Soft: hexToGlowRgba(brand30, 0.16),
    accent10,
    accent10Bright: brightenHex(accent10, 0.18),
    danger: brand.colors.danger || '#EF4444',
    ink: '#FFFFFF',
    inkMuted: '#CBD5E1',
    cardBg: 'rgba(11, 20, 32, 0.92)',
    cardShadow: '0 20px 46px rgba(0, 0, 0, 0.55)',
    gridStroke: 'rgba(148, 163, 184, 0.095)',
    halftone: false,
  };
}

function resolveToneColor(palette: BrandPalette603010, tone?: SceneSpec['tone']): string {
  switch (tone) {
    case 'danger':
      return palette.danger;
    case 'accent':
      return palette.isLight ? palette.accent10 : palette.accent10Bright;
    case 'gold':
      return palette.brand30;
    case 'info':
      return palette.brand30;
    case 'primary':
    default:
      return palette.brand30;
  }
}

function getSceneSubtext(scene: SceneSpec): string {
  return (scene.subline || scene.sub || '').trim();
}

/** Synthesize crisp card items if Claude omitted `items` in compact JSON */
function synthesizeItems(scene: SceneSpec, fallbackIcons: string[]): Array<{ icon: string; title: string; subtitle?: string }> {
  if (scene.items && scene.items.length > 0) {
    return scene.items.map((it, idx) => ({
      icon: it.icon || fallbackIcons[idx % fallbackIcons.length],
      title: it.title,
      subtitle: it.subtitle,
    }));
  }
  const sub = getSceneSubtext(scene);
  if (!sub) return [];
  const parts = sub
    .split(/[•|?—]+|(?:\s+&\s+)|(?:,\s+)/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 3);
  if (parts.length <= 1) {
    return [{ icon: fallbackIcons[0], title: sub }];
  }
  return parts.map((p, idx) => ({
    icon: fallbackIcons[idx % fallbackIcons.length],
    title: p,
  }));
}

const StudioHostLayer: React.FC<{
  hostVideo: string;
  frame: number;
  durationFrames: number;
  palette: BrandPalette603010;
}> = ({ hostVideo, frame, durationFrames, palette }) => {
  const scale = interpolate(frame, [0, Math.max(1, durationFrames)], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{ backgroundColor: palette.canvas60, overflow: 'hidden' }}>
      <Loop durationInFrames={180}>
        <OffthreadVideo
          src={staticFile(hostVideo)}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale})`,
          }}
        />
      </Loop>
      <AbsoluteFill
        style={{
          background: palette.isLight
            ? `linear-gradient(180deg, ${hexToGlowRgba(palette.brand30Deep, 0.55)} 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 68%, ${hexToGlowRgba(palette.brand30Deep, 0.78)} 100%)`
            : 'linear-gradient(180deg, rgba(6,10,16,0.72) 0%, rgba(6,10,16,0.0) 24%, rgba(6,10,16,0.0) 68%, rgba(6,10,16,0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const BrandStudioCanvas: React.FC<{
  palette: BrandPalette603010;
  frame: number;
  accentColor: string;
}> = ({ palette, frame, accentColor }) => {
  const driftY = (frame * 0.55) % 72;
  const driftX = (frame * 0.22) % 72;
  const waveShift = Math.sin(frame * 0.04) * 26;
  const pulse = 1 + Math.sin(frame * 0.07) * 0.06;

  if (palette.isLight) {
    // 60% Crisp Bright White Canvas + 30% Electric Blue Editorial Geometry + 10% Yellow Pop Accents
    return (
      <AbsoluteFill style={{ backgroundColor: palette.canvas60, overflow: 'hidden' }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920">
          <defs>
            <linearGradient id="topBlueWave" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.brand30} stopOpacity="0.22" />
              <stop offset="100%" stopColor={palette.brand30Deep} stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="bottomBlueBand" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.brand30} stopOpacity="0.96" />
              <stop offset="100%" stopColor={palette.brand30Deep} stopOpacity="0.98" />
            </linearGradient>
            <radialGradient id="softBlueAura" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stopColor={palette.brand30} stopOpacity="0.14" />
              <stop offset="100%" stopColor={palette.canvas60} stopOpacity="0" />
            </radialGradient>
            <pattern
              id="lightStudioGrid"
              width="72"
              height="72"
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${driftX}, ${driftY})`}
            >
              <circle cx="12" cy="12" r="2.6" fill={palette.gridStroke} />
            </pattern>
          </defs>

          {/* 60% Clean White Base + Subtle Dot Matrix */}
          <rect width="1080" height="1920" fill={palette.canvas60} />
          <ellipse cx="540" cy="760" rx={620 * pulse} ry={620 * pulse} fill="url(#softBlueAura)" />
          <rect width="1080" height="1920" fill="url(#lightStudioGrid)" />

          {/* 30% Brand Blue Sweeping Editorial Wave (Top) */}
          <path
            d={`M 0 0 L 1080 0 L 1080 ${290 + waveShift} Q 540 ${380 - waveShift} 0 ${260 + waveShift * 0.6} Z`}
            fill="url(#topBlueWave)"
          />

          {/* 30% Brand Blue Crisp Bottom Anchor Ribbon (gives strong 30% blue visual weight!) */}
          <path
            d={`M 0 ${1600 - waveShift * 0.5} Q 540 ${1520 + waveShift * 0.6} 1080 ${1610 - waveShift * 0.4} L 1080 1920 L 0 1920 Z`}
            fill="url(#bottomBlueBand)"
          />
          {/* Thin 10% Yellow Accent Trim Line along bottom wave */}
          <path
            d={`M 0 ${1596 - waveShift * 0.5} Q 540 ${1516 + waveShift * 0.6} 1080 ${1606 - waveShift * 0.4}`}
            fill="none"
            stroke={palette.accent10Bright}
            strokeWidth="8"
          />

          {/* Geometric Decorative Brand Rings (30% Blue + 10% Yellow) */}
          <circle
            cx="118"
            cy={370 + Math.sin(frame * 0.05) * 14}
            r="56"
            fill="none"
            stroke={palette.brand30}
            strokeWidth="6"
            opacity="0.28"
          />
          <circle
            cx="962"
            cy={430 + Math.cos(frame * 0.045) * 16}
            r="34"
            fill={palette.accent10Bright}
            opacity="0.88"
          />
          <circle
            cx="950"
            cy={1380 + Math.sin(frame * 0.055) * 14}
            r="68"
            fill={palette.brand30}
            opacity="0.16"
          />
          <rect
            x="84"
            y={1320 + Math.cos(frame * 0.05) * 12}
            width="42"
            height="42"
            rx="12"
            transform={`rotate(${15 + frame * 0.4} 105 ${1341 + Math.cos(frame * 0.05) * 12})`}
            fill={palette.accent10Bright}
            opacity="0.82"
          />
        </svg>
      </AbsoluteFill>
    );
  }

  // Dark Studio Canvas
  return (
    <AbsoluteFill style={{ backgroundColor: palette.canvas60, overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="univGlow" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor={hexToGlowRgba(accentColor, 0.28)} />
            <stop offset="100%" stopColor="rgba(7,12,20,0)" />
          </radialGradient>
          <pattern
            id="univGrid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${driftX}, ${driftY})`}
          >
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke={palette.gridStroke} strokeWidth="1.5" />
          </pattern>
        </defs>
        <ellipse cx="540" cy="740" rx={650 * pulse} ry={650 * pulse} fill="url(#univGlow)" />
        <rect width="1080" height="1920" fill="url(#univGrid)" />
        {[
          [140, 320, 44, palette.brand30, 0.16],
          [920, 420, 52, palette.accent10Bright, 0.14],
          [210, 1460, 58, palette.brand30, 0.14],
          [880, 1380, 46, palette.accent10Bright, 0.16],
        ].map(([bx, by, br, col, op], idx) => (
          <circle
            key={idx}
            cx={Number(bx)}
            cy={Number(by) + Math.sin(frame * 0.05 + idx) * 16}
            r={Number(br)}
            fill={String(col)}
            opacity={Number(op)}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

const MicroScene: React.FC<{
  localFrame: number;
  fps: number;
  children: React.ReactNode;
}> = ({ localFrame, fps, children }) => {
  const enter = spring({
    frame: Math.max(0, localFrame),
    fps,
    config: { damping: 14, stiffness: 240, mass: 0.65 },
  });
  const subtleZoom = 1 + Math.min(Math.max(0, localFrame), 140) * 0.00035;
  return (
    <div
      style={{
        position: 'absolute',
        top: 210,
        left: 52,
        right: 52,
        bottom: 510,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 32}px) scale(${(0.94 + enter * 0.06) * subtleZoom})`,
        zIndex: 25,
      }}
    >
      {children}
    </div>
  );
};

const BrandCard: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  palette: BrandPalette603010;
  borderColor?: string;
  solidBrand?: boolean;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, fps, delay = 0, palette, borderColor, solidBrand = false, style, children }) => {
  const s = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 13, stiffness: 240, mass: 0.65 },
  });
  const borderCol = borderColor || palette.brand30;
  const bg = solidBrand
    ? `linear-gradient(145deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`
    : palette.cardBg;

  return (
    <div
      style={{
        background: bg,
        border: solidBrand
          ? `3px solid rgba(255,255,255,0.45)`
          : `3px solid ${borderCol}`,
        borderRadius: 30,
        boxShadow: palette.cardShadow,
        transform: `translateY(${(1 - s) * 26}px) scale(${0.92 + s * 0.08})`,
        opacity: s,
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const SceneTemplateRenderer: React.FC<{
  scene: SceneSpec;
  brand: BrandKit;
  palette: BrandPalette603010;
  localFrame: number;
  sceneDurFrames: number;
  fps: number;
}> = ({ scene, brand, palette, localFrame, sceneDurFrames, fps }) => {
  const accent = resolveToneColor(palette, scene.tone);
  const subtext = getSceneSubtext(scene);

  switch (scene.type) {
    case 'question': {
      const qBounce = Math.sin(localFrame * 0.14) * 8;
      const barGrow = interpolate(localFrame, [4, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard
            frame={localFrame}
            fps={fps}
            palette={palette}
            borderColor={palette.brand30}
            style={{ width: '100%', textAlign: 'center' }}
          >
            {/* 30% Solid Brand Blue Hero Header Band */}
            <div
              style={{
                background: `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`,
                padding: '34px 36px 30px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 112,
                  height: 112,
                  borderRadius: '50%',
                  backgroundColor: palette.accent10Bright,
                  border: '5px solid #FFFFFF',
                  boxShadow: '0 12px 28px rgba(15,23,42,0.28)',
                  transform: `translateY(${qBounce}px)`,
                }}
              >
                <span style={{ fontFamily: oswald.fontFamily, fontSize: 68, fontWeight: 700, color: '#0F172A' }}>
                  ?
                </span>
              </div>
              <div
                style={{
                  marginTop: 16,
                  padding: '6px 20px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  fontFamily: jakarta.fontFamily,
                  fontSize: 19,
                  fontWeight: 800,
                  letterSpacing: '0.16em',
                  color: '#FFFFFF',
                  textTransform: 'uppercase',
                }}
              >
                {scene.eyebrow || 'PERNAH MIKIR NGGAK?'}
              </div>
            </div>

            {/* 60% Crisp White Card Body */}
            <div style={{ padding: '42px 40px 44px' }}>
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 62,
                  fontWeight: 700,
                  color: palette.ink,
                  lineHeight: 1.12,
                }}
              >
                {scene.headline}
              </div>
              {scene.highlight && (
                <div
                  style={{
                    fontFamily: oswald.fontFamily,
                    fontSize: 58,
                    fontWeight: 700,
                    color: palette.brand30Deep,
                    lineHeight: 1.15,
                    marginTop: 10,
                  }}
                >
                  {scene.highlight}
                </div>
              )}
              {/* 10% Yellow Animated Divider Accent */}
              <div
                style={{
                  width: `${Math.round(barGrow * 180)}px`,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: palette.accent10Bright,
                  margin: '24px auto 0',
                }}
              />
              {subtext && (
                <div
                  style={{
                    fontFamily: jakarta.fontFamily,
                    fontSize: 27,
                    fontWeight: 700,
                    color: palette.inkMuted,
                    lineHeight: 1.4,
                    marginTop: 22,
                  }}
                >
                  {subtext}
                </div>
              )}
            </div>
          </BrandCard>
        </MicroScene>
      );
    }

    case 'kinetic_reveal': {
      const isLongHeadline = (scene.headline?.length || 0) > 14;
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard
            frame={localFrame}
            fps={fps}
            palette={palette}
            solidBrand={palette.isLight}
            style={{ width: '100%', padding: '54px 40px', textAlign: 'center' }}
          >
            {/* 10% Yellow Pop Tag */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 24px',
                borderRadius: 999,
                backgroundColor: palette.accent10Bright,
                color: '#0F172A',
                fontFamily: jakarta.fontFamily,
                fontSize: 21,
                fontWeight: 900,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: 24,
              }}
            >
              ⚡ {scene.eyebrow || 'FAKTA UTAMA'}
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: isLongHeadline ? 68 : 96,
                fontWeight: 700,
                color: '#FFFFFF',
                lineHeight: 1.06,
                textShadow: '0 8px 26px rgba(15,23,42,0.32)',
              }}
            >
              {scene.headline}
            </div>
            {scene.highlight && (
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 48,
                  fontWeight: 700,
                  color: palette.accent10Bright,
                  marginTop: 14,
                }}
              >
                {scene.highlight}
              </div>
            )}
            {subtext && (
              <div
                style={{
                  marginTop: 26,
                  padding: '20px 26px',
                  borderRadius: 20,
                  backgroundColor: palette.isLight ? 'rgba(255,255,255,0.94)' : 'rgba(255,255,255,0.10)',
                  fontFamily: jakarta.fontFamily,
                  fontSize: 26,
                  fontWeight: 700,
                  color: palette.isLight ? '#0F172A' : '#E2E8F0',
                  lineHeight: 1.38,
                }}
              >
                {subtext}
              </div>
            )}
            {scene.badge && (
              <div
                style={{
                  marginTop: 22,
                  padding: '12px 26px',
                  borderRadius: 999,
                  display: 'inline-block',
                  backgroundColor: palette.accent10Bright,
                  fontFamily: jakarta.fontFamily,
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#0F172A',
                }}
              >
                {scene.badge}
              </div>
            )}
          </BrandCard>
        </MicroScene>
      );
    }

    case 'strike_list': {
      const danger = palette.danger;
      const items = synthesizeItems(scene, ['✕', '✕', '✕']);
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <BrandCard
                frame={localFrame}
                fps={fps}
                palette={palette}
                borderColor={danger}
                style={{
                  padding: '24px 30px',
                  textAlign: 'center',
                  background: palette.isLight
                    ? 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)'
                    : 'rgba(69, 10, 10, 0.90)',
                }}
              >
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 48, fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.04em' }}>
                  ❌ {scene.headline}
                </div>
              </BrandCard>
            )}
            {items.map((item, idx) => (
              <BrandCard
                key={`${idx}-${item.title}`}
                frame={localFrame}
                fps={fps}
                delay={6 + idx * 10}
                palette={palette}
                borderColor={danger}
                style={{ padding: '26px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 18,
                    backgroundColor: danger,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 36,
                    fontWeight: 700,
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 38, fontWeight: 700, color: palette.ink }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 600, color: palette.inkMuted, marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </BrandCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'checklist': {
      const items = synthesizeItems(scene, ['✓', '✓', '✓']);
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <BrandCard
                frame={localFrame}
                fps={fps}
                palette={palette}
                solidBrand
                style={{ padding: '24px 30px', textAlign: 'center' }}
              >
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 48, fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.04em' }}>
                  ✅ {scene.headline}
                </div>
              </BrandCard>
            )}
            {items.map((item, idx) => (
              <BrandCard
                key={`${idx}-${item.title}`}
                frame={localFrame}
                fps={fps}
                delay={4 + idx * 10}
                palette={palette}
                borderColor={palette.brand30}
                style={{ padding: '26px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 18,
                    background: idx === 0 ? palette.accent10Bright : palette.brand30,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 34,
                    fontWeight: 700,
                    color: idx === 0 ? '#0F172A' : '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 38, fontWeight: 700, color: palette.ink }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 600, color: palette.inkMuted, marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </BrandCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'icon_cards': {
      const items = synthesizeItems(scene, ['💡', '🚀', '🔥']);
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <BrandCard
                frame={localFrame}
                fps={fps}
                palette={palette}
                solidBrand
                style={{ padding: '26px 30px', textAlign: 'center' }}
              >
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 50, fontWeight: 700, color: '#FFFFFF' }}>
                  {scene.headline}
                </div>
                {subtext && items.length === 0 && (
                  <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 700, color: palette.accent10Bright, marginTop: 8 }}>
                    {subtext}
                  </div>
                )}
              </BrandCard>
            )}
            {items.map((item, idx) => (
              <BrandCard
                key={`${idx}-${item.title}`}
                frame={localFrame}
                fps={fps}
                delay={4 + idx * 10}
                palette={palette}
                borderColor={idx === 1 ? palette.accent10Bright : palette.brand30}
                style={{ padding: '26px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    backgroundColor: palette.brand30Soft,
                    border: `2.5px solid ${palette.brand30}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 40,
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 38, fontWeight: 700, color: palette.ink }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 600, color: palette.inkMuted, marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </BrandCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'map_route': {
      const arcProgress = interpolate(localFrame, [6, Math.max(30, sceneDurFrames * 0.65)], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard frame={localFrame} fps={fps} palette={palette} style={{ width: '100%', textAlign: 'center' }}>
            <div
              style={{
                background: `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`,
                padding: '28px 32px',
              }}
            >
              {scene.eyebrow && (
                <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 800, letterSpacing: '0.18em', color: palette.accent10Bright }}>
                  {scene.eyebrow}
                </div>
              )}
              {scene.year && (
                <div style={{ fontFamily: cinzel.fontFamily, fontSize: 82, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>
                  {scene.year}
                </div>
              )}
              {scene.headline && (
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 42, fontWeight: 700, color: '#FFFFFF' }}>
                  {scene.headline}
                </div>
              )}
            </div>
            <div style={{ padding: '26px 28px 34px' }}>
              <svg width="900" height="230" viewBox="0 0 900 230" style={{ width: '100%' }}>
                <path d="M 110 155 Q 450 15 790 155" fill="none" stroke={hexToGlowRgba(palette.brand30, 0.25)} strokeWidth="8" strokeDasharray="12 10" />
                <path
                  d="M 110 155 Q 450 15 790 155"
                  fill="none"
                  stroke={palette.brand30}
                  strokeWidth="8"
                  strokeDasharray="760"
                  strokeDashoffset={760 * (1 - arcProgress)}
                />
                <circle cx="110" cy="155" r="20" fill={palette.brand30} />
                <text x="110" y="208" textAnchor="middle" fill={palette.ink} fontSize="24" fontWeight="800">
                  {scene.origin || 'AWAL'}
                </text>
                <circle cx="790" cy="155" r="20" fill={palette.accent10Bright} stroke={palette.brand30Deep} strokeWidth="4" />
                <text x="790" y="208" textAnchor="middle" fill={palette.brand30Deep} fontSize="24" fontWeight="900">
                  {scene.destination || 'INDONESIA'}
                </text>
              </svg>
            </div>
          </BrandCard>
        </MicroScene>
      );
    }

    case 'bar_chart': {
      const bars =
        scene.bars && scene.bars.length > 0
          ? scene.bars
          : [
              { label: 'AWAL', sublabel: 'Mulai', value: 24, tone: 'primary' as const },
              { label: 'TUMBUH', sublabel: 'Skala', value: 62, tone: 'primary' as const },
              { label: 'MELEDAK', sublabel: 'Puncak', value: 98, tone: 'accent' as const },
            ];
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard frame={localFrame} fps={fps} palette={palette} style={{ width: '100%', textAlign: 'center' }}>
            <div
              style={{
                background: `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`,
                padding: '26px 32px',
              }}
            >
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 48, fontWeight: 700, color: '#FFFFFF' }}>
                📊 {scene.headline}
              </div>
              {subtext && (
                <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 700, color: palette.accent10Bright, marginTop: 6 }}>
                  {subtext}
                </div>
              )}
            </div>
            <div style={{ padding: '32px 32px 36px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: 36,
                  height: 310,
                  paddingBottom: 14,
                  borderBottom: `3px solid ${hexToGlowRgba(palette.brand30, 0.28)}`,
                }}
              >
                {bars.map((b, idx) => {
                  const grow = interpolate(localFrame - idx * 8, [0, 22], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  const isPeak = idx === bars.length - 1 || b.tone === 'accent';
                  const barBg = isPeak
                    ? `linear-gradient(180deg, ${palette.accent10Bright} 0%, ${palette.accent10} 100%)`
                    : `linear-gradient(180deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`;
                  return (
                    <div key={`${idx}-${b.label}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div
                        style={{
                          width: 132,
                          height: Math.max(30, (b.value / 100) * 240) * grow,
                          borderRadius: '18px 18px 6px 6px',
                          background: barBg,
                          boxShadow: isPeak
                            ? `0 10px 24px ${hexToGlowRgba(palette.accent10, 0.35)}`
                            : `0 10px 24px ${hexToGlowRgba(palette.brand30, 0.30)}`,
                        }}
                      />
                      <span style={{ fontFamily: oswald.fontFamily, fontSize: 28, fontWeight: 700, color: palette.ink, marginTop: 14 }}>
                        {b.label}
                      </span>
                      {b.sublabel && (
                        <span style={{ fontFamily: jakarta.fontFamily, fontSize: 18, fontWeight: 700, color: palette.inkMuted }}>
                          {b.sublabel}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </BrandCard>
        </MicroScene>
      );
    }

    case 'slang_pair': {
      const items = synthesizeItems(scene, ['1', '2']);
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
            {scene.eyebrow && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 23, fontWeight: 800, letterSpacing: '0.16em', color: palette.brand30Deep, textAlign: 'center' }}>
                {scene.eyebrow}
              </div>
            )}
            {items.map((item, idx) => (
              <BrandCard
                key={`${idx}-${item.title}`}
                frame={localFrame}
                fps={fps}
                delay={idx * 14}
                palette={palette}
                solidBrand={idx === 0}
                borderColor={idx === 0 ? palette.brand30 : palette.accent10Bright}
                style={{ padding: '36px 32px', textAlign: 'center' }}
              >
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 60, fontWeight: 700, color: idx === 0 ? '#FFFFFF' : palette.brand30Deep }}>
                  {item.title}
                </div>
                {item.subtitle && (
                  <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 700, color: idx === 0 ? palette.accent10Bright : palette.inkMuted, marginTop: 10 }}>
                    {item.subtitle}
                  </div>
                )}
              </BrandCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'flow_circuit': {
      const [n1, n2, n3] = scene.nodes || ['INPUT', 'PROSES', 'OUTPUT'];
      const dotPos = interpolate(localFrame % 60, [0, 60], [180, 720], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard frame={localFrame} fps={fps} palette={palette} style={{ width: '100%', padding: '38px 28px', textAlign: 'center' }}>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 52, fontWeight: 700, color: palette.brand30Deep }}>
              {scene.headline}
            </div>
            {subtext && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 23, fontWeight: 700, color: palette.inkMuted, marginTop: 8 }}>
                {subtext}
              </div>
            )}
            <svg width="900" height="260" viewBox="0 0 900 260" style={{ width: '100%', marginTop: 22 }}>
              <line x1="210" y1="125" x2="360" y2="125" stroke={palette.brand30} strokeWidth="7" strokeDasharray="12 10" />
              <line x1="540" y1="125" x2="690" y2="125" stroke={palette.brand30} strokeWidth="7" strokeDasharray="12 10" />
              <circle cx={dotPos} cy="125" r="15" fill={palette.accent10Bright} stroke={palette.brand30Deep} strokeWidth="3" />

              <rect x="30" y="65" width="180" height="120" rx="22" fill={palette.brand30Soft} stroke={palette.brand30} strokeWidth="4" />
              <text x="120" y="133" textAnchor="middle" fill={palette.ink} fontSize="24" fontWeight="800">{n1}</text>

              <rect x="355" y="48" width="190" height="154" rx="26" fill={palette.brand30} stroke={palette.brand30Deep} strokeWidth="4" />
              <text x="450" y="116" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="900">{n2}</text>
              {scene.centerSub && (
                <text x="450" y="156" textAnchor="middle" fill={palette.accent10Bright} fontSize="19" fontWeight="800">{scene.centerSub}</text>
              )}

              <rect x="690" y="65" width="180" height="120" rx="22" fill={palette.accent10Bright} stroke={palette.accent10} strokeWidth="4" />
              <text x="780" y="133" textAnchor="middle" fill="#0F172A" fontSize="24" fontWeight="900">{n3}</text>
            </svg>
          </BrandCard>
        </MicroScene>
      );
    }

    case 'metric_gauge': {
      const fromV = scene.fromValue ?? 0;
      const toV = scene.toValue ?? 100;
      const val = Math.round(
        interpolate(localFrame, [0, 48], [fromV, toV], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      );
      const gaugePct = Math.min(100, Math.max(8, toV > 0 ? Math.round((val / Math.max(toV, 1)) * 100) : val));
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard frame={localFrame} fps={fps} palette={palette} style={{ width: '100%', textAlign: 'center' }}>
            <div
              style={{
                background: `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`,
                padding: '32px 34px',
              }}
            >
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 800, letterSpacing: '0.16em', color: palette.accent10Bright }}>
                {scene.eyebrow || 'DAMPAK BESAR'}
              </div>
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 74, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.08, marginTop: 8 }}>
                {scene.headline}
              </div>
            </div>
            <div style={{ padding: '34px 36px 40px' }}>
              {subtext && (
                <div style={{ fontFamily: jakarta.fontFamily, fontSize: 27, fontWeight: 700, color: palette.ink, lineHeight: 1.38 }}>
                  {subtext}
                </div>
              )}
              <div
                style={{
                  width: '100%',
                  height: 30,
                  borderRadius: 999,
                  backgroundColor: palette.isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.12)',
                  overflow: 'hidden',
                  marginTop: 28,
                }}
              >
                <div
                  style={{
                    width: `${gaugePct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${palette.brand30} 0%, ${palette.accent10Bright} 100%)`,
                  }}
                />
              </div>
            </div>
          </BrandCard>
        </MicroScene>
      );
    }

    case 'alert_stamp': {
      const isDanger = scene.tone === 'danger';
      const headerBg = isDanger
        ? 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)'
        : `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`;
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <BrandCard
            frame={localFrame}
            fps={fps}
            palette={palette}
            borderColor={isDanger ? palette.danger : palette.accent10Bright}
            style={{ width: '100%', textAlign: 'center' }}
          >
            <div style={{ background: headerBg, padding: '26px 32px' }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '8px 22px',
                  borderRadius: 999,
                  backgroundColor: palette.accent10Bright,
                  color: '#0F172A',
                  fontFamily: jakarta.fontFamily,
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: '0.14em',
                }}
              >
                {scene.emoji || '⚠️'} PERHATIAN!
              </div>
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 60, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.08, marginTop: 16 }}>
                {scene.headline}
              </div>
            </div>
            {subtext && (
              <div style={{ padding: '32px 36px 38px', fontFamily: jakarta.fontFamily, fontSize: 27, fontWeight: 700, color: palette.ink, lineHeight: 1.4 }}>
                {subtext}
              </div>
            )}
          </BrandCard>
        </MicroScene>
      );
    }

    case 'prof_outro': {
      return (
        <>
          {scene.eyebrow && (
            <div style={{ position: 'absolute', top: 215, left: 48, right: 48, textAlign: 'center', zIndex: 25 }}>
              <div
                style={{
                  fontFamily: playfair.fontFamily,
                  fontStyle: 'italic',
                  fontSize: 34,
                  fontWeight: 700,
                  color: palette.accent10Bright,
                  textShadow: '0 4px 16px rgba(0,0,0,0.85)',
                }}
              >
                {scene.eyebrow}
              </div>
            </div>
          )}
          <div style={{ position: 'absolute', bottom: 225, left: 40, right: 40, display: 'flex', justifyContent: 'center', zIndex: 35 }}>
            <div
              style={{
                padding: '20px 38px',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${palette.accent10Bright} 0%, #F59E0B 100%)`,
                border: `4px solid ${palette.brand30}`,
                boxShadow: `0 14px 34px ${hexToGlowRgba(palette.brand30Deep, 0.45)}`,
                textAlign: 'center',
              }}
            >
              <span style={{ fontFamily: oswald.fontFamily, fontSize: 30, fontWeight: 700, letterSpacing: '0.05em', color: '#0F172A' }}>
                {scene.ctaText || brand.defaultCta}
              </span>
            </div>
          </div>
        </>
      );
    }

    default:
      return null;
  }
};

export const UniversalBeatRenderer: React.FC<{
  brand: BrandKit;
  beat: BeatSpec;
  durationFrames: number;
  isFirst: boolean;
}> = ({ brand, beat, durationFrames, isFirst }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = resolveBrandPalette(brand);

  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const scenes = beat.scenes.length > 0 ? beat.scenes : [];
  const frac = durationFrames > 0 ? frame / durationFrames : 0;

  let activeIdx = 0;
  const starts = scenes.map((s, i) => (typeof s.startFrac === 'number' ? s.startFrac : i / Math.max(1, scenes.length)));
  for (let i = 0; i < starts.length; i++) {
    if (frac >= starts[i]) activeIdx = i;
  }
  const activeScene = scenes[activeIdx];
  const sceneStartFrame = Math.floor((starts[activeIdx] ?? 0) * durationFrames);
  const sceneEndFrame = Math.floor((starts[activeIdx + 1] ?? 1) * durationFrames);
  const localFrame = Math.max(0, frame - sceneStartFrame);
  const sceneDurFrames = Math.max(1, sceneEndFrame - sceneStartFrame);

  const showHostVideo = activeScene?.type === 'prof_outro' && Boolean(brand.hostVideo);
  const activeColor = resolveToneColor(palette, activeScene?.tone);

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      {showHostVideo && brand.hostVideo ? (
        <StudioHostLayer hostVideo={brand.hostVideo} frame={localFrame} durationFrames={sceneDurFrames} palette={palette} />
      ) : (
        <BrandStudioCanvas palette={palette} frame={frame} accentColor={activeColor} />
      )}
      <FloatingParticles frame={frame} count={10} color={palette.isLight ? palette.brand30 : activeColor} />

      {activeScene && (
        <SceneTemplateRenderer
          scene={activeScene}
          brand={brand}
          palette={palette}
          localFrame={localFrame}
          sceneDurFrames={sceneDurFrames}
          fps={fps}
        />
      )}

      {/* Consistent Top-Left Series Beat Badge (60-30-10 Matched) */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          left: 48,
          padding: '10px 22px',
          borderRadius: 14,
          backgroundColor: palette.isLight ? '#FFFFFF' : 'rgba(8, 14, 22, 0.90)',
          border: palette.isLight ? `2px solid ${palette.brand30}` : 'none',
          borderLeft: `7px solid ${palette.brand30}`,
          boxShadow: palette.isLight ? '0 8px 22px rgba(3, 105, 161, 0.16)' : '0 8px 20px rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 45,
        }}
      >
        <span
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: palette.accent10Bright,
            display: 'inline-block',
          }}
        />
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 20,
            fontWeight: 900,
            letterSpacing: '0.11em',
            color: palette.isLight ? palette.brand30Deep : palette.accent10Bright,
          }}
        >
          {beat.label}
        </span>
      </div>
    </AbsoluteFill>
  );
};
