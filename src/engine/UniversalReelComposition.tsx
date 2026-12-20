import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { UniversalReelProps } from './types';
import { UniversalBeatRenderer } from './UniversalMotionGraphics';
import { WordCaptions } from '../components/WordCaptions';
import { jakarta } from '../brand/theme';

export const UniversalReelComposition: React.FC<UniversalReelProps> = ({
  brand,
  episode,
  manifest,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  return (
    <AbsoluteFill style={{ backgroundColor: brand.colors.bgDark }}>
      {/* Clean Studio-Mastered Voiceover */}
      <Audio src={staticFile(`${manifest.audioDir}/voiceover.mp3`)} volume={1.0} />

      {/* Rhythmic Documentary BGM */}
      <Audio src={staticFile(`${manifest.audioDir}/bgm.mp3`)} volume={brand.audio.bgmVolume} />

      {/* Data-Driven Multi-Scene Beats */}
      {manifest.beats.map((timing, idx) => {
        const beatSpec = episode.beats.find((b) => b.id === timing.id) || episode.beats[idx];
        if (!beatSpec) return null;

        const startFrame = idx === 0 ? 0 : Math.max(0, Math.floor(timing.start * fps) - 6);
        const endFrame =
          idx === manifest.beats.length - 1
            ? durationInFrames
            : Math.floor(manifest.beats[idx + 1].start * fps) + 4;
        const dur = Math.max(1, endFrame - startFrame);

        return (
          <Sequence key={timing.id} from={startFrame} durationInFrames={dur}>
            <UniversalBeatRenderer
              brand={brand}
              beat={beatSpec}
              durationFrames={dur}
              isFirst={idx === 0}
            />
            {beatSpec.sfx && (
              <Sequence from={4} durationInFrames={30}>
                <Audio src={staticFile(`${manifest.audioDir}/sfx/${beatSpec.sfx}.mp3`)} volume={0.42} />
              </Sequence>
            )}
          </Sequence>
        );
      })}

      {/* Word-by-Word Pop Captions */}
      <WordCaptions chunks={manifest.captionChunks} />

      {/* Multi-Tenant Top-Right Brand Watermark */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          right: 48,
          padding: '10px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(8, 14, 22, 0.88)',
          border: `1.5px solid ${brand.colors.gold}`,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 55,
        }}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            backgroundColor: brand.colors.primary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 900,
            color: '#070B12',
          }}
        >
          ▲
        </div>
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: '0.09em',
            color: brand.colors.primaryLight,
          }}
        >
          {brand.watermarkText}
        </span>
      </div>

      {/* 4-Stage Dopamine Story Progress Timeline (Stakes -> Big Question -> Twist A->B -> Re-Hook) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          padding: '18px 36px 10px',
          background: 'linear-gradient(180deg, rgba(7,11,18,0.86) 0%, rgba(7,11,18,0) 100%)',
        }}
      >
        <div
          style={{
            height: 8,
            width: '100%',
            borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${brand.colors.primary} 0%, ${brand.colors.gold} 100%)`,
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 8,
            fontFamily: jakarta.fontFamily,
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: '0.08em',
          }}
        >
          {[
            { label: '1. STAKES', threshold: 0 },
            { label: '2. QUESTION', threshold: 0.22 },
            { label: '3. TWIST A→B', threshold: 0.48 },
            { label: '4. RE-HOOK', threshold: 0.78 },
          ].map((stage) => {
            const active = progress >= stage.threshold;
            return (
              <span
                key={stage.label}
                style={{
                  color: active ? brand.colors.gold : 'rgba(255,255,255,0.38)',
                  textShadow: active ? '0 0 12px rgba(245,184,46,0.65)' : 'none',
                }}
              >
                {active ? '● ' : '○ '}
                {stage.label}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
