import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { COLORS, cinzel, jakarta, oswald, playfair } from '../brand/theme';

/**
 * 5-Zone Vertical Poster Thumbnail (1080x1920)
 * Inspired by @KisahdiBalikDesain's viral 181K-516K view poster template.
 */
export const Ep01KaskusThumb: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0E0B09',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* Full Background 3D Scene with Editorial Vignette */}
      <AbsoluteFill>
        <Img
          src={staticFile('ep01/scene1_hook.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scale(1.06)',
          }}
        />
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(14,11,9,0.08) 0%, rgba(14,11,9,0.68) 62%, rgba(10,8,6,0.96) 100%)',
          }}
        />
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(10,8,6,0.95) 0%, rgba(10,8,6,0.55) 26%, rgba(10,8,6,0.05) 48%, rgba(10,8,6,0.82) 74%, rgba(10,8,6,0.98) 100%)',
          }}
        />
      </AbsoluteFill>

      {/* ZONE 1: Top Series & Founder Tag */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          marginTop: 110,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 24px',
            borderRadius: 999,
            backgroundColor: 'rgba(11, 58, 44, 0.85)',
            border: '1.5px solid rgba(232, 184, 75, 0.6)',
          }}
        >
          <span
            style={{
              fontFamily: jakarta.fontFamily,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: COLORS.goldLight,
              textTransform: 'uppercase',
            }}
          >
            UMKM MENUJU DIGITAL • PART 1
          </span>
        </div>

        <div
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: '0.28em',
            color: COLORS.muted,
            textTransform: 'uppercase',
          }}
        >
          SEATTLE • 1999
        </div>
      </div>

      {/* ZONE 2: Metallic Gold Serif Subject Headline */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          marginTop: -20,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: cinzel.fontFamily,
            fontSize: 148,
            fontWeight: 900,
            letterSpacing: '0.07em',
            lineHeight: 0.96,
            background: `linear-gradient(180deg, #FFF4C8 0%, ${COLORS.gold} 50%, #9E6A14 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.9))',
          }}
        >
          KASKUS
        </div>
      </div>

      {/* ZONE 3: Middle Focal Visual Space + Glowing Curved Yellow Arrow */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: 540,
          pointerEvents: 'none',
        }}
      >
        <svg
          width="340"
          height="260"
          viewBox="0 0 340 260"
          fill="none"
          style={{
            position: 'absolute',
            right: 70,
            top: 40,
            filter: 'drop-shadow(0 0 14px rgba(238, 208, 104, 0.7))',
          }}
        >
          <path
            d="M270 20 C 260 120, 190 175, 78 192"
            stroke="#F2D15B"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M118 156 L 68 194 L 122 222"
            stroke="#F2D15B"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* ZONE 4: Lower-Third Micro-Facts + Tilted Yellow Hook Banner */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 48px',
        }}
      >
        <div
          style={{
            fontFamily: oswald.fontFamily,
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: COLORS.white,
            textShadow: '0 4px 12px rgba(0,0,0,0.9)',
          }}
        >
          FORUM ANAK KULIAHAN • TANPA APLIKASI
        </div>
        <div
          style={{
            marginTop: 6,
            fontFamily: oswald.fontFamily,
            fontSize: 32,
            fontWeight: 500,
            letterSpacing: '0.09em',
            color: COLORS.goldLight,
            textShadow: '0 4px 12px rgba(0,0,0,0.9)',
          }}
        >
          DARI &quot;SUNDUL GAN&quot; HINGGA LAHIRNYA REKBER
        </div>

        <div
          style={{
            marginTop: 28,
            padding: '18px 46px',
            backgroundColor: COLORS.yellowBanner,
            transform: 'rotate(-2.2deg)',
            boxShadow: '0 14px 36px rgba(0,0,0,0.75)',
          }}
        >
          <span
            style={{
              fontFamily: oswald.fontFamily,
              fontSize: 56,
              fontWeight: 700,
              letterSpacing: '0.04em',
              color: '#14100C',
              textTransform: 'uppercase',
            }}
          >
            AWAL E-COMMERCE INDONESIA?
          </span>
        </div>
      </div>

      {/* ZONE 5: Footer Italic Serif Sub-Hook */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          marginBottom: 120,
          marginTop: 28,
          padding: '0 80px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: playfair.fontFamily,
            fontStyle: 'italic',
            fontSize: 34,
            lineHeight: 1.35,
            color: COLORS.muted,
            textShadow: '0 2px 10px rgba(0,0,0,0.9)',
          }}
        >
          Sebelum Shopee &amp; Tokopedia, di sinilah Indonesia pertama kali belajar belanja online.
        </div>
      </div>
    </AbsoluteFill>
  );
};
