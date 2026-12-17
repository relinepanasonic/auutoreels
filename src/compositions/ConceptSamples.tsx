import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { jakarta, oswald } from '../brand/theme';

/**
 * CONCEPT 4 (10s / 300f): Pixar-Style 3D Micro-Fable Sample
 * Dramatic 3D character push-ins, 3.3s plot-twist cuts, floating golden order boxes,
 * warm cinematic glow, and bold white-to-gold pop captions.
 */
export const SampleConcept4Pixar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  // 3 rapid plot-twist acts (0-3.3s Hook | 3.3-6.7s Conflict | 6.7-10s Twist Payoff)
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const camScale =
    act === 0
      ? interpolate(localFrame, [0, 99], [1.04, 1.18], { extrapolateRight: 'clamp' })
      : act === 1
      ? interpolate(localFrame, [0, 102], [1.22, 1.08], { extrapolateRight: 'clamp' })
      : interpolate(localFrame, [0, 99], [1.0, 1.14], { extrapolateRight: 'clamp' });

  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const captions = [
    { top: 'MODAL 1 HP DOANG...', main: 'ORDERAN BISA MELEDAK?!', color: '#FDE047' },
    { top: 'AWALNYA TOKO SEPI...', main: 'CUMA 1 PEMBELI SEHARI!', color: '#F97316' },
    { top: 'BEGITU PAKE VIDEO 3D...', main: '1.200 PAKET LANGSUNG LUDES!', color: '#34D399' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A0F1E', overflow: 'hidden' }}>
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.35} />

      {/* Expressive 3D Character with Pixar-warm cinematic color grade */}
      <Loop durationInFrames={180}>
        <OffthreadVideo
          src={staticFile('3d/host_medium.mp4')}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${camScale})`,
            filter:
              act === 1
                ? 'saturate(0.75) contrast(1.12) brightness(0.85)'
                : 'saturate(1.35) contrast(1.08) brightness(1.06)',
          }}
        />
      </Loop>

      {/* Cinematic Rim Glow & Vignette */}
      <AbsoluteFill
        style={{
          background:
            act === 2
              ? 'radial-gradient(circle at 50% 45%, rgba(245,184,46,0.22) 0%, rgba(10,15,30,0.72) 85%)'
              : 'linear-gradient(180deg, rgba(10,15,30,0.72) 0%, rgba(10,15,30,0.05) 35%, rgba(10,15,30,0.86) 100%)',
        }}
      />

      {/* Floating 3D-style Emojis / Order Burst in Act 3 */}
      {act === 2 &&
        [
          { e: '📦', x: 160, y: 520, d: 0 },
          { e: '🔥', x: 860, y: 460, d: 6 },
          { e: '💰', x: 200, y: 1120, d: 12 },
          { e: '❤️', x: 840, y: 1080, d: 18 },
        ].map((item, idx) => {
          const s = spring({ frame: Math.max(0, localFrame - item.d), fps, config: { damping: 10, stiffness: 200 } });
          const bob = Math.sin(frame * 0.14 + idx) * 18;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: item.x,
                top: item.y + bob,
                fontSize: 92,
                transform: `scale(${s})`,
                filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))',
              }}
            >
              {item.e}
            </div>
          );
        })}

      {/* Concept Badge */}
      <div
        style={{
          position: 'absolute',
          top: 90,
          left: 48,
          padding: '10px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(15,23,42,0.88)',
          borderLeft: '5px solid #F5B82E',
          fontFamily: jakarta.fontFamily,
          fontSize: 22,
          fontWeight: 800,
          color: '#FDE047',
          letterSpacing: '0.1em',
        }}
      >
        CONCEPT #4 • PIXAR 3D MICRO-FABLE
      </div>

      {/* Bold Cinematic Pop Captions */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          left: 48,
          right: 48,
          textAlign: 'center',
          transform: `scale(${0.86 + pop * 0.14})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 30,
            fontWeight: 800,
            color: '#E2E8F0',
            letterSpacing: '0.12em',
            textShadow: '0 4px 18px rgba(0,0,0,0.95)',
          }}
        >
          {captions.top}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 78,
            fontWeight: 700,
            color: captions.color,
            lineHeight: 1.08,
            marginTop: 10,
            textShadow: '0 8px 28px rgba(0,0,0,0.95)',
          }}
        >
          {captions.main}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * CONCEPT 5 (10s / 300f): Kurzgesagt Flat-Vector Explainer Sample
 * Animated cute flat-vector bird flying through deep indigo cosmos,
 * orbiting geometric planets, glowing neon-emerald & gold exponential curve,
 * and vibrant geometric typography.
 */
export const SampleConcept5Kurzgesagt: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 220 } });
  const birdY = 760 + Math.sin(frame * 0.12) * 32;
  const birdX = act === 0 ? 540 : act === 1 ? 300 + localFrame * 4.5 : 540;
  const wingFlap = Math.sin(frame * 0.45) * 24;
  const orbitAngle = frame * 0.03;

  const headline = [
    { badge: 'TAHUKAH KAMU?', main: 'KENAPA VIDEO KARTUN', hi: '3X LEBIH VIRAL?', col: '#38BDF8' },
    { badge: 'OTAK MANUSIA', main: 'PROSES VISUAL', hi: '60.000X LEBIH CEPAT!', col: '#F5B82E' },
    { badge: 'HASILNYA...', main: 'RETENSI NAIK', hi: 'OMZET IKUT MELEDAK!', col: '#34D399' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B1026', overflow: 'hidden' }}>
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.35} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="kCosmos" cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.65" />
            <stop offset="60%" stopColor="#0F172A" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#070B1A" />
          </radialGradient>
          <linearGradient id="kCurve" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>

        {/* Deep Cosmic Background */}
        <rect width="1080" height="1920" fill="url(#kCosmos)" />

        {/* Twinkling Geometric Stars */}
        {[
          [140, 280, 6], [920, 340, 8], [260, 520, 5], [840, 620, 7],
          [180, 1280, 7], [900, 1340, 6], [420, 240, 5], [700, 1480, 8],
        ].map(([sx, sy, sr], idx) => (
          <circle
            key={idx}
            cx={sx}
            cy={sy}
            r={sr * (0.7 + 0.4 * Math.sin(frame * 0.1 + idx))}
            fill="#FDE047"
            opacity={0.75}
          />
        ))}

        {/* Orbiting Kurzgesagt Geometric Planet */}
        <circle
          cx={540 + Math.cos(orbitAngle) * 340}
          cy={760 + Math.sin(orbitAngle) * 190}
          r="64"
          fill="#F97316"
        />
        <ellipse
          cx={540 + Math.cos(orbitAngle) * 340}
          cy={760 + Math.sin(orbitAngle) * 190}
          rx="105"
          ry="24"
          fill="none"
          stroke="#FDE047"
          strokeWidth="10"
          transform={`rotate(-18 ${540 + Math.cos(orbitAngle) * 340} ${760 + Math.sin(orbitAngle) * 190})`}
        />

        {/* Act 3 Exponential Rocket Curve */}
        {act === 2 && (
          <path
            d="M 120 1240 Q 460 1160 940 520"
            fill="none"
            stroke="url(#kCurve)"
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray="1200"
            strokeDashoffset={interpolate(localFrame, [0, 50], [1200, 0], { extrapolateRight: 'clamp' })}
          />
        )}

        {/* Cute Kurzgesagt Flat-Vector Bird Character */}
        <g transform={`translate(${birdX}, ${birdY})`}>
          {/* Tail */}
          <polygon points="-90,10 -155,-25 -140,45" fill="#0284C7" />
          {/* Round Geometric Body */}
          <circle cx="0" cy="0" r="108" fill="#38BDF8" />
          {/* Belly Highlight */}
          <path d="M -60 40 A 85 85 0 0 0 75 35 A 95 95 0 0 1 -60 40 Z" fill="#BAE6FD" />
          {/* Animated Flapping Wing */}
          <ellipse
            cx="-18"
            cy="12"
            rx="58"
            ry="34"
            fill="#0369A1"
            transform={`rotate(${wingFlap} -18 12)`}
          />
          {/* Big Expressive Eyes */}
          <circle cx="38" cy="-22" r="24" fill="#FFFFFF" />
          <circle cx="44" cy="-22" r="12" fill="#0F172A" />
          <circle cx="48" cy="-26" r="4" fill="#FFFFFF" />
          {/* Bright Amber Beak */}
          <polygon points="96,-14 148,4 96,22" fill="#F5B82E" />
          {/* Little Feet */}
          <line x1="-20" y1="106" x2="-30" y2="146" stroke="#F5B82E" strokeWidth="10" strokeLinecap="round" />
          <line x1="20" y1="106" x2="30" y2="146" stroke="#F5B82E" strokeWidth="10" strokeLinecap="round" />
        </g>
      </svg>

      {/* Top Concept Badge */}
      <div
        style={{
          position: 'absolute',
          top: 90,
          left: 48,
          padding: '10px 22px',
          borderRadius: 999,
          backgroundColor: 'rgba(15,23,42,0.88)',
          border: '2px solid #38BDF8',
          fontFamily: jakarta.fontFamily,
          fontSize: 22,
          fontWeight: 800,
          color: '#7DD3FC',
          letterSpacing: '0.1em',
        }}
      >
        CONCEPT #5 • KURZGESAGT FLAT-VECTOR
      </div>

      {/* Crisp Geometric Caption Card */}
      <div
        style={{
          position: 'absolute',
          bottom: 220,
          left: 48,
          right: 48,
          textAlign: 'center',
          transform: `translateY(${(1 - pop) * 30}px) scale(${0.92 + pop * 0.08})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '8px 24px',
            borderRadius: 999,
            backgroundColor: headline.col,
            fontFamily: jakarta.fontFamily,
            fontSize: 24,
            fontWeight: 900,
            color: '#070B1A',
            letterSpacing: '0.12em',
          }}
        >
          {headline.badge}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 70,
            fontWeight: 700,
            color: '#FFFFFF',
            marginTop: 14,
            lineHeight: 1.06,
          }}
        >
          {headline.main}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 76,
            fontWeight: 700,
            color: headline.col,
            lineHeight: 1.06,
          }}
        >
          {headline.hi}
        </div>
      </div>
    </AbsoluteFill>
  );
};
