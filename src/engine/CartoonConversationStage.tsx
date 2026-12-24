import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { jakarta } from '../brand/theme';
import { AudioManifest, BrandKit, CaptionChunk, DialogSpeaker, EpisodeSpec } from './types';
import { resolveBrandPalette } from './UniversalMotionGraphics';

/**
 * Resolve the 2-character artwork pair (Human wide/medium shot + Icon close-up shot)
 * based on the workspace's chosen stylePreset so ALL shared cartoon styles support
 * 2-Person Cartoon Conversation (1 Human + 1 Icon) seamlessly!
 */
function resolveConversationArt(stylePreset?: string): {
  humanImg: string;
  iconImg: string;
  humanLabel: string;
  iconLabel: string;
  humanAccent: string;
  iconAccent: string;
} {
  switch (stylePreset) {
    case 'stickman-lore':
      return {
        humanImg: 'samples_art/c2_1.jpg',
        iconImg: 'samples_art/c2_2.jpg',
        humanLabel: 'KARAKTER',
        iconLabel: 'IKON',
        humanAccent: '#FACC15',
        iconAccent: '#38BDF8',
      };
    case 'dark-studio':
      return {
        humanImg: 'samples_art/c1_1.jpg',
        iconImg: 'samples_art/c1_2.jpg',
        humanLabel: 'PEKERJA',
        iconLabel: 'IKON',
        humanAccent: '#F59E0B',
        iconAccent: '#34D399',
      };
    case 'sketchbook-fable':
      return {
        humanImg: 'samples_art/c3_1.jpg',
        iconImg: 'samples_art/c3_2.jpg',
        humanLabel: 'MANUSIA',
        iconLabel: 'SI RUBAH',
        humanAccent: '#F97316',
        iconAccent: '#10B981',
      };
    case 'kurzgesagt-vector':
      return {
        humanImg: 'samples_art/c5_1.jpg',
        iconImg: 'samples_art/c5_2.jpg',
        humanLabel: 'FOUNDER',
        iconLabel: 'IKON DATA',
        humanAccent: '#38BDF8',
        iconAccent: '#FACC15',
      };
    case 'dialog-3d':
    case 'pixar-3d-story':
    default:
      return {
        humanImg: 'samples_art/c6_human_wide.jpg',
        iconImg: 'samples_art/c6_icon_closeup.jpg',
        humanLabel: 'MANUSIA',
        iconLabel: 'IKON',
        humanAccent: '#FACC15',
        iconAccent: '#FB923C',
      };
  }
}

function resolveChunkSpeaker(chunk: CaptionChunk | undefined): DialogSpeaker {
  if (!chunk) return 'human';
  if (chunk.speaker === 'icon' || chunk.speaker === 'human') return chunk.speaker;
  const wordSpeaker = chunk.words.find((w) => w.speaker === 'icon' || w.speaker === 'human')?.speaker;
  return wordSpeaker || 'human';
}

/**
 * 2-Person Cartoon Conversation Stage (1 Human + 1 Icon)
 * Inspired by @canwebuildthis:
 * - Dynamic shot switching between Human (at cozy desk) & Cute Icon (desk mascot close-up)
 * - Bouncy micro-motion & breathing camera synced to whoever is currently talking
 * - 20% mini motion-graphic headline/stat badge at the top
 * - Floating frosted-dark dialog pill positioned cleanly in upper headroom with speaker tag & live equalizer
 */
export const CartoonConversationStage: React.FC<{
  brand: BrandKit;
  episode: EpisodeSpec;
  manifest: AudioManifest;
}> = ({ brand, episode, manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;
  const palette = resolveBrandPalette(brand);
  const art = resolveConversationArt(brand.stylePreset);

  // Locate active caption chunk (or most recent chunk so speaker camera holds naturally during pauses)
  const activeChunkIdx = manifest.captionChunks.findIndex(
    (c) => timeSec >= c.start - 0.05 && timeSec <= c.end + 0.16
  );
  const activeChunk = activeChunkIdx >= 0 ? manifest.captionChunks[activeChunkIdx] : undefined;

  let lastSpokenChunk = activeChunk;
  if (!lastSpokenChunk) {
    for (let i = manifest.captionChunks.length - 1; i >= 0; i--) {
      if (timeSec >= manifest.captionChunks[i].start - 0.05) {
        lastSpokenChunk = manifest.captionChunks[i];
        break;
      }
    }
  }
  const activeSpeaker: DialogSpeaker = resolveChunkSpeaker(lastSpokenChunk);
  const isIconSpeaking = activeSpeaker === 'icon';

  // Find when the current speaker turn began (for crisp camera cut whip-zoom!)
  let turnStartSec = 0;
  if (lastSpokenChunk) {
    const idx = manifest.captionChunks.indexOf(lastSpokenChunk);
    turnStartSec = lastSpokenChunk.start;
    for (let i = idx - 1; i >= 0; i--) {
      if (resolveChunkSpeaker(manifest.captionChunks[i]) === activeSpeaker) {
        turnStartSec = manifest.captionChunks[i].start;
      } else {
        break;
      }
    }
  }
  const turnStartFrame = Math.floor(turnStartSec * fps);
  const framesSinceTurn = Math.max(0, frame - turnStartFrame);

  // Snappy camera punch-in on speaker switch
  const cutSpring = spring({
    frame: framesSinceTurn,
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.65 },
  });
  const baseScale = isIconSpeaking ? 1.07 : 1.04;
  const cutZoom = interpolate(cutSpring, [0, 1], [baseScale + 0.06, baseScale]);

  // Lively talking bounce when words are actively spoken
  const isActivelySpeaking = Boolean(
    activeChunk && activeChunk.words.some((w) => timeSec >= w.start - 0.04 && timeSec <= w.end + 0.06)
  );
  const talkBounceY = isActivelySpeaking
    ? Math.sin(frame * (isIconSpeaking ? 0.62 : 0.42)) * (isIconSpeaking ? 7 : 3.5)
    : Math.sin(frame * 0.07) * 2;
  const camSwayX = Math.sin(frame * 0.032) * 10;
  const camSwayY = Math.cos(frame * 0.026) * 7 + talkBounceY;

  // Locate active beat for the 20% mini motion-graphic callout pill at top
  const activeBeatTiming =
    manifest.beats.find((b) => timeSec >= b.start && timeSec <= b.end) || manifest.beats[0];
  const activeBeatSpec =
    (activeBeatTiming && episode.beats.find((b) => b.id === activeBeatTiming.id)) || episode.beats[0];
  const topScene = activeBeatSpec?.scenes?.[0];
  const miniCallout =
    topScene?.headline || topScene?.eyebrow || activeBeatSpec?.label || episode.title;

  // Soft warm floating bokeh motes
  const bokeh = Array.from({ length: 12 }, (_, i) => {
    const px = ((i * 193 + 90) % 960) + 60;
    const py = (((i * 241 + 80) - frame * (0.9 + (i % 3) * 0.45)) % 1920 + 1920) % 1920;
    const r = 6 + (i % 4) * 5;
    const op = 0.14 + Math.sin(frame * 0.06 + i * 1.1) * 0.1;
    const fill = i % 2 === 0 ? art.humanAccent : art.iconAccent;
    return { px, py, r, op, fill };
  });

  // Chunk spring animation for the @canwebuildthis-style floating dialog pill
  const chunkStartFrame = activeChunk ? Math.floor(activeChunk.start * fps) : frame;
  const pillPop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 14, stiffness: 280, mass: 0.55 },
  });

  const speakerAccent = isIconSpeaking ? art.iconAccent : art.humanAccent;
  const speakerLabel = isIconSpeaking ? art.iconLabel : art.humanLabel;
  const speakerEmoji = isIconSpeaking ? '✨' : '🧑';

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0F1A', overflow: 'hidden' }}>
      {/* Active Character 3D Scene Layer */}
      <Img
        src={staticFile(isIconSpeaking ? art.iconImg : art.humanImg)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `translate(${camSwayX}px, ${camSwayY}px) scale(${cutZoom})`,
          filter: isIconSpeaking
            ? 'contrast(1.04) saturate(1.08)'
            : 'contrast(1.03) saturate(1.04)',
        }}
      />

      {/* Subtle Warm Bokeh Motes */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {bokeh.map((b, idx) => (
          <circle
            key={idx}
            cx={b.px}
            cy={b.py}
            r={b.r}
            fill={b.fill}
            opacity={Math.max(0.04, b.op)}
          />
        ))}
      </svg>

      {/* Top & Bottom Cinema Readability Scrims */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(8,12,22,0.82) 0%, rgba(8,12,22,0.28) 28%, rgba(8,12,22,0.0) 48%, rgba(8,12,22,0.18) 78%, rgba(8,12,22,0.78) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Active Speaker Color Rim Glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: `inset 0 0 110px ${speakerAccent}30`,
          pointerEvents: 'none',
        }}
      />

      {/* 20% Mini Motion-Graphic Context Card (Top-Left, balanced with Top-Right Brand Pill) */}
      <div
        style={{
          position: 'absolute',
          top: 108,
          left: 48,
          maxWidth: 530,
          padding: '10px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(10, 15, 28, 0.80)',
          border: `1.5px solid ${palette.brand30}80`,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 48,
          boxShadow: '0 8px 24px rgba(0,0,0,0.42)',
        }}
      >
        <span style={{ fontSize: 18 }}>💬</span>
        <span
          style={{
            fontFamily: jakarta.fontFamily,
            fontSize: 18,
            fontWeight: 800,
            color: '#F8FAFC',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {miniCallout}
        </span>
      </div>

      {/* @canwebuildthis-Style Floating Frosted-Dark Dialog Bubble in Upper Headroom */}
      {activeChunk && (
        <div
          style={{
            position: 'absolute',
            top: 230,
            left: 58,
            right: 58,
            display: 'flex',
            flexDirection: 'column',
            alignItems: isIconSpeaking ? 'flex-end' : 'flex-start',
            zIndex: 50,
            transform: `scale(${0.92 + pillPop * 0.08}) translateY(${(1 - pillPop) * 16}px)`,
          }}
        >
          {/* Speaker Identity Tag + Live Voice Equalizer */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 12,
              padding: '7px 18px',
              borderRadius: 999,
              backgroundColor: 'rgba(10, 14, 24, 0.90)',
              border: `2px solid ${speakerAccent}`,
              boxShadow: `0 6px 20px ${speakerAccent}38`,
            }}
          >
            <span style={{ fontSize: 20 }}>{speakerEmoji}</span>
            <span
              style={{
                fontFamily: jakarta.fontFamily,
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: '0.1em',
                color: speakerAccent,
              }}
            >
              {speakerLabel}
            </span>
            {/* 3-bar mini voice equalizer */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 18, marginLeft: 4 }}>
              {[0, 1, 2].map((bar) => {
                const h = isActivelySpeaking
                  ? 6 + Math.abs(Math.sin(frame * 0.5 + bar * 1.4)) * 12
                  : 5;
                return (
                  <div
                    key={bar}
                    style={{
                      width: 4,
                      height: h,
                      borderRadius: 99,
                      backgroundColor: speakerAccent,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Crisp Minimal Dark Dialog Pill */}
          <div
            style={{
              maxWidth: 860,
              padding: '24px 36px',
              borderRadius: 28,
              borderTopLeftRadius: isIconSpeaking ? 28 : 8,
              borderTopRightRadius: isIconSpeaking ? 8 : 28,
              backgroundColor: 'rgba(13, 17, 27, 0.88)',
              border: `2px solid ${speakerAccent}66`,
              boxShadow: '0 22px 50px rgba(0, 0, 0, 0.62)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 14px',
              justifyContent: isIconSpeaking ? 'flex-end' : 'flex-start',
            }}
          >
            {activeChunk.words.map((w, idx) => {
              const isSpoken = timeSec >= w.start - 0.03;
              const isCurrent = timeSec >= w.start - 0.03 && timeSec <= w.end + 0.08;
              const wColor = !isSpoken
                ? 'rgba(255, 255, 255, 0.45)'
                : w.highlight || isCurrent
                ? speakerAccent
                : '#FFFFFF';

              return (
                <span
                  key={`${idx}-${w.word}`}
                  style={{
                    fontFamily: jakarta.fontFamily,
                    fontSize: 48,
                    fontWeight: 800,
                    lineHeight: 1.18,
                    color: wColor,
                    textShadow: isCurrent ? `0 0 18px ${speakerAccent}88` : '0 2px 6px rgba(0,0,0,0.6)',
                    transform: isCurrent ? 'scale(1.06) translateY(-2px)' : 'scale(1)',
                    display: 'inline-block',
                  }}
                >
                  {w.word}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom 2-Character Turn Switch Indicator (Human vs Icon) */}
      <div
        style={{
          position: 'absolute',
          bottom: 130,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          zIndex: 48,
        }}
      >
        {[
          { key: 'human', label: art.humanLabel, emoji: '🧑', accent: art.humanAccent },
          { key: 'icon', label: art.iconLabel, emoji: '✨', accent: art.iconAccent },
        ].map((c) => {
          const active = activeSpeaker === c.key;
          return (
            <div
              key={c.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: active ? 'rgba(13, 17, 27, 0.92)' : 'rgba(13, 17, 27, 0.55)',
                border: active ? `2.5px solid ${c.accent}` : '1.5px solid rgba(255,255,255,0.16)',
                opacity: active ? 1 : 0.52,
                transform: `scale(${active ? 1.06 : 0.94})`,
                boxShadow: active ? `0 10px 28px ${c.accent}44` : 'none',
              }}
            >
              <span style={{ fontSize: 22 }}>{c.emoji}</span>
              <span
                style={{
                  fontFamily: jakarta.fontFamily,
                  fontSize: 19,
                  fontWeight: 800,
                  color: active ? c.accent : '#CBD5E1',
                  letterSpacing: '0.08em',
                }}
              >
                {c.label}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
