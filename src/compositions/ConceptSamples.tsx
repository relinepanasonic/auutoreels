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
import { jakarta, oswald, playfair } from '../brand/theme';

/* ============================================================================
 * CONCEPT #1 (10s / 300f): 2.5D CARTOON DIORAMA STORYTELLER (100% ORIGINAL)
 * Expressive thick-outlined cartoon character inside a warm 3D office diorama
 * ============================================================================ */
export const SampleConcept1Diorama: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const bob = Math.sin(frame * 0.14) * 8;
  const talkOpen = 6 + Math.abs(Math.sin(frame * 0.45)) * 18;
  const waveAngle = -18 + Math.sin(frame * 0.25) * 24;
  const blink = frame % 90 > 85 ? 0.15 : 1;
  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 240 } });

  const lines = [
    { badge: 'CONCEPT #1', main: 'CARTOON DIORAMA', sub: 'Halo! Saya karakter 2.5D kamu!' },
    { badge: 'DRAMA KANTOR & UMKM', main: 'LANGSUNG RELATE!', sub: 'Ekspresi tajam + properti 3D nyata' },
    { badge: 'RETENSI TINGGI', main: 'NONTON SAMPAI HABIS!', sub: 'Juara untuk cerita bisnis & finansial' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#2A1810', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c1.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      {/* Warm 3D-Perspective Office Diorama SVG */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="c1Wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#9A3412" />
          </linearGradient>
        </defs>
        {/* Warm Textured Office Wall */}
        <rect width="1080" height="1320" fill="url(#c1Wall)" />
        {/* Floor */}
        <polygon points="0,1320 1080,1320 1080,1920 0,1920" fill="#1E293B" />
        {/* Office Wall Calendar */}
        <g transform="translate(120, 260)">
          <rect width="230" height="270" rx="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="8" />
          <rect width="230" height="62" rx="10" fill="#DC2626" />
          <text x="115" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">DESEMBER</text>
          <text x="115" y="145" textAnchor="middle" fill="#0F172A" fontSize="64" fontWeight="900">28</text>
          <text x="115" y="210" textAnchor="middle" fill="#64748B" fontSize="22" fontWeight="700">GAJIAN &amp; BONUS</text>
        </g>

        {/* Floating Pop Badge (Rp500.000) */}
        <g transform={`translate(560, ${280 + Math.sin(frame * 0.1) * 12}) scale(${0.92 + pop * 0.08})`}>
          <rect x="0" y="0" width="380" height="110" rx="22" fill="#450A0A" stroke="#FDE047" strokeWidth="7" />
          <text x="190" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="50" fontWeight="900">Rp500.000</text>
        </g>

        {/* Expressive 2.5D Thick-Outlined Cartoon Character */}
        <g transform={`translate(540, ${880 + bob})`}>
          {/* Office Uniform Torso */}
          <rect x="-125" y="95" width="250" height="310" rx="95" fill="#1D4ED8" stroke="#0F172A" strokeWidth="14" />
          {/* Collar & Name Tag */}
          <polygon points="-45,98 0,155 45,98" fill="#FFFFFF" stroke="#0F172A" strokeWidth="8" />
          <rect x="25" y="205" width="76" height="36" rx="8" fill="#FEF08A" stroke="#0F172A" strokeWidth="5" />
          {/* Left Arm (Waving / Gesturing) */}
          <g transform={`translate(-120, 165) rotate(${waveAngle})`}>
            <line x1="0" y1="0" x2="-150" y2="-110" stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
            <circle cx="-155" cy="-115" r="28" fill="#FDE68A" stroke="#0F172A" strokeWidth="10" />
          </g>
          {/* Right Arm */}
          <line x1="120" y1="165" x2="210" y2="275" stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
          {/* Big Round Cartoon Head */}
          <circle cx="0" cy="-65" r="165" fill="#FDE68A" stroke="#0F172A" strokeWidth="14" />
          {/* Hair Cap */}
          <path d="M -162 -95 C -160 -240 160 -240 162 -95 C 95 -140 -95 -140 -162 -95 Z" fill="#1E1B18" stroke="#0F172A" strokeWidth="12" />
          {/* Expressive Eyes */}
          <ellipse cx="-55" cy="-65" rx="22" ry={30 * blink} fill="#0F172A" />
          <ellipse cx="55" cy="-65" rx="22" ry={30 * blink} fill="#0F172A" />
          <circle cx="-48" cy="-76" r="7" fill="#FFFFFF" />
          <circle cx="62" cy="-76" r="7" fill="#FFFFFF" />
          {/* Expressive Eyebrows */}
          <line x1="-95" y1="-115" x2="-22" y2={act === 1 ? -96 : -118} stroke="#0F172A" strokeWidth="14" strokeLinecap="round" />
          <line x1="22" y1={act === 1 ? -96 : -118} x2="95" y2="-115" stroke="#0F172A" strokeWidth="14" strokeLinecap="round" />
          {/* Animated Talking Mouth */}
          <ellipse cx="0" cy="18" rx="40" ry={talkOpen} fill="#7F1D1D" stroke="#0F172A" strokeWidth="10" />
        </g>

        {/* 3D Front Office Desk */}
        <polygon points="80,1290 1000,1290 1060,1520 20,1520" fill="#1E3A8A" stroke="#0F172A" strokeWidth="12" />
        <rect x="80" y="1520" width="920" height="400" fill="#172554" />
      </svg>

      {/* Bold White Black-Stroked Center Pop Caption */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          left: 48,
          right: 48,
          textAlign: 'center',
          transform: `scale(${0.88 + pop * 0.12})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '8px 22px',
            borderRadius: 999,
            backgroundColor: '#FDE047',
            border: '4px solid #0F172A',
            fontFamily: jakarta.fontFamily,
            fontSize: 24,
            fontWeight: 900,
            color: '#0F172A',
          }}
        >
          {lines.badge}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 82,
            fontWeight: 700,
            color: '#FFFFFF',
            marginTop: 12,
            textShadow: '5px 5px 0 #000, -4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000',
          }}
        >
          {lines.main}
        </div>
        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 28,
            fontWeight: 800,
            color: '#FEF08A',
            marginTop: 8,
            textShadow: '3px 3px 0 #000',
          }}
        >
          {lines.sub}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CONCEPT #2 (10s / 300f): 2D STICKMAN-LORE STORYTELLER (100% ORIGINAL)
 * Round white head, anime eyes, blush cheeks, thin stick limbs + emerald hoodie
 * ============================================================================ */
export const SampleConcept2Stickman: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const bob = Math.sin(frame * 0.16) * 10;
  const talkOpen = 5 + Math.abs(Math.sin(frame * 0.48)) * 17;
  const armWave = Math.sin(frame * 0.28) * 28;
  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 240 } });

  const lines = [
    { main: 'CONCEPT 2: STICKMAN LORE', sub: 'Karakter simpel + ekspresi anime tajam!' },
    { main: 'JUARA CERITA SEJARAH', sub: 'Drama bisnis & rivalitas brand jadi seru' },
    { main: 'RETENSI MELONJAK!', sub: 'Cepat dicerna • Bikin penonton nagih' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#181010', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c2.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="c2Lantern" cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#991B1B" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0C0A09" />
          </radialGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#c2Lantern)" />

        {/* Atmospheric Night Street Glowing Lanterns */}
        {[
          [160, 320], [290, 440], [820, 340], [920, 480],
        ].map(([lx, ly], i) => (
          <g key={i} transform={`translate(${lx}, ${ly + Math.sin(frame * 0.08 + i) * 8})`}>
            <ellipse cx="0" cy="0" rx="52" ry="70" fill="#EF4444" opacity="0.28" />
            <rect x="-28" y="-42" width="56" height="84" rx="22" fill="#F97316" stroke="#450A0A" strokeWidth="6" />
            <rect x="-20" y="-48" width="40" height="12" fill="#1C1917" />
            <rect x="-20" y="36" width="40" height="12" fill="#1C1917" />
          </g>
        ))}

        {/* Stickman-Anime Character */}
        <g transform={`translate(540, ${840 + bob})`}>
          {/* Thin Black Stick Legs */}
          <line x1="-45" y1="360" x2="-65" y2="590" stroke="#09090B" strokeWidth="16" strokeLinecap="round" />
          <line x1="45" y1="360" x2="65" y2="590" stroke="#09090B" strokeWidth="16" strokeLinecap="round" />
          {/* Thin Black Stick Arms */}
          <g transform={`translate(-105, 130) rotate(${armWave})`}>
            <line x1="0" y1="0" x2="-145" y2="120" stroke="#09090B" strokeWidth="16" strokeLinecap="round" />
          </g>
          <g transform={`translate(105, 130) rotate(${-armWave * 0.7})`}>
            <line x1="0" y1="0" x2="145" y2="-80" stroke="#09090B" strokeWidth="16" strokeLinecap="round" />
          </g>
          {/* Detailed Emerald-Slate Hoodie / Kimono Outfit */}
          <path d="M -115 95 L 115 95 L 135 375 L -135 375 Z" fill="#065F46" stroke="#09090B" strokeWidth="12" />
          <path d="M -55 95 L 0 210 L 55 95" fill="none" stroke="#ECFDF5" strokeWidth="14" />
          <rect x="-126" y="280" width="252" height="32" fill="#E2E8F0" stroke="#09090B" strokeWidth="8" />
          {/* Big Round White Stickman Head */}
          <circle cx="0" cy="-65" r="165" fill="#F8FAFC" stroke="#09090B" strokeWidth="12" />
          {/* Anime Topknot / Messy Hair */}
          <path d="M -135 -165 Q 0 -275 135 -165 Q 60 -205 0 -195 Q -60 -205 -135 -165 Z" fill="#09090B" />
          <circle cx="0" cy="-245" r="36" fill="#09090B" />
          {/* Cute Pink Blush Cheeks */}
          <ellipse cx="-90" cy="-25" rx="28" ry="14" fill="#FDA4AF" opacity="0.65" />
          <ellipse cx="90" cy="-25" rx="28" ry="14" fill="#FDA4AF" opacity="0.65" />
          {/* Sharp Anime Deadpan/Confident Eyes */}
          <ellipse cx="-55" cy="-65" rx="34" ry="20" fill="#FFFFFF" stroke="#09090B" strokeWidth="8" />
          <circle cx="-50" cy="-65" r="10" fill="#09090B" />
          <ellipse cx="55" cy="-65" rx="34" ry="20" fill="#FFFFFF" stroke="#09090B" strokeWidth="8" />
          <circle cx="60" cy="-65" r="10" fill="#09090B" />
          <line x1="-98" y1="-102" x2="-18" y2="-86" stroke="#09090B" strokeWidth="10" strokeLinecap="round" />
          <line x1="18" y1="-86" x2="98" y2="-102" stroke="#09090B" strokeWidth="10" strokeLinecap="round" />
          {/* Talking Mouth */}
          <ellipse cx="0" cy="12" rx="34" ry={talkOpen} fill="#BE123C" stroke="#09090B" strokeWidth="8" />
        </g>
      </svg>

      {/* Bold Yellow Black-Stroked Center Subtitles */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          left: 44,
          right: 44,
          textAlign: 'center',
          transform: `scale(${0.9 + pop * 0.1})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 78,
            fontWeight: 700,
            color: '#FDE047',
            lineHeight: 1.08,
            textShadow: '5px 5px 0 #000, -4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000',
          }}
        >
          {lines.main}
        </div>
        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 30,
            fontWeight: 800,
            color: '#FFFFFF',
            marginTop: 12,
            textShadow: '3px 3px 0 #000, -2px -2px 0 #000',
          }}
        >
          {lines.sub}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CONCEPT #3 (10s / 300f): HAND-DRAWN SKETCHBOOK FABLE (100% ORIGINAL)
 * Warm cream sketchbook paper, ink cross-hatching, watercolor fox + editorial top text
 * ============================================================================ */
export const SampleConcept3Sketchbook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.4 ? 0 : sec < 6.8 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 102 : frame - 204;

  const fade = interpolate(localFrame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
  const zoom = 1 + frame * 0.00035;
  const tailWag = Math.sin(frame * 0.2) * 14;
  const earBob = Math.sin(frame * 0.14) * 5;

  const narration = [
    'Concept 3: Sketchbook Fable.\nIlustrasi tinta tangan yang hangat & menyentuh.',
    'Gaya dongeng visual ini membangun\nkedekatan emosi yang dalam dengan penonton.',
    'Hasilnya? Penonton rajin SAVE\ndan SHARE kontenmu ke orang terdekat.',
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAF6EE', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c3.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.16} />

      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})` }}
      >
        <defs>
          <radialGradient id="c3GoldWash" cx="50%" cy="62%" r="42%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FAF6EE" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="c3PurpleWash" cx="25%" cy="72%" r="32%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FAF6EE" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Cream Sketchbook Paper + Watercolor Washes */}
        <rect width="1080" height="1920" fill="#FAF6EE" />
        <rect width="1080" height="1920" fill="url(#c3GoldWash)" />
        <rect width="1080" height="1920" fill="url(#c3PurpleWash)" />

        {/* Sketchy Hand-Drawn Ground Lines */}
        <path d="M 80 1420 Q 540 1370 1000 1435" fill="none" stroke="#1C1917" strokeWidth="5" strokeDasharray="24 8" />
        <path d="M 140 1455 Q 520 1425 940 1470" fill="none" stroke="#7C3AED" strokeWidth="4" opacity="0.55" />

        {/* Hand-Drawn Golden Fox Fable Character */}
        <g transform={`translate(540, ${1140 + earBob})`}>
          {/* Fluffy Watercolor Tail */}
          <g transform={`translate(-90, 120) rotate(${tailWag})`}>
            <path d="M 0 0 C -190 -40 -260 -180 -130 -240 C -40 -260 -20 -90 0 0 Z" fill="#F59E0B" stroke="#1C1917" strokeWidth="8" />
            <path d="M -180 -195 C -150 -245 -90 -245 -115 -180 Z" fill="#FFFDF8" />
          </g>
          {/* Body */}
          <ellipse cx="0" cy="115" rx="95" ry="135" fill="#F59E0B" stroke="#1C1917" strokeWidth="8" />
          <ellipse cx="18" cy="125" rx="52" ry="95" fill="#FFFDF8" />
          {/* Fox Head */}
          <polygon points="-125,-65 125,-65 0,75" fill="#F59E0B" stroke="#1C1917" strokeWidth="8" strokeLinejoin="round" />
          {/* Pointy Ears */}
          <polygon points="-115,-60 -145,-195 -30,-80" fill="#F59E0B" stroke="#1C1917" strokeWidth="8" strokeLinejoin="round" />
          <polygon points="115,-60 145,-195 30,-80" fill="#F59E0B" stroke="#1C1917" strokeWidth="8" strokeLinejoin="round" />
          {/* White Cheeks & Cute Eyes */}
          <circle cx="-42" cy="-22" r="14" fill="#1C1917" />
          <circle cx="42" cy="-22" r="14" fill="#1C1917" />
          <circle cx="-38" cy="-27" r="4" fill="#FFFFFF" />
          <circle cx="46" cy="-27" r="4" fill="#FFFFFF" />
          <circle cx="0" cy="68" r="14" fill="#1C1917" />
          {/* Sketchy Golden Sparkles */}
          <circle cx="195" cy="-120" r="18" fill="#FBBF24" opacity="0.65" />
          <circle cx="-210" cy="-80" r="14" fill="#7C3AED" opacity="0.45" />
        </g>
      </svg>

      {/* Clean Editorial Top Narration Text */}
      <div
        style={{
          position: 'absolute',
          top: 250,
          left: 72,
          right: 72,
          textAlign: 'center',
          opacity: fade,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            marginBottom: 20,
            padding: '6px 18px',
            borderRadius: 999,
            border: '2px solid #1C1917',
            fontFamily: jakarta.fontFamily,
            fontSize: 20,
            fontWeight: 800,
            color: '#1C1917',
            letterSpacing: '0.12em',
          }}
        >
          CONCEPT #3 • SKETCHBOOK FABLE
        </div>
        <div
          style={{
            fontFamily: playfair.fontFamily,
            fontSize: 52,
            fontWeight: 700,
            color: '#1C1917',
            lineHeight: 1.28,
            whiteSpace: 'pre-line',
          }}
        >
          {narration}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CONCEPT #4 (10s / 300f): 3D PROF / PIXAR MICRO-FABLE (100% ORIGINAL)
 * Our Blender 3D Male Prof introducing Concept #4 with cinematic push-in
 * ============================================================================ */
export const SampleConcept4Pixar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const camScale = interpolate(frame, [0, 300], [1.02, 1.15], { extrapolateRight: 'clamp' });
  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 240 } });

  const captions = [
    { top: 'HALO! SAYA PROF...', main: 'CONCEPT 4: 3D STORY', color: '#FDE047' },
    { top: 'VISUAL 3D HIDUP & SINEMATIK', main: 'BRAND TAMPIL PREMIUM!', color: '#34D399' },
    { top: 'HASILNYA UNTUK BISNISMU', main: 'LANGSUNG DIPERCAYA!', color: '#F5B82E' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A0F1E', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c4.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      <Loop durationInFrames={180}>
        <OffthreadVideo
          src={staticFile('3d/host_medium.mp4')}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${camScale})`,
            filter: 'saturate(1.25) contrast(1.06)',
          }}
        />
      </Loop>

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(10,15,30,0.72) 0%, rgba(10,15,30,0.05) 35%, rgba(10,15,30,0.88) 100%)',
        }}
      />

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
        CONCEPT #4 • 3D MICRO-STORY
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 230,
          left: 48,
          right: 48,
          textAlign: 'center',
          transform: `scale(${0.88 + pop * 0.12})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 28,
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

/* ============================================================================
 * CONCEPT #5 (10s / 300f): FLAT-VECTOR HUMAN EXPLAINER (100% HUMAN — NO BIRD!)
 * Stylized modern flat-vector human presenter + clean glowing infographic charts
 * ============================================================================ */
export const SampleConcept5VectorHuman: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const act = sec < 3.3 ? 0 : sec < 6.7 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - 99 : frame - 201;

  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 220 } });
  const bob = Math.sin(frame * 0.12) * 8;
  const talkOpen = 5 + Math.abs(Math.sin(frame * 0.45)) * 14;
  const handPoint = -15 + Math.sin(frame * 0.22) * 18;

  const headline = [
    { badge: 'CONCEPT #5', main: 'FLAT-VECTOR HUMAN', hi: 'MODERN & BERSIH!', col: '#38BDF8' },
    { badge: 'EDUKASI & DATA', main: 'ANGKA & GRAFIK', hi: 'MUDAH DIPAHAMI!', col: '#F5B82E' },
    { badge: 'COCOK UNTUK', main: 'BRAND & KORPORAT', hi: 'PROFESIONAL & TRUST!', col: '#34D399' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B1124', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c5.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="c5Bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="55%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#c5Bg)" />

        {/* Clean Floating Infographic Board Behind Human Presenter */}
        <g transform="translate(540, 340)">
          <rect x="0" y="0" width="440" height="310" rx="28" fill="rgba(15,23,42,0.85)" stroke="#38BDF8" strokeWidth="5" />
          <text x="36" y="54" fill="#7DD3FC" fontSize="24" fontWeight="800">GROWTH METRICS</text>
          {[
            [45, 110, '#38BDF8'],
            [140, 165, '#10B981'],
            [235, 210, '#F5B82E'],
            [330, 230, '#34D399'],
          ].map(([bx, bh, col], i) => {
            const h = Number(bh) * interpolate(frame, [i * 10, i * 10 + 30], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return <rect key={i} x={Number(bx)} y={275 - h} width="64" height={h} rx="10" fill={String(col)} />;
          })}
        </g>

        {/* Stylized Flat-Vector Human Presenter (Friendly, Expressive, 100% Human) */}
        <g transform={`translate(390, ${880 + bob})`}>
          {/* Modern Teal Blazer / Sweater */}
          <path d="M -170 420 C -170 190 -110 130 0 130 C 110 130 170 190 170 420 Z" fill="#0D9488" />
          {/* Inner Shirt V-Neck */}
          <polygon points="-45,132 0,220 45,132" fill="#F8FAFC" />
          {/* Neck */}
          <rect x="-32" y="70" width="64" height="75" rx="24" fill="#FDBA74" />
          {/* Right Gesturing Arm Pointing to Chart */}
          <g transform={`translate(135, 220) rotate(${handPoint})`}>
            <path d="M 0 0 L 175 -115" stroke="#0D9488" strokeWidth="48" strokeLinecap="round" />
            <circle cx="195" cy="-128" r="32" fill="#FDBA74" />
          </g>
          {/* Head */}
          <rect x="-118" y="-170" width="236" height="260" rx="108" fill="#FDBA74" />
          {/* Ears */}
          <circle cx="-120" cy="-30" r="26" fill="#FB923C" />
          <circle cx="120" cy="-30" r="26" fill="#FB923C" />
          {/* Stylized Modern Hair */}
          <path d="M -126 -65 C -130 -230 130 -230 126 -65 C 85 -135 -60 -130 -126 -65 Z" fill="#1E293B" />
          {/* Modern Round Glasses */}
          <circle cx="-46" cy="-42" r="38" fill="rgba(255,255,255,0.14)" stroke="#FDE047" strokeWidth="7" />
          <circle cx="46" cy="-42" r="38" fill="rgba(255,255,255,0.14)" stroke="#FDE047" strokeWidth="7" />
          <line x1="-8" y1="-42" x2="8" y2="-42" stroke="#FDE047" strokeWidth="7" />
          {/* Eyes */}
          <circle cx="-46" cy="-42" r="10" fill="#0F172A" />
          <circle cx="46" cy="-42" r="10" fill="#0F172A" />
          {/* Talking Smile Mouth */}
          <ellipse cx="0" cy="36" rx="30" ry={talkOpen} fill="#991B1B" />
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
          backgroundColor: 'rgba(15,23,42,0.9)',
          border: '2px solid #38BDF8',
          fontFamily: jakarta.fontFamily,
          fontSize: 22,
          fontWeight: 800,
          color: '#7DD3FC',
          letterSpacing: '0.1em',
        }}
      >
        CONCEPT #5 • FLAT-VECTOR HUMAN EXPLAINER
      </div>

      {/* Bottom Kinetic Caption */}
      <div
        style={{
          position: 'absolute',
          bottom: 220,
          left: 48,
          right: 48,
          textAlign: 'center',
          transform: `translateY(${(1 - pop) * 28}px) scale(${0.92 + pop * 0.08})`,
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
            fontSize: 68,
            fontWeight: 700,
            color: '#FFFFFF',
            marginTop: 12,
            lineHeight: 1.06,
          }}
        >
          {headline.main}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 74,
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
