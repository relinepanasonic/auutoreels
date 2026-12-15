import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, oswald } from '../brand/theme';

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

export const WordCaptions: React.FC<{ chunks: CaptionChunk[] }> = ({ chunks }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const activeChunk = chunks.find(
    (c) => timeSec >= c.start - 0.04 && timeSec <= c.end + 0.14
  );

  if (!activeChunk) return null;

  const chunkStartFrame = Math.floor(activeChunk.start * fps);
  const pop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 14, stiffness: 280, mass: 0.55 },
  });

  // Progress bar across the current chunk (architectural CAD tick underline)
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
        bottom: 430, // Cross-platform safe zone for IG Reels, TikTok, and YouTube Shorts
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
          borderRadius: 16,
          backgroundColor: 'rgba(12, 9, 7, 0.90)',
          border: '1.5px solid rgba(232, 184, 75, 0.38)',
          boxShadow: '0 14px 34px rgba(0,0,0,0.68)',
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

          let color = isSpoken ? COLORS.white : 'rgba(247, 245, 240, 0.42)';
          if (w.highlight && isSpoken) {
            color = isCurrent ? COLORS.goldLight : COLORS.orange;
          } else if (isCurrent) {
            color = COLORS.gold;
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
                  ? '0 0 20px rgba(232, 184, 75, 0.55)'
                  : '0 2px 6px rgba(0,0,0,0.85)',
                transform: `scale(${scale}) translateY(${isCurrent ? -2 : 0}px)`,
                display: 'inline-block',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>

      {/* Subtle CAD-style dimension tick underline (inspired by @KisahdiBalikDesain) */}
      <div
        style={{
          marginTop: 8,
          display: 'flex',
          alignItems: 'center',
          width: `${Math.round(chunkProgress * 360)}px`,
          opacity: 0.85,
        }}
      >
        <div style={{ width: 2.5, height: 10, backgroundColor: COLORS.gold }} />
        <div style={{ flex: 1, height: 2.5, backgroundColor: COLORS.gold }} />
        <div style={{ width: 2.5, height: 10, backgroundColor: COLORS.gold }} />
      </div>
    </div>
  );
};
