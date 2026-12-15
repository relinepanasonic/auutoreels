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
import { COLORS, cinzel, jakarta, oswald, playfair } from '../brand/theme';
import { FloatingParticles } from './MotionPrimitives';

const EMERALD_LIGHT = '#34D399';

export interface UnifiedBeat {
  id: string;
  label: string;
  start: number;
  end: number;
  text: string;
}

/**
 * 3D Male Prof Studio Layer — used ONLY at the Outro CTA sign-off (last ~4.5s)
 */
const StudioHostLayer: React.FC<{
  frame: number;
  durationFrames: number;
}> = ({ frame, durationFrames }) => {
  const scale = interpolate(frame, [0, Math.max(1, durationFrames)], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{ backgroundColor: '#070B12', overflow: 'hidden' }}>
      <Loop durationInFrames={180}>
        <OffthreadVideo
          src={staticFile('3d/host_medium.mp4')}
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

/**
 * Sleek Dark-Studio Educational Motion-Graphics Canvas
 * Animated midnight-navy grid + radial studio glow + floating bokeh + subtle zoom
 */
const DarkStudioCanvas: React.FC<{
  frame: number;
  accent?: string;
  gridAngle?: number;
}> = ({ frame, accent = 'rgba(16, 185, 129, 0.24)', gridAngle = 0 }) => {
  const driftY = (frame * 0.6) % 80;
  const driftX = (frame * 0.25) % 80;
  const pulse = 1 + Math.sin(frame * 0.08) * 0.07;

  return (
    <AbsoluteFill style={{ backgroundColor: '#070C14', overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="eduGlow" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor="rgba(7,12,20,0)" />
          </radialGradient>
          <pattern
            id="eduGrid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${driftX}, ${driftY}) rotate(${gridAngle})`}
          >
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="rgba(148, 163, 184, 0.095)"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        <ellipse cx="540" cy="740" rx={650 * pulse} ry={650 * pulse} fill="url(#eduGlow)" />
        <rect width="1080" height="1920" fill="url(#eduGrid)" />
        {[
          [140, 320, 44, '#F5B82E', 0.14],
          [920, 420, 52, '#38BDF8', 0.12],
          [210, 1460, 58, '#10B981', 0.12],
          [880, 1380, 46, '#F5B82E', 0.14],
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

/**
 * Rapid 3-4s Sub-Scene Wrapper — snappy spring entrance + subtle continuous zoom
 */
const MicroScene: React.FC<{
  localFrame: number;
  fps: number;
  children: React.ReactNode;
}> = ({ localFrame, fps, children }) => {
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 240, mass: 0.65 },
  });
  const subtleZoom = 1 + Math.min(localFrame, 120) * 0.00035;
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

/**
 * Glassmorphic Dark Card with spring pop
 */
const GlassCard: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  accent?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, fps, delay = 0, accent = 'rgba(16, 185, 129, 0.7)', style, children }) => {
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

/**
 * Reusable High-Retention Curiosity Question Card
 */
const QuestionCard: React.FC<{
  frame: number;
  fps: number;
  eyebrow: string;
  headline: string;
  highlight?: string;
  subline?: string;
  accent?: string;
}> = ({
  frame,
  fps,
  eyebrow,
  headline,
  highlight,
  subline,
  accent = COLORS.gold,
}) => {
  const qBounce = Math.sin(frame * 0.14) * 8;
  return (
    <GlassCard
      frame={frame}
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
          backgroundColor: 'rgba(245, 184, 46, 0.14)',
          border: `3px solid ${accent}`,
          marginBottom: 24,
          transform: `translateY(${qBounce}px)`,
        }}
      >
        <span
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 58,
            fontWeight: 700,
            color: accent,
          }}
        >
          ?
        </span>
      </div>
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
        {eyebrow}
      </div>
      <div
        style={{
          fontFamily: oswald.fontFamily,
          fontSize: 54,
          fontWeight: 700,
          color: '#FFFFFF',
          lineHeight: 1.15,
          letterSpacing: '0.02em',
        }}
      >
        {headline}
      </div>
      {highlight && (
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 56,
            fontWeight: 700,
            color: accent,
            lineHeight: 1.15,
            marginTop: 8,
          }}
        >
          {highlight}
        </div>
      )}
      {subline && (
        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 24,
            fontWeight: 600,
            color: '#94A3B8',
            marginTop: 22,
          }}
        >
          {subline}
        </div>
      )}
    </GlassCard>
  );
};

export const UnifiedBeatRenderer: React.FC<{
  beat: UnifiedBeat;
  durationFrames: number;
  isFirst: boolean;
}> = ({ beat, durationFrames, isFirst }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Scale beat-local timeline by 0.90 to stay 100% word-synced with the -10% slower pace
  const sFrame = Math.round(frame * 0.9);
  const sDur = Math.max(1, Math.round(durationFrames * 0.9));

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      {beat.id === 'beat1_hook' && <Beat1Rapid frame={sFrame} fps={fps} />}
      {beat.id === 'beat2_seattle' && <Beat2Rapid frame={sFrame} fps={fps} />}
      {beat.id === 'beat3_fjb' && <Beat3Rapid frame={sFrame} fps={fps} />}
      {beat.id === 'beat4_rekber' && <Beat4Rapid frame={sFrame} fps={fps} />}
      {beat.id === 'beat5_decline' && <Beat5Rapid frame={sFrame} fps={fps} />}
      {beat.id === 'beat6_bridge' && <Beat6Rapid frame={sFrame} fps={fps} dur={sDur} />}

      {/* Consistent Top-Left Series Badge */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          left: 48,
          padding: '10px 20px',
          borderRadius: 10,
          backgroundColor: 'rgba(8, 14, 22, 0.90)',
          borderLeft: `5px solid ${COLORS.emerald}`,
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
            color: COLORS.goldLight,
          }}
        >
          {beat.label}
        </span>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 1 (0.0s - 11.3s | 339f): ZERO PROF! Pure Scroll-Stopping Question Hook
 * Scene 1A (0-105f / 0-3.5s): Curiosity Question Hook
 * Scene 1B (105-210f / 3.5-7.0s): 3-Strike Missing Features
 * Scene 1C (210-339f / 7.0-11.3s): Forum Anak Kuliahan -> E-Commerce Mystery
 * ============================================================================ */
const Beat1Rapid: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;
  const accent =
    sec < 3.5
      ? 'rgba(245, 184, 46, 0.28)'
      : sec < 7.0
      ? 'rgba(239, 68, 68, 0.28)'
      : 'rgba(16, 185, 129, 0.28)';

  return (
    <AbsoluteFill>
      <DarkStudioCanvas frame={frame} accent={accent} />
      <FloatingParticles frame={frame} count={12} color={COLORS.gold} />

      {/* 1A (0.0 - 3.5s): SCROLL-STOPPING QUESTION HOOK */}
      {sec < 3.5 && (
        <MicroScene localFrame={frame} fps={fps}>
          <QuestionCard
            frame={frame}
            fps={fps}
            eyebrow="PERNAH MIKIR NGGAK?"
            headline="GIMANA ORANG BELANJA ONLINE"
            highlight="SEBELUM SHOPEE & TOKOPEDIA?"
            subline="Belum ada HP canggih, belum ada aplikasi..."
            accent={COLORS.gold}
          />
        </MicroScene>
      )}

      {/* 1B (3.5 - 7.0s): 3-STRIKE MISSING FEATURES */}
      {sec >= 3.5 && sec < 7.0 && (
        <MicroScene localFrame={frame - 105} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <GlassCard
              frame={frame - 105}
              fps={fps}
              accent="#EF4444"
              style={{ padding: '20px 28px', textAlign: 'center' }}
            >
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 42,
                  fontWeight: 700,
                  color: '#FCA5A5',
                  letterSpacing: '0.06em',
                }}
              >
                BELANJA ONLINE ZAMAN DULU:
              </div>
            </GlassCard>
            {[
              ['✕', 'TANPA APLIKASI', 'Buka lewat browser PC & warnet', 6],
              ['✕', 'TANPA KERANJANG', 'Nggak ada tombol "Masukkan Keranjang"', 16],
              ['✕', 'TANPA SISTEM BAYAR', 'Nggak ada rekening escrow otomatis', 26],
            ].map(([icon, title, desc, delay]) => (
              <GlassCard
                key={String(title)}
                frame={frame - 105}
                fps={fps}
                delay={Number(delay)}
                accent="rgba(239, 68, 68, 0.72)"
                style={{
                  padding: '24px 28px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    backgroundColor: 'rgba(239,68,68,0.22)',
                    border: '2px solid #EF4444',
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
                  {icon}
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: oswald.fontFamily,
                      fontSize: 38,
                      fontWeight: 700,
                      color: '#FFFFFF',
                    }}
                  >
                    {title}
                  </div>
                  <div
                    style={{
                      fontFamily: jakarta.fontFamily,
                      fontSize: 21,
                      fontWeight: 600,
                      color: '#CBD5E1',
                      marginTop: 4,
                    }}
                  >
                    {desc}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 1C (7.0 - 11.3s): FORUM ANAK KULIAHAN MYSTERY */}
      {sec >= 7.0 && (
        <MicroScene localFrame={frame - 210} fps={fps}>
          <QuestionCard
            frame={frame - 210}
            fps={fps}
            eyebrow="SEJARAH YANG JARANG DIINGAT"
            headline="KOK BISA FORUM ANAK KULIAHAN"
            highlight="JADI CIKAL BAKAL E-COMMERCE?"
            subline="Ini awal mula revolusi belanja online Indonesia..."
            accent={EMERALD_LIGHT}
          />
        </MicroScene>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 2 (11.3s - 28.2s | 17.0s): 5 RAPID SCENES (~3.4s EACH)
 * 2A (0.0-3.8s): Seattle 1999 Map Flight Arc
 * 2B (3.8-7.4s): 3 Indonesian Student Founders
 * 2C (7.4-11.0s): KASKUS = KASAK-KUSUK Kinetic Reveal
 * 2D (11.0-14.0s): Forum Ngobrol -> Pasar Raksasa Bar Chart
 * 2E (14.0-17.0s): Curiosity Question Bridge
 * ============================================================================ */
const Beat2Rapid: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;
  const arcProgress = interpolate(frame, [8, 85], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <DarkStudioCanvas frame={frame} accent="rgba(245, 184, 46, 0.24)" />
      <FloatingParticles frame={frame} count={10} color={COLORS.gold} />

      {/* 2A (0.0 - 3.8s): SEATTLE 1999 MAP ARC */}
      {sec < 3.8 && (
        <MicroScene localFrame={frame} fps={fps}>
          <GlassCard
            frame={frame}
            fps={fps}
            accent={COLORS.gold}
            style={{ width: '100%', padding: '38px 32px', textAlign: 'center' }}
          >
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: '0.18em',
                color: COLORS.goldLight,
              }}
            >
              AWAL MULA SEJARAH
            </div>
            <div
              style={{
                fontFamily: cinzel.fontFamily,
                fontSize: 82,
                fontWeight: 900,
                color: '#FFFFFF',
                marginTop: 6,
                letterSpacing: '0.08em',
              }}
            >
              1999
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 36,
                fontWeight: 700,
                color: COLORS.gold,
                marginBottom: 14,
              }}
            >
              SEATTLE, AMERIKA SERIKAT
            </div>
            <svg width="900" height="230" viewBox="0 0 900 230" style={{ width: '100%' }}>
              <path
                d="M 110 155 Q 450 15 790 155"
                fill="none"
                stroke="rgba(245,184,46,0.22)"
                strokeWidth="7"
                strokeDasharray="12 10"
              />
              <path
                d="M 110 155 Q 450 15 790 155"
                fill="none"
                stroke={COLORS.gold}
                strokeWidth="7"
                strokeDasharray="760"
                strokeDashoffset={760 * (1 - arcProgress)}
              />
              <circle cx="110" cy="155" r="18" fill={COLORS.gold} />
              <text x="110" y="205" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800">
                SEATTLE
              </text>
              <circle cx="790" cy="155" r="18" fill={COLORS.emerald} />
              <text x="790" y="205" textAnchor="middle" fill={EMERALD_LIGHT} fontSize="24" fontWeight="800">
                INDONESIA
              </text>
            </svg>
          </GlassCard>
        </MicroScene>
      )}

      {/* 2B (3.8 - 7.4s): 3 FOUNDERS */}
      {sec >= 3.8 && sec < 7.4 && (
        <MicroScene localFrame={frame - 114} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <GlassCard
              frame={frame - 114}
              fps={fps}
              accent={COLORS.gold}
              style={{ padding: '20px 28px', textAlign: 'center' }}
            >
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 42,
                  fontWeight: 700,
                  color: COLORS.goldLight,
                  letterSpacing: '0.06em',
                }}
              >
                3 MAHASISWA INDONESIA DI SEATTLE
              </div>
            </GlassCard>
            {[
              ['01', 'ANDREW DARWIS', 'Founder & Penggagas Utama', 6],
              ['02', 'RONALD STEPHANUS', 'Co-Founder', 16],
              ['03', 'BUDI DHARMAWAN', 'Co-Founder', 26],
            ].map(([num, name, role, delay]) => (
              <GlassCard
                key={String(name)}
                frame={frame - 114}
                fps={fps}
                delay={Number(delay)}
                accent="rgba(245,184,46,0.75)"
                style={{
                  padding: '26px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 16,
                    backgroundColor: 'rgba(245,184,46,0.18)',
                    border: `2px solid ${COLORS.gold}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 32,
                    fontWeight: 700,
                    color: COLORS.goldLight,
                    flexShrink: 0,
                  }}
                >
                  {num}
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: oswald.fontFamily,
                      fontSize: 40,
                      fontWeight: 700,
                      color: '#FFFFFF',
                    }}
                  >
                    {name}
                  </div>
                  <div
                    style={{
                      fontFamily: jakarta.fontFamily,
                      fontSize: 21,
                      fontWeight: 600,
                      color: '#94A3B8',
                      marginTop: 4,
                    }}
                  >
                    {role}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 2C (7.4 - 11.0s): KASKUS = KASAK-KUSUK */}
      {sec >= 7.4 && sec < 11.0 && (
        <MicroScene localFrame={frame - 222} fps={fps}>
          <GlassCard
            frame={frame - 222}
            fps={fps}
            accent={COLORS.emerald}
            style={{ width: '100%', padding: '44px 36px', textAlign: 'center' }}
          >
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 23,
                fontWeight: 800,
                letterSpacing: '0.16em',
                color: EMERALD_LIGHT,
              }}
            >
              SINGKATAN DARI
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 54,
                fontWeight: 700,
                color: '#CBD5E1',
                marginTop: 14,
              }}
            >
              “KASAK — KUSUK”
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 96,
                fontWeight: 700,
                color: COLORS.gold,
                letterSpacing: '0.08em',
                marginTop: 12,
                textShadow: '0 8px 30px rgba(245,184,46,0.35)',
              }}
            >
              KASKUS
            </div>
            <div
              style={{
                marginTop: 22,
                padding: '14px 26px',
                borderRadius: 999,
                display: 'inline-block',
                backgroundColor: 'rgba(16,185,129,0.16)',
                border: `2px solid ${COLORS.emerald}`,
                fontFamily: jakarta.fontFamily,
                fontSize: 23,
                fontWeight: 700,
                color: '#FFFFFF',
              }}
            >
              🌐 Biar Anak Rantau Tetap Terhubung
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 2D (11.0 - 14.0s): GROWTH BAR CHART */}
      {sec >= 11.0 && sec < 14.0 && (
        <MicroScene localFrame={frame - 330} fps={fps}>
          <GlassCard
            frame={frame - 330}
            fps={fps}
            accent={COLORS.emerald}
            style={{ width: '100%', padding: '36px 32px', textAlign: 'center' }}
          >
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 44,
                fontWeight: 700,
                color: '#FFFFFF',
              }}
            >
              FORUM NGOBROL → PASAR RAKSASA
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 32,
                height: 290,
                marginTop: 30,
                paddingBottom: 12,
                borderBottom: '2px solid rgba(148,163,184,0.28)',
              }}
            >
              {[
                ['1999', 'Berita', 65, '#38BDF8', 0],
                ['2002', 'Komunitas', 120, '#38BDF8', 8],
                ['2005', 'Jual Beli', 195, COLORS.gold, 16],
                ['2008+', 'PASAR RAKSASA', 265, COLORS.emerald, 24],
              ].map(([yr, lbl, h, col, d]) => {
                const grow = interpolate(frame - 330 - Number(d), [0, 22], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <div key={String(yr)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 112,
                        height: Number(h) * grow,
                        borderRadius: '14px 14px 4px 4px',
                        backgroundColor: String(col),
                      }}
                    />
                    <span
                      style={{
                        fontFamily: oswald.fontFamily,
                        fontSize: 26,
                        fontWeight: 700,
                        color: '#FFFFFF',
                        marginTop: 12,
                      }}
                    >
                      {yr}
                    </span>
                    <span
                      style={{
                        fontFamily: jakarta.fontFamily,
                        fontSize: 17,
                        fontWeight: 700,
                        color: '#94A3B8',
                      }}
                    >
                      {lbl}
                    </span>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 2E (14.0 - 17.0s): CURIOSITY QUESTION */}
      {sec >= 14.0 && (
        <MicroScene localFrame={frame - 420} fps={fps}>
          <QuestionCard
            frame={frame - 420}
            fps={fps}
            eyebrow="TITIK BALIK PERTAMA"
            headline="KENAPA FORUM NGOBROL"
            highlight="BERUBAH JADI PASAR RAKSASA?"
            accent={COLORS.gold}
          />
        </MicroScene>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 3 (28.2s - 48.0s | 19.8s): 6 RAPID SCENES (~3.3s EACH)
 * 3A (0.0-3.2s): FJB Reveal Stamp
 * 3B (3.2-7.6s): 3 Category Cards (HP, Fashion, Otomotif)
 * 3C (7.6-11.0s): Slang Pair 1 (PERTAMAX + SUNDUL GAN)
 * 3D (11.0-14.2s): Slang Pair 2 (CENDOL + NO AFGAN)
 * 3E (14.2-17.0s): Crimson Scam Alert
 * 3F (17.0-19.8s): Trust Question
 * ============================================================================ */
const Beat3Rapid: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;
  const accent = sec >= 14.2 ? 'rgba(239, 68, 68, 0.30)' : 'rgba(249, 115, 22, 0.26)';

  return (
    <AbsoluteFill>
      <DarkStudioCanvas frame={frame} accent={accent} />
      <FloatingParticles frame={frame} count={10} color={sec >= 14.2 ? '#EF4444' : COLORS.orange} />

      {/* 3A (0.0 - 3.2s): FJB REVEAL */}
      {sec < 3.2 && (
        <MicroScene localFrame={frame} fps={fps}>
          <GlassCard
            frame={frame}
            fps={fps}
            accent={COLORS.orange}
            style={{ width: '100%', padding: '52px 36px', textAlign: 'center' }}
          >
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: '0.18em',
                color: '#FDBA74',
              }}
            >
              KARENA LAHIRNYA
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 132,
                fontWeight: 700,
                color: COLORS.orange,
                lineHeight: 1.0,
                marginTop: 10,
                textShadow: '0 10px 36px rgba(249,115,22,0.45)',
              }}
            >
              FJB
            </div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 48,
                fontWeight: 700,
                color: '#FFFFFF',
                marginTop: 12,
                letterSpacing: '0.06em',
              }}
            >
              FORUM JUAL BELI KASKUS
            </div>
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 23,
                fontWeight: 600,
                color: '#CBD5E1',
                marginTop: 16,
              }}
            >
              Pasar bebas online pertama netizen Indonesia
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 3B (3.2 - 7.6s): 3 PRODUCT CATEGORIES */}
      {sec >= 3.2 && sec < 7.6 && (
        <MicroScene localFrame={frame - 96} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <GlassCard
              frame={frame - 96}
              fps={fps}
              accent={COLORS.orange}
              style={{ padding: '20px 28px', textAlign: 'center' }}
            >
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 42,
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                BEBAS JUALAN APA AJA DI FJB
              </div>
            </GlassCard>
            {[
              ['📱', 'HP & GADGET BEKAS', 'Nokia, Sony Ericsson, BlackBerry', 4],
              ['👕', 'FASHION & DISTRO', 'Kaos, sepatu, jaket brand lokal', 16],
              ['🚗', 'OTOMOTIF', 'Dari motor sampai mobil bekas', 28],
            ].map(([ico, title, sub, delay]) => (
              <GlassCard
                key={String(title)}
                frame={frame - 96}
                fps={fps}
                delay={Number(delay)}
                accent="rgba(249,115,22,0.72)"
                style={{
                  padding: '26px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                }}
              >
                <span style={{ fontSize: 56 }}>{ico}</span>
                <div>
                  <div
                    style={{
                      fontFamily: oswald.fontFamily,
                      fontSize: 38,
                      fontWeight: 700,
                      color: '#FFFFFF',
                    }}
                  >
                    {title}
                  </div>
                  <div
                    style={{
                      fontFamily: jakarta.fontFamily,
                      fontSize: 22,
                      fontWeight: 600,
                      color: '#CBD5E1',
                      marginTop: 4,
                    }}
                  >
                    {sub}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 3C (7.6 - 11.0s): SLANG PAIR 1 */}
      {sec >= 7.6 && sec < 11.0 && (
        <MicroScene localFrame={frame - 228} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 23,
                fontWeight: 800,
                letterSpacing: '0.16em',
                color: COLORS.goldLight,
                textAlign: 'center',
              }}
            >
              KAMUS IKONIK BELANJA ONLINE #1
            </div>
            {[
              ['PERTAMAX!', 'Komentar pertama di thread (paling cepet!)', '#F97316', 0],
              ['SUNDUL GAN!', 'Komentar biar lapak naik lagi ke atas', '#F5B82E', 14],
            ].map(([term, meaning, col, delay]) => (
              <GlassCard
                key={String(term)}
                frame={frame - 228}
                fps={fps}
                delay={Number(delay)}
                accent={String(col)}
                style={{ padding: '34px 32px', textAlign: 'center' }}
              >
                <div
                  style={{
                    fontFamily: oswald.fontFamily,
                    fontSize: 64,
                    fontWeight: 700,
                    color: String(col),
                  }}
                >
                  {term}
                </div>
                <div
                  style={{
                    fontFamily: jakarta.fontFamily,
                    fontSize: 24,
                    fontWeight: 600,
                    color: '#E2E8F0',
                    marginTop: 10,
                  }}
                >
                  {meaning}
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 3D (11.0 - 14.2s): SLANG PAIR 2 */}
      {sec >= 11.0 && sec < 14.2 && (
        <MicroScene localFrame={frame - 330} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 23,
                fontWeight: 800,
                letterSpacing: '0.16em',
                color: EMERALD_LIGHT,
                textAlign: 'center',
              }}
            >
              KAMUS IKONIK BELANJA ONLINE #2
            </div>
            {[
              ['CENDOL +1 🟢', 'Poin reputasi hijau tanda penjual terpercaya', '#10B981', 0],
              ['NO AFGAN! 🚫', 'Dilarang menawar harga terlalu sadis', '#38BDF8', 14],
            ].map(([term, meaning, col, delay]) => (
              <GlassCard
                key={String(term)}
                frame={frame - 330}
                fps={fps}
                delay={Number(delay)}
                accent={String(col)}
                style={{ padding: '34px 32px', textAlign: 'center' }}
              >
                <div
                  style={{
                    fontFamily: oswald.fontFamily,
                    fontSize: 64,
                    fontWeight: 700,
                    color: String(col),
                  }}
                >
                  {term}
                </div>
                <div
                  style={{
                    fontFamily: jakarta.fontFamily,
                    fontSize: 24,
                    fontWeight: 600,
                    color: '#E2E8F0',
                    marginTop: 10,
                  }}
                >
                  {meaning}
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 3E (14.2 - 17.0s): SCAM ALERT */}
      {sec >= 14.2 && sec < 17.0 && (
        <MicroScene localFrame={frame - 426} fps={fps}>
          <GlassCard
            frame={frame - 426}
            fps={fps}
            accent="#EF4444"
            style={{
              width: '100%',
              padding: '48px 36px',
              textAlign: 'center',
              backgroundColor: 'rgba(69, 10, 10, 0.90)',
            }}
          >
            <div style={{ fontSize: 78, marginBottom: 12 }}>⚠️</div>
            <div
              style={{
                fontFamily: oswald.fontFamily,
                fontSize: 60,
                fontWeight: 700,
                color: '#FCA5A5',
                lineHeight: 1.1,
              }}
            >
              RAWAN PENIPUAN!
            </div>
            <div
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 25,
                fontWeight: 600,
                color: '#FECACA',
                marginTop: 16,
              }}
            >
              Forum bebas tanpa verifikasi • Uang transfer bisa langsung hilang
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 3F (17.0 - 19.8s): TRUST QUESTION */}
      {sec >= 17.0 && (
        <MicroScene localFrame={frame - 510} fps={fps}>
          <QuestionCard
            frame={frame - 510}
            fps={fps}
            eyebrow="MASALAH KEPERCAYAAN"
            headline="GIMANA ORANG BERANI"
            highlight="TRANSFER KE ORANG ASING?"
            accent="#F87171"
          />
        </MicroScene>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 4 (48.0s - 67.3s | 19.2s): 5 RAPID SCENES (~3.8s EACH)
 * 4A (0.0-3.7s): 2 Jurus Legendaris Intro
 * 4B (3.7-8.7s): #1 COD — Cash on Delivery Visual Flow
 * 4C (8.7-12.0s): #2 REKBER — Animated Escrow Circuit
 * 4D (12.0-14.5s): REKBER Shield Verified Release
 * 4E (14.5-19.2s): Big Twist Question
 * ============================================================================ */
const Beat4Rapid: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;
  const dotPos = interpolate((frame - 261) % 60, [0, 60], [180, 720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <DarkStudioCanvas frame={frame} accent="rgba(16, 185, 129, 0.25)" />
      <FloatingParticles frame={frame} count={10} color={EMERALD_LIGHT} />

      {/* 4A (0.0 - 3.7s): 2 JURUS LEGENDARIS */}
      {sec < 3.7 && (
        <MicroScene localFrame={frame} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <GlassCard
              frame={frame}
              fps={fps}
              accent={COLORS.emerald}
              style={{ padding: '26px 30px', textAlign: 'center' }}
            >
              <div
                style={{
                  fontFamily: jakarta.fontFamily,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: '0.16em',
                  color: EMERALD_LIGHT,
                }}
              >
                SOLUSI DARI RASA TAKUT
              </div>
              <div
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 52,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  marginTop: 6,
                }}
              >
                2 JURUS LEGENDARIS NETIZEN
              </div>
            </GlassCard>
            <div style={{ display: 'flex', gap: 20 }}>
              <GlassCard
                frame={frame}
                fps={fps}
                delay={10}
                accent={COLORS.gold}
                style={{ flex: 1, padding: '36px 20px', textAlign: 'center' }}
              >
                <div style={{ fontSize: 54 }}>🤝</div>
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 52, fontWeight: 700, color: COLORS.gold, marginTop: 8 }}>
                  #1 COD
                </div>
                <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 700, color: '#CBD5E1', marginTop: 6 }}>
                  Cash on Delivery
                </div>
              </GlassCard>
              <GlassCard
                frame={frame}
                fps={fps}
                delay={20}
                accent={COLORS.emerald}
                style={{ flex: 1, padding: '36px 20px', textAlign: 'center' }}
              >
                <div style={{ fontSize: 54 }}>🛡️</div>
                <div style={{ fontFamily: oswald.fontFamily, fontSize: 52, fontWeight: 700, color: EMERALD_LIGHT, marginTop: 8 }}>
                  #2 REKBER
                </div>
                <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 700, color: '#CBD5E1', marginTop: 6 }}>
                  Rekening Bersama
                </div>
              </GlassCard>
            </div>
          </div>
        </MicroScene>
      )}

      {/* 4B (3.7 - 8.7s): #1 COD FLOW */}
      {sec >= 3.7 && sec < 8.7 && (
        <MicroScene localFrame={frame - 111} fps={fps}>
          <GlassCard
            frame={frame - 111}
            fps={fps}
            accent={COLORS.gold}
            style={{ width: '100%', padding: '36px 32px' }}
          >
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ fontFamily: oswald.fontFamily, fontSize: 58, fontWeight: 700, color: COLORS.gold }}>
                #1 COD — CASH ON DELIVERY
              </div>
              <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 700, color: '#CBD5E1', marginTop: 6 }}>
                Ketemuan langsung di mal atau parkiran
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                ['📍', 'JANJIAN LOKASI RAMAI', 'Mal, parkiran, atau stasiun', 6],
                ['🔍', 'CEK FISIK BARANG', 'Pastikan barang asli & berfungsi', 18],
                ['💵', 'BAYAR TUNAI DI TEMPAT', 'Aman, bebas risiko tipu-tipu', 30],
              ].map(([ico, title, desc, d]) => (
                <GlassCard
                  key={String(title)}
                  frame={frame - 111}
                  fps={fps}
                  delay={Number(d)}
                  accent="rgba(245,184,46,0.55)"
                  style={{ padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 20 }}
                >
                  <span style={{ fontSize: 42 }}>{ico}</span>
                  <div>
                    <div style={{ fontFamily: oswald.fontFamily, fontSize: 32, fontWeight: 700, color: '#FFFFFF' }}>
                      {title}
                    </div>
                    <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 600, color: '#94A3B8' }}>
                      {desc}
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 4C (8.7 - 12.0s): #2 REKBER CIRCUIT */}
      {sec >= 8.7 && sec < 12.0 && (
        <MicroScene localFrame={frame - 261} fps={fps}>
          <GlassCard
            frame={frame - 261}
            fps={fps}
            accent={COLORS.emerald}
            style={{ width: '100%', padding: '38px 28px', textAlign: 'center' }}
          >
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 52, fontWeight: 700, color: EMERALD_LIGHT }}>
              #2 REKBER — REKENING BERSAMA
            </div>
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 600, color: '#CBD5E1', marginTop: 8 }}>
              Pihak ketiga terpercaya penahan dana (cikal bakal Escrow)
            </div>
            <svg width="900" height="260" viewBox="0 0 900 260" style={{ width: '100%', marginTop: 22 }}>
              <line x1="210" y1="125" x2="360" y2="125" stroke={COLORS.gold} strokeWidth="6" strokeDasharray="12 10" />
              <line x1="540" y1="125" x2="690" y2="125" stroke={COLORS.emerald} strokeWidth="6" strokeDasharray="12 10" />
              <circle cx={dotPos} cy="125" r="14" fill={dotPos < 450 ? COLORS.gold : EMERALD_LIGHT} />

              <rect x="30" y="65" width="180" height="120" rx="20" fill="#0F1C2E" stroke="#38BDF8" strokeWidth="3.5" />
              <text x="120" y="133" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800">PEMBELI</text>

              <rect x="355" y="48" width="190" height="154" rx="24" fill="#0B3B2E" stroke={COLORS.emerald} strokeWidth="4.5" />
              <text x="450" y="116" textAnchor="middle" fill={EMERALD_LIGHT} fontSize="32" fontWeight="900">REKBER</text>
              <text x="450" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="700">TAHAN DANA</text>

              <rect x="690" y="65" width="180" height="120" rx="20" fill="#0F1C2E" stroke={COLORS.orange} strokeWidth="3.5" />
              <text x="780" y="133" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800">PENJUAL</text>
            </svg>
          </GlassCard>
        </MicroScene>
      )}

      {/* 4D (12.0 - 14.5s): REKBER VERIFIED */}
      {sec >= 12.0 && sec < 14.5 && (
        <MicroScene localFrame={frame - 360} fps={fps}>
          <GlassCard
            frame={frame - 360}
            fps={fps}
            accent={COLORS.emerald}
            style={{
              width: '100%',
              padding: '48px 36px',
              textAlign: 'center',
              background: 'linear-gradient(155deg, rgba(6,78,59,0.55) 0%, rgba(11,20,32,0.94) 100%)',
            }}
          >
            <div style={{ fontSize: 82 }}>✅</div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 56, fontWeight: 700, color: EMERALD_LIGHT, marginTop: 12 }}>
              BARANG TIBA → DANA CAIR!
            </div>
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#E2E8F0', marginTop: 14 }}>
              Konsep escrow inilah yang kelak dipakai Shopee & Tokopedia
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 4E (14.5 - 19.2s): BIG TWIST QUESTION */}
      {sec >= 14.5 && (
        <MicroScene localFrame={frame - 435} fps={fps}>
          <QuestionCard
            frame={frame - 435}
            fps={fps}
            eyebrow="PERTANYAAN BESARNYA"
            headline="KALAU FJB & REKBER SEKUAT ITU..."
            highlight="KENAPA KASKUS DITINGGALKAN?"
            accent={COLORS.gold}
          />
        </MicroScene>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 5 (67.3s - 80.0s | 12.8s): 4 RAPID SCENES (~3.2s EACH)
 * 5A (0.0-3.2s): 100% Serba Manual Stamp
 * 5B (3.2-6.2s): 3-Step Friction Checklist
 * 5C (6.2-9.6s): Rekber Collapse & Trust Gauge 95% -> 16%
 * 5D (9.6-12.8s): Era Smartphone Meledak
 * ============================================================================ */
const Beat5Rapid: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const sec = frame / fps;
  const trustPct = Math.round(
    interpolate(frame - 186, [0, 55], [95, 16], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );

  return (
    <AbsoluteFill>
      <DarkStudioCanvas
        frame={frame}
        accent={sec >= 9.6 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(239, 68, 68, 0.26)'}
      />
      <FloatingParticles frame={frame} count={10} color={sec >= 9.6 ? '#38BDF8' : '#EF4444'} />

      {/* 5A (0.0 - 3.2s): 100% SERBA MANUAL */}
      {sec < 3.2 && (
        <MicroScene localFrame={frame} fps={fps}>
          <GlassCard
            frame={frame}
            fps={fps}
            accent="#EF4444"
            style={{ width: '100%', padding: '50px 36px', textAlign: 'center' }}
          >
            <div style={{ fontSize: 78 }}>⏳</div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 66, fontWeight: 700, color: '#FCA5A5', marginTop: 10 }}>
              100% SERBA MANUAL
            </div>
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 25, fontWeight: 600, color: '#E2E8F0', marginTop: 14 }}>
              Belum ada sistem checkout otomatis seperti sekarang
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 5B (3.2 - 6.2s): 3-STEP FRICTION */}
      {sec >= 3.2 && sec < 6.2 && (
        <MicroScene localFrame={frame - 96} fps={fps}>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[
              ['1', 'BALAS THREAD MANUAL', 'Harus komen & tunggu balasan penjual', 0],
              ['2', 'CHAT SATU PER SATU', 'SMS / BBM / YM bolak-balik tanya stok', 10],
              ['3', 'CEK TRANSFER MANUAL', 'Kirim bukti foto struk ATM satu-satu', 20],
            ].map(([n, t, d, delay]) => (
              <GlassCard
                key={String(t)}
                frame={frame - 96}
                fps={fps}
                delay={Number(delay)}
                accent="rgba(239, 68, 68, 0.72)"
                style={{ padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 22 }}
              >
                <div
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(239,68,68,0.22)',
                    border: '2px solid #EF4444',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: oswald.fontFamily,
                    fontSize: 34,
                    fontWeight: 700,
                    color: '#FCA5A5',
                    flexShrink: 0,
                  }}
                >
                  {n}
                </div>
                <div>
                  <div style={{ fontFamily: oswald.fontFamily, fontSize: 36, fontWeight: 700, color: '#FFFFFF' }}>
                    {t}
                  </div>
                  <div style={{ fontFamily: jakarta.fontFamily, fontSize: 20, fontWeight: 600, color: '#CBD5E1', marginTop: 4 }}>
                    {d}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </MicroScene>
      )}

      {/* 5C (6.2 - 9.6s): REKBER COLLAPSE & TRUST GAUGE */}
      {sec >= 6.2 && sec < 9.6 && (
        <MicroScene localFrame={frame - 186} fps={fps}>
          <GlassCard
            frame={frame - 186}
            fps={fps}
            accent="#EF4444"
            style={{ width: '100%', padding: '42px 34px', textAlign: 'center' }}
          >
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: '#FCA5A5' }}>
              KASUS REKBER TERBESAR BERMASALAH
            </div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 108, fontWeight: 700, color: '#EF4444', lineHeight: 1.05, marginTop: 12 }}>
              {trustPct}%
            </div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 40, fontWeight: 700, color: '#FFFFFF', marginTop: 6 }}>
              KEPERCAYAAN PEMBELI RUNTUH
            </div>
            <div
              style={{
                width: '100%',
                height: 30,
                borderRadius: 15,
                backgroundColor: 'rgba(255,255,255,0.12)',
                overflow: 'hidden',
                marginTop: 26,
              }}
            >
              <div
                style={{
                  width: `${trustPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)',
                }}
              />
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 5D (9.6 - 12.8s): ERA SMARTPHONE MELEDAK */}
      {sec >= 9.6 && (
        <MicroScene localFrame={frame - 288} fps={fps}>
          <GlassCard
            frame={frame - 288}
            fps={fps}
            accent="#38BDF8"
            style={{ width: '100%', padding: '48px 36px', textAlign: 'center' }}
          >
            <div style={{ fontSize: 82 }}>📱⚡</div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 58, fontWeight: 700, color: '#7DD3FC', marginTop: 12 }}>
              ERA SMARTPHONE MELEDAK!
            </div>
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#E2E8F0', marginTop: 14 }}>
              Pembeli menuntut checkout 1-klik yang cepat & aman
            </div>
          </GlassCard>
        </MicroScene>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * BEAT 6 (80.0s - 95.1s | 15.1s): 4 RAPID SCENES (~3.7s EACH)
 * 6A (0.0-3.4s): Gelombang Marketplace Otomatis
 * 6B (3.4-6.5s): Jalan Bagi Jutaan UMKM
 * 6C (6.5-10.5s): Cliffhanger Question (Motion Graphic)
 * 6D (10.5-15.1s): 3D Prof Warm Sign-Off & Follow CTA
 * ============================================================================ */
const Beat6Rapid: React.FC<{ frame: number; fps: number; dur: number }> = ({ frame, fps, dur }) => {
  const sec = frame / fps;
  const isProfOutro = sec >= 10.5;
  const umkmNum = Math.round(
    interpolate(frame - 102, [0, 50], [1, 64], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );

  return (
    <AbsoluteFill>
      {!isProfOutro ? (
        <DarkStudioCanvas frame={frame} accent="rgba(16, 185, 129, 0.28)" />
      ) : (
        <StudioHostLayer frame={frame - 315} durationFrames={Math.max(1, dur - 315)} />
      )}
      <FloatingParticles frame={frame} count={12} color={COLORS.gold} />

      {/* 6A (0.0 - 3.4s): MARKETPLACE OTOMATIS */}
      {sec < 3.4 && (
        <MicroScene localFrame={frame} fps={fps}>
          <GlassCard
            frame={frame}
            fps={fps}
            accent={COLORS.emerald}
            style={{ width: '100%', padding: '44px 34px', textAlign: 'center' }}
          >
            <div style={{ fontSize: 72 }}>🚀</div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 54, fontWeight: 700, color: EMERALD_LIGHT, marginTop: 10 }}>
              MARKETPLACE OTOMATIS LAHIR
            </div>
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 24, fontWeight: 600, color: '#E2E8F0', marginTop: 14 }}>
              Escrow sistem otomatis • Resi terlacak • 1-Klik bayar
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 6B (3.4 - 6.5s): JUTAAN UMKM */}
      {sec >= 3.4 && sec < 6.5 && (
        <MicroScene localFrame={frame - 102} fps={fps}>
          <GlassCard
            frame={frame - 102}
            fps={fps}
            accent={COLORS.gold}
            style={{ width: '100%', padding: '44px 34px', textAlign: 'center' }}
          >
            <div style={{ fontFamily: jakarta.fontFamily, fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: COLORS.goldLight }}>
              MEMBUKA JALAN BAGI
            </div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 104, fontWeight: 700, color: COLORS.gold, lineHeight: 1.05, marginTop: 8 }}>
              {umkmNum}+ JUTA
            </div>
            <div style={{ fontFamily: oswald.fontFamily, fontSize: 46, fontWeight: 700, color: '#FFFFFF', marginTop: 6 }}>
              UMKM INDONESIA GO DIGITAL
            </div>
          </GlassCard>
        </MicroScene>
      )}

      {/* 6C (6.5 - 10.5s): CLIFFHANGER QUESTION */}
      {sec >= 6.5 && sec < 10.5 && (
        <MicroScene localFrame={frame - 195} fps={fps}>
          <QuestionCard
            frame={frame - 195}
            fps={fps}
            eyebrow="SEBELUM TOKOPEDIA & SHOPEE..."
            headline="SIAPA TOKO ONLINE"
            highlight="PERTAMA DI INDONESIA?"
            subline="Bukan Kaskus, bukan Tokopedia..."
            accent={EMERALD_LIGHT}
          />
        </MicroScene>
      )}

      {/* 6D (10.5 - 15.1s): 3D PROF OUTRO SIGN-OFF */}
      {isProfOutro && (
        <>
          <div style={{ position: 'absolute', top: 215, left: 48, right: 48, textAlign: 'center', zIndex: 25 }}>
            <div
              style={{
                fontFamily: playfair.fontFamily,
                fontStyle: 'italic',
                fontSize: 34,
                fontWeight: 700,
                color: COLORS.goldLight,
                textShadow: '0 4px 16px rgba(0,0,0,0.85)',
              }}
            >
              Lanjut Episode 02 di Arsip Digital!
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 225,
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              zIndex: 35,
            }}
          >
            <div
              style={{
                padding: '18px 40px',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${COLORS.gold} 0%, ${COLORS.goldLight} 100%)`,
                boxShadow: '0 10px 28px rgba(245, 184, 46, 0.45)',
              }}
            >
              <span
                style={{
                  fontFamily: oswald.fontFamily,
                  fontSize: 32,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#070B12',
                }}
              >
                LANJUT EP 02 • FOLLOW @UMKMMENUJUDIGITAL
              </span>
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
