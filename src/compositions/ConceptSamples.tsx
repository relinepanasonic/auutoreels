import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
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
 * SHARED CINEMATIC ART STAGE: Animates 2 studio-grade 9:16 artworks with
 * organic Ken Burns camera motion, subtle parallax sway, whip-zoom transition,
 * and floating atmospheric particles so every frame feels alive like cinema.
 * ============================================================================ */
const CinematicArtStage: React.FC<{
  img1: string;
  img2: string;
  particleColor: string;
  flashColor?: string;
  vignette?: 'dark' | 'cream';
}> = ({ img1, img2, particleColor, flashColor = '#FFFFFF', vignette = 'dark' }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const switchFrame = Math.floor(durationInFrames * 0.5);
  const transDur = 12;

  const isSecond = frame >= switchFrame;
  const local1 = Math.min(frame, switchFrame + transDur);
  const local2 = Math.max(0, frame - switchFrame);

  // Smooth Ken Burns push-in + subtle camera sway
  const scale1 = interpolate(local1, [0, switchFrame], [1.03, 1.13], { extrapolateRight: 'clamp' });
  const tx1 = Math.sin(frame * 0.035) * 14 - interpolate(local1, [0, switchFrame], [0, 18], { extrapolateRight: 'clamp' });
  const ty1 = Math.cos(frame * 0.028) * 10;

  const scale2 = interpolate(local2, [0, durationInFrames - switchFrame], [1.14, 1.04], { extrapolateRight: 'clamp' });
  const tx2 = Math.sin(frame * 0.038 + 1.2) * 14 + interpolate(local2, [0, durationInFrames - switchFrame], [-16, 12], { extrapolateRight: 'clamp' });
  const ty2 = Math.cos(frame * 0.03 + 0.8) * 10;

  // Whip-zoom punch + crossfade at midpoint
  const scene2Opacity = interpolate(frame, [switchFrame - 4, switchFrame + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const whipPunch = interpolate(
    frame,
    [switchFrame - 6, switchFrame, switchFrame + 8],
    [1, 1.08, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const flashOpacity = interpolate(
    frame,
    [switchFrame - 4, switchFrame + 1, switchFrame + 10],
    [0, 0.35, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // 14 subtle floating atmospheric motes
  const particles = Array.from({ length: 14 }, (_, i) => {
    const px = ((i * 197 + 80) % 980) + 50;
    const py = (((i * 263 + 120) - frame * (1.2 + (i % 4) * 0.55)) % 1920 + 1920) % 1920;
    const r = 4 + (i % 4) * 2.5;
    const op = 0.18 + Math.sin(frame * 0.08 + i) * 0.14;
    return { px, py, r, op };
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Scene 1 Artwork */}
      {frame <= switchFrame + 12 && (
        <Img
          src={staticFile(img1)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${tx1}px, ${ty1}px) scale(${scale1 * whipPunch})`,
          }}
        />
      )}

      {/* Scene 2 Artwork */}
      {isSecond || frame >= switchFrame - 6 ? (
        <Img
          src={staticFile(img2)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: scene2Opacity,
            transform: `translate(${tx2}px, ${ty2}px) scale(${scale2 * whipPunch})`,
          }}
        />
      ) : null}

      {/* Floating Atmospheric Particles */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {particles.map((p, idx) => (
          <circle key={idx} cx={p.px} cy={p.py} r={p.r} fill={particleColor} opacity={Math.max(0.05, p.op)} />
        ))}
      </svg>

      {/* Depth Vignette / Caption Readability Scrim */}
      {vignette === 'dark' ? (
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(10,12,20,0.62) 0%, rgba(10,12,20,0.04) 26%, rgba(10,12,20,0.06) 58%, rgba(10,12,20,0.86) 100%)',
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(250,246,238,0.88) 0%, rgba(250,246,238,0.52) 25%, rgba(250,246,238,0) 40%)',
          }}
        />
      )}

      {/* Midpoint Transition Light Flash */}
      {flashOpacity > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: flashColor, opacity: flashOpacity }} />
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * CONCEPT #1: 2.5D CARTOON DIORAMA STORYTELLER (STUDIO-GRADE ORIGINAL)
 * Warm 3D office diorama + expressive cartoon cutout character
 * ============================================================================ */
export const SampleConcept1Diorama: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t1 = Math.floor(durationInFrames / 3);
  const t2 = Math.floor((durationInFrames * 2) / 3);
  const act = frame < t1 ? 0 : frame < t2 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - t1 : frame - t2;

  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 240 } });

  const lines = [
    { badge: 'CONCEPT #1 • 2.5D DIORAMA', main: 'CARTOON DIORAMA', sub: 'Halo! Saya karakter 2.5D kamu!' },
    { badge: 'DRAMA KANTOR & UMKM', main: 'LANGSUNG RELATE!', sub: 'Ekspresi tajam + properti 3D nyata' },
    { badge: 'RETENSI TINGGI', main: 'NONTON SAMPAI HABIS!', sub: 'Juara untuk cerita bisnis & finansial' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#2A1810', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c1.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      <CinematicArtStage
        img1="samples_art/c1_1.jpg"
        img2="samples_art/c1_2.jpg"
        particleColor="#FDE047"
        flashColor="#FEF08A"
        vignette="dark"
      />

      {/* Top Concept Tag */}
      <div
        style={{
          position: 'absolute',
          top: 84,
          left: 48,
          padding: '10px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(15,23,42,0.88)',
          borderLeft: '5px solid #F97316',
          fontFamily: jakarta.fontFamily,
          fontSize: 22,
          fontWeight: 800,
          color: '#FDE047',
          letterSpacing: '0.1em',
        }}
      >
        CONCEPT #1 • 2.5D DIORAMA
      </div>

      {/* Bold White Black-Stroked Center Pop Caption */}
      <div
        style={{
          position: 'absolute',
          bottom: 220,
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
            fontSize: 22,
            fontWeight: 900,
            color: '#0F172A',
          }}
        >
          {lines.badge}
        </div>
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 80,
            fontWeight: 700,
            color: '#FFFFFF',
            marginTop: 12,
            lineHeight: 1.06,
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
            marginTop: 10,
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
 * CONCEPT #2: 2D STICKMAN-LORE STORYTELLER (STUDIO-GRADE ORIGINAL)
 * Anime-shaded stickman in batik hoodie inside dramatic lantern-lit worlds
 * ============================================================================ */
export const SampleConcept2Stickman: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t1 = Math.floor(durationInFrames / 3);
  const t2 = Math.floor((durationInFrames * 2) / 3);
  const act = frame < t1 ? 0 : frame < t2 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - t1 : frame - t2;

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

      <CinematicArtStage
        img1="samples_art/c2_1.jpg"
        img2="samples_art/c2_2.jpg"
        particleColor="#FB923C"
        flashColor="#FDBA74"
        vignette="dark"
      />

      {/* Top Concept Tag */}
      <div
        style={{
          position: 'absolute',
          top: 84,
          left: 48,
          padding: '10px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(15,23,42,0.88)',
          borderLeft: '5px solid #EF4444',
          fontFamily: jakarta.fontFamily,
          fontSize: 22,
          fontWeight: 800,
          color: '#FCA5A5',
          letterSpacing: '0.1em',
        }}
      >
        CONCEPT #2 • STICKMAN LORE
      </div>

      {/* Bold Yellow Black-Stroked Center Subtitles */}
      <div
        style={{
          position: 'absolute',
          bottom: 220,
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
 * CONCEPT #3: HAND-DRAWN SKETCHBOOK FABLE (STUDIO-GRADE ORIGINAL)
 * Master ink & watercolor golden fox on textured cream paper + editorial serif
 * ============================================================================ */
export const SampleConcept3Sketchbook: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t1 = Math.floor(durationInFrames / 3);
  const t2 = Math.floor((durationInFrames * 2) / 3);
  const act = frame < t1 ? 0 : frame < t2 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - t1 : frame - t2;

  const fade = interpolate(localFrame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
  const slideY = interpolate(localFrame, [0, 14], [14, 0], { extrapolateRight: 'clamp' });

  const narration = [
    'Concept 3: Sketchbook Fable.\nIlustrasi tinta tangan yang hangat & menyentuh.',
    'Gaya dongeng visual ini membangun\nkedekatan emosi yang dalam dengan penonton.',
    'Hasilnya? Penonton rajin SAVE\ndan SHARE kontenmu ke orang terdekat.',
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAF6EE', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c3.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.16} />

      <CinematicArtStage
        img1="samples_art/c3_1.jpg"
        img2="samples_art/c3_2.jpg"
        particleColor="#D97706"
        flashColor="#FFFDF8"
        vignette="cream"
      />

      {/* Clean Editorial Top Narration Text in the Clean Cream Top 30% */}
      <div
        style={{
          position: 'absolute',
          top: 130,
          left: 68,
          right: 68,
          textAlign: 'center',
          opacity: fade,
          transform: `translateY(${slideY}px)`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            marginBottom: 18,
            padding: '7px 20px',
            borderRadius: 999,
            backgroundColor: 'rgba(250,246,238,0.85)',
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
            fontSize: 48,
            fontWeight: 700,
            color: '#1C1917',
            lineHeight: 1.28,
            whiteSpace: 'pre-line',
            textShadow: '0 2px 14px rgba(250,246,238,0.95)',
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
 * CONCEPT #5: FLAT-VECTOR HUMAN EXPLAINER (STUDIO-GRADE ORIGINAL — 100% HUMAN!)
 * Stylized modern flat-vector human presenter + glowing indigo-teal infographic studio
 * ============================================================================ */
export const SampleConcept5VectorHuman: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t1 = Math.floor(durationInFrames / 3);
  const t2 = Math.floor((durationInFrames * 2) / 3);
  const act = frame < t1 ? 0 : frame < t2 ? 1 : 2;
  const localFrame = act === 0 ? frame : act === 1 ? frame - t1 : frame - t2;

  const pop = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 220 } });

  const headline = [
    { badge: 'CONCEPT #5', main: 'FLAT-VECTOR HUMAN', hi: 'MODERN & BERSIH!', col: '#38BDF8' },
    { badge: 'EDUKASI & DATA', main: 'ANGKA & GRAFIK', hi: 'MUDAH DIPAHAMI!', col: '#F5B82E' },
    { badge: 'COCOK UNTUK', main: 'BRAND & KORPORAT', hi: 'PROFESIONAL & TRUST!', col: '#34D399' },
  ][act];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B1124', overflow: 'hidden' }}>
      <Audio src={staticFile('samples_vo/c5.mp3')} volume={1.0} />
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.18} />

      <CinematicArtStage
        img1="samples_art/c5_1.jpg"
        img2="samples_art/c5_2.jpg"
        particleColor="#38BDF8"
        flashColor="#BAE6FD"
        vignette="dark"
      />

      {/* Top Concept Badge */}
      <div
        style={{
          position: 'absolute',
          top: 84,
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
            textShadow: '0 6px 24px rgba(0,0,0,0.9)',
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
            textShadow: '0 6px 24px rgba(0,0,0,0.9)',
          }}
        >
          {headline.hi}
        </div>
      </div>
    </AbsoluteFill>
  );
};
