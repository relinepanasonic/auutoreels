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

function resolveToneColor(brand: BrandKit, tone?: SceneSpec['tone']): string {
  switch (tone) {
    case 'gold':
      return brand.colors.gold;
    case 'accent':
      return brand.colors.accent;
    case 'danger':
      return brand.colors.danger;
    case 'info':
      return brand.colors.info;
    case 'primary':
    default:
      return brand.colors.primary;
  }
}

function hexToGlowRgba(hex: string, alpha = 0.26): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(16, 185, 129, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const StudioHostLayer: React.FC<{
  hostVideo: string;
  frame: number;
  durationFrames: number;
}> = ({ hostVideo, frame, durationFrames }) => {
  const scale = interpolate(frame, [0, Math.max(1, durationFrames)], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{ backgroundColor: '#070B12', overflow: 'hidden' }}>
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
          background:
            'linear-gradient(180deg, rgba(6,10,16,0.72) 0%, rgba(6,10,16,0.0) 24%, rgba(6,10,16,0.0) 68%, rgba(6,10,16,0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

function getPresetTheme(brand: BrandKit) {
  const preset = brand.stylePreset || 'dark-studio';
  if (preset === 'clean-white') {
    return {
      isLight: true,
      bg: '#F8FAFC',
      gridStroke: 'rgba(15, 23, 42, 0.08)',
      cardBg: 'rgba(255, 255, 255, 0.96)',
      cardShadow: '0 14px 34px rgba(15, 23, 42, 0.12)',
      borderWidth: '3px',
      textPrimary: '#0F172A',
      textMuted: '#475569',
      badgeBg: 'rgba(255, 255, 255, 0.95)',
      halftone: false,
    };
  }
  if (preset === 'cartoon-comic') {
    return {
      isLight: true,
      bg: '#FFFBEB',
      gridStroke: 'rgba(15, 23, 42, 0.10)',
      cardBg: '#FFFFFF',
      cardShadow: '10px 10px 0px #0F172A',
      borderWidth: '5px',
      textPrimary: '#0F172A',
      textMuted: '#334155',
      badgeBg: '#FEF08A',
      halftone: true,
    };
  }
  if (preset === 'paper-cutout') {
    return {
      isLight: true,
      bg: '#F5EFE6',
      gridStroke: 'rgba(120, 113, 108, 0.10)',
      cardBg: '#FFFDF9',
      cardShadow: '0 16px 28px rgba(68, 64, 60, 0.18)',
      borderWidth: '3px',
      textPrimary: '#1C1917',
      textMuted: '#57534E',
      badgeBg: '#FAF5EE',
      halftone: false,
    };
  }
  if (preset === 'kinetic-bold') {
    return {
      isLight: false,
      bg: '#000000',
      gridStroke: 'rgba(255, 255, 255, 0.05)',
      cardBg: 'rgba(12, 12, 14, 0.96)',
      cardShadow: '0 0 40px rgba(16, 185, 129, 0.25)',
      borderWidth: '4px',
      textPrimary: '#FFFFFF',
      textMuted: '#D4D4D8',
      badgeBg: 'rgba(0, 0, 0, 0.95)',
      halftone: false,
    };
  }
  return {
    isLight: false,
    bg: brand.colors.bgDark,
    gridStroke: 'rgba(148, 163, 184, 0.095)',
    cardBg: 'rgba(11, 20, 32, 0.90)',
    cardShadow: '0 18px 42px rgba(0, 0, 0, 0.55)',
    borderWidth: '2.5px',
    textPrimary: '#FFFFFF',
    textMuted: '#94A3B8',
    badgeBg: 'rgba(8, 14, 22, 0.90)',
    halftone: false,
  };
}

const DarkStudioCanvas: React.FC<{
  brand: BrandKit;
  frame: number;
  glowColor: string;
}> = ({ brand, frame, glowColor }) => {
  const theme = getPresetTheme(brand);
  const driftY = (frame * 0.6) % 80;
  const driftX = (frame * 0.25) % 80;
  const pulse = 1 + Math.sin(frame * 0.08) * 0.07;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="univGlow" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor={glowColor} />
            <stop offset="100%" stopColor="rgba(7,12,20,0)" />
          </radialGradient>
          <pattern
            id="univGrid"
            width={theme.halftone ? 44 : 80}
            height={theme.halftone ? 44 : 80}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${driftX}, ${driftY})`}
          >
            {theme.halftone ? (
              <circle cx="14" cy="14" r="4" fill={theme.gridStroke} />
            ) : (
              <path
                d="M 80 0 L 0 0 0 80"
                fill="none"
                stroke={theme.gridStroke}
                strokeWidth="1.5"
              />
            )}
          </pattern>
        </defs>
        <ellipse cx="540" cy="740" rx={650 * pulse} ry={650 * pulse} fill="url(#univGlow)" />
        <rect width="1080" height="1920" fill="url(#univGrid)" />
        {[
          [140, 320, 44, brand.colors.gold, theme.isLight ? 0.22 : 0.14],
          [920, 420, 52, brand.colors.info, theme.isLight ? 0.20 : 0.12],
          [210, 1460, 58, brand.colors.primary, theme.isLight ? 0.20 : 0.12],
          [880, 1380, 46, brand.colors.gold, theme.isLight ? 0.22 : 0.14],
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
  const subtleZoom = 1 + Math.min(Math.max(0, localFrame), 140) * 0.00032;
  return (
    <div
      style={{
        position: 'absolute',
        top: 200,
        left: 48,
        right: 48,
        bottom: 430,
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

const GlassCard: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  accent: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, fps, delay = 0, accent, style, children }) => {
  const s = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 13, stiffness: 240, mass: 0.65 },
  });
  return (
    <div
      style={{
        backgroundColor: 'rgba(11, 20, 32, 0.90)',
        border: `2.5px solid ${accent}`,
        borderRadius: 24,
        boxShadow: '0 18px 42px rgba(0, 0, 0, 0.55)',
        transform: `translateY(${(1 - s) * 26}px) scale(${0.92 + s * 0.08})`,
        opacity: s,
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
  localFrame: number;
  sceneDurFrames: number;
  fps: number;
}> = ({ scene, brand, localFrame, sceneDurFrames, fps }) => {
  const accent = resolveToneColor(brand, scene.tone);

  switch (scene.type) {
    case 'question': {
      const qBounce = Math.sin(localFrame * 0.14) * 8;
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <GlassCard
            frame={localFrame}
            fps={fps}
            accent={accent}
            style={{
              width: '100%',
              padding: '44px 36px',
              textAlign: 'center',
              background:
                'linear-gradient(155deg, rgba(13,25,40,0.96) 0%, rgba(8,14,24,0.96) 100%)',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 96,
                height: 96,
                borderRadius: '50%',
                backgroundColor: hexToGlowRgba(accent, 0.16),
                border: `3px solid ${accent}`,
                marginBottom: 24,
                transform: `translateY(${qBounce}px)`,
              }}
            >
              <span style={{ fontFamily: oswald.fontFamily, fontSize: 58, fontWeight: 700, color: accent }}>
                ?
              </span>
            </div>
            {scene.eyebrow && (
              <div
                style={{
                  fontFamily: jakarta.fontFamily,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: '0.16em',
                  color: accent,
                  marginBottom: 18,
                  textTransform: 'uppercase',
                }}
              >
                {scene.eyebrow}
              </div>
            )}
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 54, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15 }}>
              {scene.headline}
            </div>
            {scene.highlight && (
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 56, fontWeight: 700, color: accent, lineHeight: 1.15, marginTop: 8 }}>
                {scene.highlight}
              </div>
            )}
            {scene.subline && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#94A3B8', marginTop: 22 }}>
                {scene.subline}
              </div>
            )}
          </GlassCard>
        </MicroScene>
      );
    }

    case 'strike_list': {
      const danger = brand.colors.danger;
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <GlassCard frame={localFrame} fps={fps} accent={danger} style={{ padding: '20px 28px', textAlign: 'center' }}>
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 42, fontWeight: 700, color: '#FCA5A5', letterSpacing: '0.06em' }}>
                  {scene.headline}
                </div>
              </GlassCard>
            )}
            {(scene.items || []).map((item, idx) => (
              <GlassCard
                key={item.title}
                frame={localFrame}
                fps={fps}
                delay={6 + idx * 10}
                accent="rgba(239, 68, 68, 0.72)"
                style={{ padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    backgroundColor: 'rgba(239,68,68,0.22)',
                    border: `2px solid ${danger}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 36,
                    fontWeight: 700,
                    color: '#FCA5A5',
                    flexShrink: 0,
                  }}
                >
                  {item.icon || '✕'}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 38, fontWeight: 700, color: '#FFFFFF' }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 21, fontWeight: 600, color: '#CBD5E1', marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'checklist': {
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ padding: '20px 28px', textAlign: 'center' }}>
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 42, fontWeight: 700, color: accent, letterSpacing: '0.06em' }}>
                  {scene.headline}
                </div>
              </GlassCard>
            )}
            {(scene.items || []).map((item, idx) => (
              <GlassCard
                key={item.title}
                frame={localFrame}
                fps={fps}
                delay={4 + idx * 10}
                accent={accent}
                style={{ padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    backgroundColor: hexToGlowRgba(accent, 0.2),
                    border: `2px solid ${accent}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 32,
                    fontWeight: 700,
                    color: accent,
                    flexShrink: 0,
                  }}
                >
                  {item.icon || `0${idx + 1}`}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 36, fontWeight: 700, color: '#FFFFFF' }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 600, color: '#CBD5E1', marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      );
    }

    case 'icon_cards': {
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {scene.headline && (
              <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ padding: '20px 28px', textAlign: 'center' }}>
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 42, fontWeight: 700, color: '#FFFFFF' }}>
                  {scene.headline}
                </div>
                {scene.subline && (
                  <div style={{ fontFamily: jakarta.fontFamily, fontSize: 21, fontWeight: 700, color: accent, marginTop: 4 }}>
                    {scene.subline}
                  </div>
                )}
              </GlassCard>
            )}
            {(scene.items || []).map((item, idx) => (
              <GlassCard
                key={item.title}
                frame={localFrame}
                fps={fps}
                delay={4 + idx * 10}
                accent={accent}
                style={{ padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <span style={{ fontSize: 52 }}>{item.icon || '✨'}</span>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 36, fontWeight: 700, color: '#FFFFFF' }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 21, fontWeight: 600, color: '#CBD5E1', marginTop: 4 }}>
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </GlassCard>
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
          <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ width: '100%', padding: '38px 32px', textAlign: 'center' }}>
            {scene.eyebrow && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 800, letterSpacing: '0.18em', color: accent }}>
                {scene.eyebrow}
              </div>
            )}
            {scene.year && (
              <div style={{ fontFamily: cinzel.fontFamily, fontSize: 82, fontWeight: 900, color: '#FFFFFF', marginTop: 6, letterSpacing: '0.08em' }}>
                {scene.year}
              </div>
            )}
            {scene.headline && (
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 36, fontWeight: 700, color: accent, marginBottom: 14 }}>
                {scene.headline}
              </div>
            )}
            <svg width="900" height="230" viewBox="0 0 900 230" style={{ width: '100%' }}>
              <path d="M 110 155 Q 450 15 790 155" fill="none" stroke={hexToGlowRgba(accent, 0.25)} strokeWidth="7" strokeDasharray="12 10" />
              <path
                d="M 110 155 Q 450 15 790 155"
                fill="none"
                stroke={accent}
                strokeWidth="7"
                strokeDasharray="760"
                strokeDashoffset={760 * (1 - arcProgress)}
              />
              <circle cx="110" cy="155" r="18" fill={accent} />
              <text x="110" y="205" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800">
                {scene.origin || 'ORIGIN'}
              </text>
              <circle cx="790" cy="155" r="18" fill={brand.colors.primary} />
              <text x="790" y="205" textAnchor="middle" fill={brand.colors.primaryLight} fontSize="24" fontWeight="800">
                {scene.destination || 'INDONESIA'}
              </text>
            </svg>
          </GlassCard>
        </MicroScene>
      );
    }

    case 'kinetic_reveal': {
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ width: '100%', padding: '48px 36px', textAlign: 'center' }}>
            {scene.eyebrow && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 23, fontWeight: 800, letterSpacing: '0.18em', color: accent }}>
                {scene.eyebrow}
              </div>
            )}
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: (scene.headline?.length || 0) <= 6 ? 124 : 76,
                fontWeight: 700,
                color: accent,
                lineHeight: 1.04,
                marginTop: 12,
                textShadow: `0 10px 34px ${hexToGlowRgba(accent, 0.45)}`,
              }}
            >
              {scene.headline}
            </div>
            {scene.highlight && (
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 46, fontWeight: 700, color: '#FFFFFF', marginTop: 14 }}>
                {scene.highlight}
              </div>
            )}
            {scene.subline && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 23, fontWeight: 600, color: '#CBD5E1', marginTop: 16 }}>
                {scene.subline}
              </div>
            )}
            {scene.badge && (
              <div
                style={{
                  marginTop: 22,
                  padding: '14px 26px',
                  borderRadius: 999,
                  display: 'inline-block',
                  backgroundColor: hexToGlowRgba(accent, 0.16),
                  border: `2px solid ${accent}`,
                  fontFamily: jakarta.fontFamily,
                  fontSize: 22,
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                {scene.badge}
              </div>
            )}
          </GlassCard>
        </MicroScene>
      );
    }

    case 'bar_chart': {
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ width: '100%', padding: '36px 32px', textAlign: 'center' }}>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 44, fontWeight: 700, color: '#FFFFFF' }}>
              {scene.headline}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 28,
                height: 290,
                marginTop: 30,
                paddingBottom: 12,
                borderBottom: '2px solid rgba(148,163,184,0.28)',
              }}
            >
              {(scene.bars || []).map((b, idx) => {
                const grow = interpolate(localFrame - idx * 8, [0, 22], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                const barCol = resolveToneColor(brand, b.tone || 'primary');
                return (
                  <div key={b.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 112,
                        height: Math.max(24, (b.value / 100) * 260) * grow,
                        borderRadius: '14px 14px 4px 4px',
                        backgroundColor: barCol,
                      }}
                    />
                    <span style={{ fontFamily: oswald.fontFamily, fontSize: 26, fontWeight: 700, color: '#FFFFFF', marginTop: 12 }}>
                      {b.label}
                    </span>
                    {b.sublabel && (
                      <span style={{ fontFamily: jakarta.fontFamily, fontSize: 17, fontWeight: 700, color: '#94A3B8' }}>
                        {b.sublabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </MicroScene>
      );
    }

    case 'slang_pair': {
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
            {scene.eyebrow && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 23, fontWeight: 800, letterSpacing: '0.16em', color: accent, textAlign: 'center' }}>
                {scene.eyebrow}
              </div>
            )}
            {(scene.items || []).map((item, idx) => {
              const col = item.color || (idx === 0 ? brand.colors.accent : brand.colors.gold);
              return (
                <GlassCard key={item.title} frame={localFrame} fps={fps} delay={idx * 14} accent={col} style={{ padding: '34px 32px', textAlign: 'center' }}>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 60, fontWeight: 700, color: col }}>
                    {item.title}
                  </div>
                  {item.subtitle && (
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#E2E8F0', marginTop: 10 }}>
                      {item.subtitle}
                    </div>
                  )}
                </GlassCard>
              );
            })}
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
          <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ width: '100%', padding: '38px 28px', textAlign: 'center' }}>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 50, fontWeight: 700, color: accent }}>
              {scene.headline}
            </div>
            {scene.subline && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 600, color: '#CBD5E1', marginTop: 8 }}>
                {scene.subline}
              </div>
            )}
            <svg width="900" height="260" viewBox="0 0 900 260" style={{ width: '100%', marginTop: 22 }}>
              <line x1="210" y1="125" x2="360" y2="125" stroke={brand.colors.gold} strokeWidth="6" strokeDasharray="12 10" />
              <line x1="540" y1="125" x2="690" y2="125" stroke={brand.colors.primary} strokeWidth="6" strokeDasharray="12 10" />
              <circle cx={dotPos} cy="125" r="14" fill={dotPos < 450 ? brand.colors.gold : brand.colors.primaryLight} />

              <rect x="30" y="65" width="180" height="120" rx="20" fill="#0F1C2E" stroke={brand.colors.info} strokeWidth="3.5" />
              <text x="120" y="133" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800">{n1}</text>

              <rect x="355" y="48" width="190" height="154" rx="24" fill="#0B3B2E" stroke={brand.colors.primary} strokeWidth="4.5" />
              <text x="450" y="116" textAnchor="middle" fill={brand.colors.primaryLight} fontSize="28" fontWeight="900">{n2}</text>
              {scene.centerSub && (
                <text x="450" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="19" fontWeight="700">{scene.centerSub}</text>
              )}

              <rect x="690" y="65" width="180" height="120" rx="20" fill="#0F1C2E" stroke={brand.colors.accent} strokeWidth="3.5" />
              <text x="780" y="133" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800">{n3}</text>
            </svg>
          </GlassCard>
        </MicroScene>
      );
    }

    case 'metric_gauge': {
      const fromV = scene.fromValue ?? 0;
      const toV = scene.toValue ?? 100;
      const val = Math.round(
        interpolate(localFrame, [0, 50], [fromV, toV], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      );
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <GlassCard frame={localFrame} fps={fps} accent={accent} style={{ width: '100%', padding: '42px 34px', textAlign: 'center' }}>
            {scene.eyebrow && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: accent }}>
                {scene.eyebrow}
              </div>
            )}
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 104, fontWeight: 700, color: accent, lineHeight: 1.05, marginTop: 10 }}>
              {val}{scene.suffix || ''}
            </div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 42, fontWeight: 700, color: '#FFFFFF', marginTop: 8 }}>
              {scene.headline}
            </div>
            {scene.showBar && (
              <div style={{ width: '100%', height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginTop: 24 }}>
                <div style={{ width: `${Math.min(100, Math.max(4, val))}%`, height: '100%', backgroundColor: accent }} />
              </div>
            )}
          </GlassCard>
        </MicroScene>
      );
    }

    case 'alert_stamp': {
      const isDanger = scene.tone === 'danger';
      return (
        <MicroScene localFrame={localFrame} fps={fps}>
          <GlassCard
            frame={localFrame}
            fps={fps}
            accent={accent}
            style={{
              width: '100%',
              padding: '48px 36px',
              textAlign: 'center',
              backgroundColor: isDanger ? 'rgba(69, 10, 10, 0.90)' : 'rgba(11, 20, 32, 0.92)',
            }}
          >
            {scene.emoji && <div style={{ fontSize: 78, marginBottom: 10 }}>{scene.emoji}</div>}
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 58, fontWeight: 700, color: accent, lineHeight: 1.1 }}>
              {scene.headline}
            </div>
            {scene.subline && (
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#E2E8F0', marginTop: 14 }}>
                {scene.subline}
              </div>
            )}
          </GlassCard>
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
                  color: brand.colors.gold,
                  textShadow: '0 4px 16px rgba(0,0,0,0.85)',
                }}
              >
                {scene.eyebrow}
              </div>
            </div>
          )}
          <div style={{ position: 'absolute', bottom: 225, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 35 }}>
            <div
              style={{
                padding: '18px 40px',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${brand.colors.gold} 0%, ${brand.colors.primary} 100%)`,
                boxShadow: `0 10px 28px ${hexToGlowRgba(brand.colors.gold, 0.45)}`,
              }}
            >
              <span style={{ fontFamily: oswald.fontFamily, fontSize: 32, fontWeight: 700, letterSpacing: '0.06em', color: '#070B12' }}>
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

  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const scenes = beat.scenes.length > 0 ? beat.scenes : [];
  const frac = durationFrames > 0 ? frame / durationFrames : 0;

  // Determine active scene index from startFrac (or even 3-4s split if omitted)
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
  const glowColor = hexToGlowRgba(resolveToneColor(brand, activeScene?.tone), 0.26);

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      {showHostVideo && brand.hostVideo ? (
        <StudioHostLayer hostVideo={brand.hostVideo} frame={localFrame} durationFrames={sceneDurFrames} />
      ) : (
        <DarkStudioCanvas brand={brand} frame={frame} glowColor={glowColor} />
      )}
      <FloatingParticles frame={frame} count={11} color={resolveToneColor(brand, activeScene?.tone)} />

      {activeScene && (
        <SceneTemplateRenderer
          scene={activeScene}
          brand={brand}
          localFrame={localFrame}
          sceneDurFrames={sceneDurFrames}
          fps={fps}
        />
      )}

      {/* Consistent Top-Left Series Badge */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          left: 48,
          padding: '10px 20px',
          borderRadius: 10,
          backgroundColor: 'rgba(8, 14, 22, 0.90)',
          borderLeft: `5px solid ${brand.colors.primary}`,
          boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          zIndex: 45,
        }}
      >
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: '0.11em',
            color: brand.colors.gold,
          }}
        >
          {beat.label}
        </span>
      </div>
    </AbsoluteFill>
  );
};
