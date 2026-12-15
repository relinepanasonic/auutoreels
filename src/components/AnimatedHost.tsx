import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, jakarta } from '../brand/theme';
import { CaptionChunk } from './WordCaptions';

/**
 * Reusable 2D Animated Indonesian Explainer Host ("Mas Digital")
 * - Lip-syncs dynamically whenever a word in `chunks` is actively spoken
 * - Blinks naturally every ~3.2s
 * - Nods head and raises pointing hand on highlighted keywords
 * - Lightweight pure SVG so Remotion renders fast!
 */
export const AnimatedHost: React.FC<{
  chunks: CaptionChunk[];
  side?: 'left' | 'right';
}> = ({ chunks, side = 'left' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  // Check if narrator is speaking right now & if current word is highlighted
  let isSpeaking = false;
  let isHighlight = false;
  for (const c of chunks) {
    if (timeSec >= c.start - 0.03 && timeSec <= c.end + 0.05) {
      for (const w of c.words) {
        if (timeSec >= w.start - 0.02 && timeSec <= w.end + 0.04) {
          isSpeaking = true;
          isHighlight = w.highlight;
          break;
        }
      }
      break;
    }
  }

  // Entrance spring
  const enter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  // Natural blinking every ~95 frames (3.1s) for 4 frames
  const blinkCycle = frame % 96;
  const isBlinking = blinkCycle >= 90 && blinkCycle <= 93;

  // Dynamic lip-sync mouth openness when speaking
  const mouthWave = isSpeaking ? Math.abs(Math.sin(frame * 0.72)) : 0;
  const mouthHeight = isSpeaking ? 4 + mouthWave * 11 : 2.5;
  const mouthWidth = isSpeaking ? 16 + Math.cos(frame * 0.55) * 4 : 16;

  // Expressive head nod + gentle body bounce when speaking
  const headTilt = isSpeaking
    ? Math.sin(frame * 0.24) * (isHighlight ? 5.5 : 3.0)
    : Math.sin(frame * 0.06) * 1.2;
  const bodyBob = isSpeaking
    ? Math.sin(frame * 0.35) * 3.5
    : Math.sin(frame * 0.08) * 1.5;

  // Animated gesturing hand (raises & points up on highlighted words!)
  const handRaise = isHighlight
    ? -16 - Math.abs(Math.sin(frame * 0.45)) * 10
    : isSpeaking
      ? -6 + Math.sin(frame * 0.3) * 5
      : 4;
  const handRot = isHighlight ? -14 + Math.sin(frame * 0.5) * 8 : 4;

  // Audio ring pulse
  const ringPulse = isSpeaking ? 1 + mouthWave * 0.06 : 1;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 185, // Cleanly below captions (bottom: 430) & above bottom Reels/Shorts UI bar
        left: side === 'left' ? 42 : undefined,
        right: side === 'right' ? 42 : undefined,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        transform: `translateY(${(1 - enter) * 60}px) scale(${0.75 + enter * 0.25})`,
        opacity: enter,
        pointerEvents: 'none',
      }}
    >
      {/* Circular Editorial Presenter Portrait */}
      <div
        style={{
          position: 'relative',
          width: 176,
          height: 176,
          borderRadius: '50%',
          backgroundColor: '#132420',
          border: `4px solid ${isHighlight ? COLORS.gold : COLORS.emerald}`,
          boxShadow: '0 10px 26px rgba(0,0,0,0.6)',
          overflow: 'hidden',
          transform: `scale(${ringPulse})`,
        }}
      >
        <svg width="176" height="176" viewBox="0 0 180 180">
          {/* Soft warm studio backdrop inside circle */}
          <circle cx="90" cy="90" r="90" fill="#182C26" />
          <circle cx="90" cy="70" r="64" fill="rgba(232,184,75,0.12)" />

          {/* Animated Torso & Smart-Casual Emerald Jacket */}
          <g transform={`translate(0, ${bodyBob})`}>
            {/* Shoulders / Jacket */}
            <path
              d="M 28 182 C 32 136, 56 126, 90 126 C 124 126, 148 136, 152 182 Z"
              fill="#1E9E7A"
              stroke="#0B221B"
              strokeWidth="3.5"
            />
            {/* Inner Cream Shirt V-neck */}
            <polygon points="74,126 90,162 106,126" fill="#FAF6EE" />
            {/* Gold collar lapel accent */}
            <path d="M 70 127 L 86 158 L 76 164 L 58 134 Z" fill="#0B3A2C" />
            <path d="M 110 127 L 94 158 L 104 164 L 122 134 Z" fill="#0B3A2C" />
            {/* Neck */}
            <rect x="78" y="106" width="24" height="24" rx="8" fill="#D99B72" />

            {/* Animated Head Group */}
            <g transform={`translate(90, 82) rotate(${headTilt}) translate(-90, -82)`}>
              {/* Ears */}
              <circle cx="52" cy="82" r="9" fill="#D99B72" stroke="#2A1B12" strokeWidth="2.5" />
              <circle cx="128" cy="82" r="9" fill="#D99B72" stroke="#2A1B12" strokeWidth="2.5" />

              {/* Face */}
              <rect
                x="55"
                y="42"
                width="70"
                height="74"
                rx="32"
                fill="#E5AA82"
                stroke="#2A1B12"
                strokeWidth="3"
              />

              {/* Stylish Indonesian Modern Hair */}
              <path
                d="M 52 72 C 50 38, 72 24, 96 26 C 118 28, 132 42, 129 72 C 122 56, 108 50, 90 50 C 70 50, 60 56, 52 72 Z"
                fill="#1D1714"
              />
              <path
                d="M 64 38 Q 86 24, 114 38"
                fill="none"
                stroke="#3A2F2A"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Eyebrows (raise slightly on highlight) */}
              <path
                d={`M 67 ${isHighlight ? 64 : 67} Q 75 ${isHighlight ? 61 : 64}, 83 ${isHighlight ? 65 : 67}`}
                fill="none"
                stroke="#1D1714"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={`M 97 ${isHighlight ? 65 : 67} Q 105 ${isHighlight ? 61 : 64}, 113 ${isHighlight ? 64 : 67}`}
                fill="none"
                stroke="#1D1714"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Eyes (with natural blinking) */}
              {isBlinking ? (
                <>
                  <line x1="69" y1="77" x2="82" y2="77" stroke="#1D1714" strokeWidth="3" strokeLinecap="round" />
                  <line x1="98" y1="77" x2="111" y2="77" stroke="#1D1714" strokeWidth="3" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="75" cy="77" r="4.5" fill="#1D1714" />
                  <circle cx="76.5" cy="75.5" r="1.4" fill="#FFFFFF" />
                  <circle cx="105" cy="77" r="4.5" fill="#1D1714" />
                  <circle cx="106.5" cy="75.5" r="1.4" fill="#FFFFFF" />
                </>
              )}

              {/* Modern Round Glasses */}
              <circle cx="75" cy="77" r="12" fill="rgba(255,255,255,0.08)" stroke="#E8B84B" strokeWidth="2.5" />
              <circle cx="105" cy="77" r="12" fill="rgba(255,255,255,0.08)" stroke="#E8B84B" strokeWidth="2.5" />
              <line x1="87" y1="77" x2="93" y2="77" stroke="#E8B84B" strokeWidth="2.5" />

              {/* Audio-Reactive Lip-Sync Mouth */}
              {isSpeaking ? (
                <ellipse
                  cx="90"
                  cy="98"
                  rx={mouthWidth * 0.5}
                  ry={mouthHeight * 0.5}
                  fill="#6E221D"
                  stroke="#2A1B12"
                  strokeWidth="2"
                />
              ) : (
                <path
                  d="M 81 97 Q 90 103, 99 97"
                  fill="none"
                  stroke="#2A1B12"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}
            </g>

            {/* Animated Explaining Hand (gestures upward when emphasizing) */}
            <g transform={`translate(142, ${142 + handRaise}) rotate(${handRot})`}>
              <circle cx="0" cy="0" r="13" fill="#E5AA82" stroke="#2A1B12" strokeWidth="2.5" />
              {/* Pointing index finger */}
              <rect x="-4" y="-22" width="7" height="16" rx="3.5" fill="#E5AA82" stroke="#2A1B12" strokeWidth="2" />
            </g>
          </g>
        </svg>
      </div>

      {/* Live Speaking Indicator Badge */}
      <div
        style={{
          padding: '8px 16px',
          borderRadius: 999,
          backgroundColor: 'rgba(14, 11, 9, 0.85)',
          border: `1.5px solid ${isHighlight ? COLORS.gold : 'rgba(94,234,212,0.5)'}`,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: isSpeaking ? '#2DD4A3' : '#94A3B8',
          }}
        />
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: COLORS.goldLight,
          }}
        >
          HOST ARSIP
        </span>
      </div>
    </div>
  );
};
