import React from 'react';
import { AbsoluteFill, interpolate, spring } from 'remotion';
import { COLORS, jakarta, oswald } from '../brand/theme';

/**
 * Dynamic Camera Rig wrapper — gives ANY sub-scene (halftone, blueprint, collage, spotlight)
 * continuous smooth camera zoom, pan, and subtle angle motion so backgrounds are NEVER static!
 */
export const CameraRig: React.FC<{
  frame: number;
  durationFrames: number;
  mode?: 'zoom-in' | 'zoom-out' | 'pan-right' | 'pan-left';
  children: React.ReactNode;
}> = ({ frame, durationFrames, mode = 'zoom-in', children }) => {
  const t = Math.min(1, frame / Math.max(1, durationFrames));
  // Snappy entrance punch in first 8 frames
  const punch = interpolate(frame, [0, 8], [1.06, 1.0], { extrapolateRight: 'clamp' });

  let scale = 1.0 + t * 0.08;
  let tx = -18 + t * 36;
  let ty = 10 - t * 20;
  let rot = -0.8 + t * 1.6;

  if (mode === 'zoom-out') {
    scale = 1.1 - t * 0.08;
    tx = 20 - t * 40;
    ty = -12 + t * 24;
    rot = 0.9 - t * 1.8;
  } else if (mode === 'pan-right') {
    scale = 1.05 + t * 0.05;
    tx = -34 + t * 68;
    ty = Math.sin(t * Math.PI) * -14;
    rot = -0.6 + t * 1.2;
  } else if (mode === 'pan-left') {
    scale = 1.06 + t * 0.05;
    tx = 34 - t * 68;
    ty = Math.sin(t * Math.PI) * 14;
    rot = 0.6 - t * 1.2;
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale * punch}) translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Tactile warm-cream dotted halftone paper substrate (GPU/CPU-fast SVG, zero heavy CSS conic-gradient rasterization)
 */
export const HalftonePaperBg: React.FC<{
  frame: number;
  withSunburst?: boolean;
  tint?: string;
}> = ({ frame, withSunburst = false, tint = '#F3EAD8' }) => {
  const rot = frame * 0.38;
  const dotDriftX = (frame * 0.6) % 28;
  const dotDriftY = (frame * 0.4) % 28;
  return (
    <AbsoluteFill style={{ backgroundColor: tint, overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <pattern
            id="halftoneDots"
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${dotDriftX}, ${dotDriftY})`}
          >
            <circle cx="14" cy="14" r="2.2" fill="rgba(30, 22, 14, 0.14)" />
          </pattern>
        </defs>
        {withSunburst && (
          <g transform={`translate(540, 820) rotate(${rot})`}>
            {Array.from({ length: 12 }).map((_, i) => {
              const a1 = (i * 30 * Math.PI) / 180;
              const a2 = ((i * 30 + 14) * Math.PI) / 180;
              const r = 1600;
              return (
                <polygon
                  key={i}
                  points={`0,0 ${Math.cos(a1) * r},${Math.sin(a1) * r} ${Math.cos(a2) * r},${Math.sin(a2) * r}`}
                  fill="rgba(232, 184, 75, 0.19)"
                />
              );
            })}
          </g>
        )}
        <rect width="1080" height="1920" fill="url(#halftoneDots)" />
        {/* Warm editorial border frame */}
        <rect
          x="24"
          y="24"
          width="1032"
          height="1872"
          fill="none"
          stroke="rgba(42, 33, 24, 0.22)"
          strokeWidth="6"
        />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Architectural blue drafting blueprint grid + CAD title block (fast SVG pattern)
 */
export const BlueprintGridBg: React.FC<{
  frame: number;
  sheetLabel: string;
  sheetNo: string;
}> = ({ frame, sheetLabel, sheetNo }) => {
  const gridDriftY = (frame * 0.5) % 100;
  return (
    <AbsoluteFill style={{ backgroundColor: '#DDEBF5', overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <pattern
            id="bpGrid"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(0, ${gridDriftY})`}
          >
            <path
              d="M 25 0 L 25 100 M 50 0 L 50 100 M 75 0 L 75 100 M 0 25 L 100 25 M 0 50 L 100 50 M 0 75 L 100 75"
              fill="none"
              stroke="rgba(24, 72, 128, 0.11)"
              strokeWidth="1"
            />
            <path
              d="M 100 0 L 0 0 0 100"
              fill="none"
              stroke="rgba(24, 72, 128, 0.24)"
              strokeWidth="1.8"
            />
          </pattern>
        </defs>
        <rect width="1080" height="1920" fill="url(#bpGrid)" />
        <rect
          x="34"
          y="34"
          width="1012"
          height="1852"
          fill="none"
          stroke="rgba(18, 52, 96, 0.45)"
          strokeWidth="2.5"
        />
      </svg>
      {/* Subtle CAD Title Block (bottom-right, above TikTok/Reels lower UI) */}
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 295,
          border: '2px solid rgba(18, 52, 96, 0.6)',
          backgroundColor: 'rgba(221, 235, 245, 0.92)',
          padding: '8px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: '#123460',
          }}
        >
          {sheetLabel}
        </span>
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#3B6594',
          }}
        >
          ARSIP DIGITAL • {sheetNo}
        </span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Dark dramatic radial spotlight with subtle SVG halftone dots (fast)
 */
export const DarkSpotlightBg: React.FC<{
  frame: number;
  accent?: string;
}> = ({ frame, accent = 'rgba(232, 184, 75, 0.18)' }) => {
  const pulse = 1 + Math.sin(frame * 0.08) * 0.06;
  return (
    <AbsoluteFill style={{ backgroundColor: '#0E0B09', overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="spotGrad" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor="rgba(14,11,9,0)" />
          </radialGradient>
          <pattern id="darkDots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="14" cy="14" r="1.6" fill="rgba(255, 244, 214, 0.07)" />
          </pattern>
        </defs>
        <ellipse cx="540" cy="800" rx={620 * pulse} ry={620 * pulse} fill="url(#spotGrad)" />
        <rect width="1080" height="1920" fill="url(#darkDots)" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Continuous floating glowing dust/ember particles (GPU-lightweight SVG, no heavy CSS boxShadow blur)
 */
export const FloatingParticles: React.FC<{
  frame: number;
  color?: string;
  count?: number;
}> = ({ frame, color = COLORS.goldLight, count = 14 }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        {Array.from({ length: count }).map((_, idx) => {
          const seed = idx * 137.5;
          const baseX = (seed * 19.3) % 1080;
          const speedY = 1.1 + (idx % 5) * 0.4;
          const y = ((1920 - ((frame * speedY + idx * 135) % 1960)) + 1960) % 1960 - 20;
          const x = baseX + Math.sin(frame * 0.035 + idx) * 28;
          const r = 3 + (idx % 3) * 2;
          const opacity = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(frame * 0.07 + idx * 1.7));
          return (
            <g key={idx} opacity={opacity}>
              <circle cx={x} cy={y} r={r * 2.4} fill={color} opacity={0.22} />
              <circle cx={x} cy={y} r={r} fill={color} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Animated yellow CAD vector trace outline over 3D scenes (signature @KisahdiBalikDesain effect)
 */
export const CadTraceFrame: React.FC<{
  frame: number;
  color?: string;
  top?: number;
  height?: number;
  label?: string;
}> = ({ frame, color = '#F9D65C', top = 470, height = 640, label }) => {
  const perimeter = 2 * (920 + height);
  const drawProgress = interpolate(frame, [4, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dashOffset = perimeter * (1 - drawProgress);
  const scanY = top + ((frame * 3.5) % height);
  const reticlePulse = 0.65 + 0.35 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        {/* Animated tracing rectangle */}
        <rect
          x="80"
          y={top}
          width="920"
          height={height}
          rx="14"
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeDasharray={perimeter}
          strokeDashoffset={dashOffset}
          opacity={0.85}
        />
        {/* Corner drafting ticks */}
        {[
          [80, top, 1, 1],
          [1000, top, -1, 1],
          [80, top + height, 1, -1],
          [1000, top + height, -1, -1],
        ].map(([cx, cy, dx, dy], i) => (
          <g key={i} opacity={drawProgress}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + dx * 32}
              y2={cy}
              stroke={color}
              strokeWidth="6"
            />
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy + dy * 32}
              stroke={color}
              strokeWidth="6"
            />
          </g>
        ))}
        {/* Subtle horizontal scan beam */}
        <line
          x1="84"
          y1={scanY}
          x2="996"
          y2={scanY}
          stroke={color}
          strokeWidth="2"
          opacity={0.22 * drawProgress}
        />
        {/* Target crosshair */}
        <circle
          cx="960"
          cy={top + 40}
          r="10"
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          opacity={reticlePulse * drawProgress}
        />
        <circle
          cx="960"
          cy={top + 40}
          r="3.5"
          fill={color}
          opacity={reticlePulse * drawProgress}
        />
      </svg>
      {label && (
        <div
          style={{
            position: 'absolute',
            top: top - 16,
            left: 112,
            padding: '4px 14px',
            backgroundColor: '#14100C',
            border: `2px solid ${color}`,
            opacity: drawProgress,
          }}
        >
          <span
            style={{
              fontFamily: jakarta.fontFamily,
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color,
            }}
          >
            {label}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * Tactile collage card pinned with corner masking tape + gentle floating motion
 */
export const MaskingTapeCard: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  rotate?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, fps, delay = 0, rotate = -1.5, style, children }) => {
  const s = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.8 },
  });
  const floatY = Math.sin((frame - delay) * 0.06) * 5;
  const floatRot = rotate + Math.sin((frame - delay) * 0.04) * 0.6;

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: '#FAF6EE',
        border: '3px solid #2A2118',
        borderRadius: 10,
        boxShadow: '0 18px 40px rgba(20, 14, 8, 0.35)',
        transform: `translateY(${(1 - s) * 60 + floatY}px) scale(${0.82 + s * 0.18}) rotate(${floatRot}deg)`,
        opacity: s,
        ...style,
      }}
    >
      {/* Top-left masking tape */}
      <div
        style={{
          position: 'absolute',
          top: -14,
          left: 22,
          width: 74,
          height: 24,
          backgroundColor: 'rgba(236, 214, 152, 0.85)',
          border: '1px solid rgba(160, 130, 70, 0.35)',
          transform: 'rotate(-14deg)',
          boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        }}
      />
      {/* Top-right masking tape */}
      <div
        style={{
          position: 'absolute',
          top: -14,
          right: 22,
          width: 74,
          height: 24,
          backgroundColor: 'rgba(236, 214, 152, 0.85)',
          border: '1px solid rgba(160, 130, 70, 0.35)',
          transform: 'rotate(12deg)',
          boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        }}
      />
      {children}
    </div>
  );
};

/**
 * Tilted editorial highlight ribbon (signature @KisahdiBalikDesain banner)
 */
export const TiltedRibbon: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  text: string;
  bg?: string;
  color?: string;
  rotate?: number;
  fontSize?: number;
}> = ({
  frame,
  fps,
  delay = 0,
  text,
  bg = COLORS.emeraldDark,
  color = COLORS.white,
  rotate = -2.2,
  fontSize = 44,
}) => {
  const s = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 11, stiffness: 240, mass: 0.7 },
  });
  return (
    <div
      style={{
        display: 'inline-block',
        padding: '10px 30px',
        backgroundColor: bg,
        border: '2px solid rgba(255,255,255,0.2)',
        boxShadow: '0 12px 28px rgba(0,0,0,0.45)',
        transform: `rotate(${rotate}deg) scale(${0.7 + s * 0.3})`,
        opacity: s,
      }}
    >
      <span
        style={{
          fontFamily: oswald.fontFamily,
          fontSize,
          fontWeight: 700,
          letterSpacing: '0.06em',
          color,
          textTransform: 'uppercase',
        }}
      >
        {text}
      </span>
    </div>
  );
};
