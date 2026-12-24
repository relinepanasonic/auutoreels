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
import { UniversalBeatRenderer, resolveBrandPalette } from './UniversalMotionGraphics';
import { CartoonConversationStage } from './CartoonConversationStage';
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
  const palette = resolveBrandPalette(brand);
  const isConversation =
    brand.videoFormatMode === 'cartoon-conversation' ||
    brand.stylePreset === 'dialog-3d' ||
    Boolean(episode.conversationMode) ||
    Boolean(manifest.conversationMode) ||
    manifest.captionChunks.some(
      (c) => c.speaker === 'icon' || c.words.some((w) => w.speaker === 'icon')
    );

  return (
    <AbsoluteFill style={{ backgroundColor: isConversation ? '#0B0F1A' : palette.canvas60 }}>
      {/* Clean Studio-Mastered Voiceover */}
      <Audio src={staticFile(`${manifest.audioDir}/voiceover.mp3`)} volume={1.0} />

      {/* Rhythmic Documentary BGM */}
      <Audio src={staticFile(`${manifest.audioDir}/bgm.mp3`)} volume={brand.audio.bgmVolume} />

      {isConversation ? (
        <>
          {/* 2-Person Cartoon Conversation Mode (1 Human + 1 Icon + Floating Dialog Pills) */}
          <CartoonConversationStage brand={brand} episode={episode} manifest={manifest} />

          {/* Keep Beat Transition SFX active in Conversation Mode */}
          {manifest.beats.map((timing, idx) => {
            const beatSpec = episode.beats.find((b) => b.id === timing.id) || episode.beats[idx];
            if (!beatSpec?.sfx) return null;
            const startFrame = idx === 0 ? 0 : Math.max(0, Math.floor(timing.start * fps) - 4);
            return (
              <Sequence key={`sfx-${timing.id}`} from={startFrame + 4} durationInFrames={30}>
                <Audio src={staticFile(`${manifest.audioDir}/sfx/${beatSpec.sfx}.mp3`)} volume={0.36} />
              </Sequence>
            );
          })}
        </>
      ) : (
        <>
          {/* 1-Way Motion Graphic Mode (Data-Driven Multi-Scene Beats + Pop Captions) */}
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

          {/* Word-by-Word Pop Captions (60-30-10 Brand Matched) */}
          <WordCaptions chunks={manifest.captionChunks} brand={brand} />
        </>
      )}

      {/* Multi-Tenant Top-Right Brand Watermark Pill */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          right: 48,
          padding: '10px 22px',
          borderRadius: 999,
          background: palette.isLight
            ? `linear-gradient(135deg, ${palette.brand30} 0%, ${palette.brand30Deep} 100%)`
            : 'rgba(8, 14, 22, 0.88)',
          border: palette.isLight
            ? `2px solid rgba(255,255,255,0.85)`
            : `1.5px solid ${palette.brand30}`,
          boxShadow: palette.isLight
            ? '0 10px 26px rgba(3, 105, 161, 0.28)'
            : '0 8px 20px rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 55,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: palette.accent10Bright,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            fontWeight: 900,
            color: '#0F172A',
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
            color: '#FFFFFF',
          }}
        >
          {brand.watermarkText}
        </span>
      </div>

      {/* 4-Stage Dopamine Story Progress Timeline (60-30-10 Brand Matched) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          padding: '18px 36px 14px',
          background: palette.isLight
            ? 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.72) 70%, rgba(255,255,255,0) 100%)'
            : 'linear-gradient(180deg, rgba(7,11,18,0.86) 0%, rgba(7,11,18,0) 100%)',
        }}
      >
        <div
          style={{
            height: 10,
            width: '100%',
            borderRadius: 999,
            backgroundColor: palette.isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255,255,255,0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${palette.brand30} 0%, ${palette.brand30} 82%, ${palette.accent10Bright} 100%)`,
              borderRadius: 999,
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
                  color: active
                    ? palette.isLight
                      ? palette.brand30Deep
                      : palette.accent10Bright
                    : palette.isLight
                    ? 'rgba(15,23,42,0.34)'
                    : 'rgba(255,255,255,0.38)',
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
