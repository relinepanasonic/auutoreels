import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, oswald } from '../brand/theme';
import { BrandKit } from '../engine/types';
import { resolveBrandPalette } from '../engine/UniversalMotionGraphics';

export interface CaptionWord {
  word: string;
  start: number;
  end: number;
  highlight: boolean;
}

export interface CaptionChunk {
  start: number;
  end: number;
  words: CaptionWord[];
}

export const WordCaptions: React.FC<{ chunks: CaptionChunk[]; brand?: BrandKit }> = ({
  chunks,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const activeChunk = chunks.find(
    (c) => timeSec >= c.start - 0.04 && timeSec <= c.end + 0.14
  );

  if (!activeChunk) return null;

  const palette = brand ? resolveBrandPalette(brand) : null;
  const isLightBrand = Boolean(palette?.isLight);
  const pillBg = isLightBrand
    ? `linear-gradient(135deg, ${palette!.brand30Deep} 0%, #0A2540 100%)`
    : 'rgba(12, 9, 7, 0.90)';
  const pillBorder = isLightBrand
    ? `2.5px solid ${palette!.brand30}`
    : '1.5px solid rgba(232, 184, 75, 0.38)';
  const pillShadow = isLightBrand
    ? `0 16px 36px rgba(10, 37, 64, 0.30), 0 0 0 4px rgba(255,255,255,0.85)`
    : '0 14px 34px rgba(0,0,0,0.68)';
  const activeColor = palette ? palette.accent10Bright : COLORS.gold;
  const highlightColor = palette ? palette.accent10Bright : COLORS.orange;
  const underlineColor = palette ? palette.brand30 : COLORS.gold;

  const chunkStartFrame = Math.floor(activeChunk.start * fps);
  const pop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 14, stiffness: 280, mass: 0.55 },
  });

  const chunkProgress = interpolate(
    timeSec,
    [activeChunk.start, Math.max(activeChunk.start + 0.05, activeChunk.end)],
    [0.12, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: 56,
        right: 56,
        bottom: 400,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 45,
        transform: `scale(${0.9 + pop * 0.1}) translateY(${(1 - pop) * 14}px)`,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '8px 15px',
          padding: '16px 32px',
          borderRadius: 18,
          background: pillBg,
          border: pillBorder,
          boxShadow: pillShadow,
          maxWidth: 950,
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isSpoken = timeSec >= w.start - 0.03;
          const isCurrent = timeSec >= w.start - 0.03 && timeSec <= w.end + 0.08;
          const wordStartFrame = Math.floor(w.start * fps);
          const wordPop = isSpoken
            ? spring({
                frame: Math.max(0, frame - wordStartFrame),
                fps,
                config: { damping: 12, stiffness: 320, mass: 0.45 },
              })
            : 0;

          let color = isSpoken ? '#FFFFFF' : 'rgba(255, 255, 255, 0.48)';
          if (w.highlight && isSpoken) {
            color = highlightColor;
          } else if (isCurrent) {
            color = activeColor;
          }

          const scale = isCurrent ? 1 + wordPop * 0.09 : 1;

          return (
            <span
              key={`${idx}-${w.word}`}
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 54,
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: '0.02em',
                textTransform: 'uppercase',
                color,
                textShadow: isCurrent
                  ? `0 0 22px ${activeColor}88`
                  : '0 2px 6px rgba(0,0,0,0.65)',
                transform: `scale(${scale}) translateY(${isCurrent ? -2 : 0}px)`,
                display: 'inline-block',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>

      {/* Brand-matched animated progress tick underline */}
      <div
        style={{
          marginTop: 10,
          display: 'flex',
          alignItems: 'center',
          width: `${Math.round(chunkProgress * 380)}px`,
          opacity: 0.92,
        }}
      >
        <div style={{ width: 3, height: 10, backgroundColor: underlineColor }} />
        <div
          style={{
            flex: 1,
            height: 3.5,
            background: `linear-gradient(90deg, ${underlineColor} 0%, ${activeColor} 100%)`,
          }}
        />
        <div style={{ width: 3, height: 10, backgroundColor: activeColor }} />
      </div>
    </div>
  );
};
