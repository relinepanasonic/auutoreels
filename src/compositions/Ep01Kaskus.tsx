import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import manifest from '../episodes/ep01/manifest.json';
import { UnifiedBeat, UnifiedBeatRenderer } from '../components/UnifiedMotionGraphics';
import { WordCaptions, CaptionChunk } from '../components/WordCaptions';
import { BrandWatermark } from '../components/BrandWatermark';
import { COLORS } from '../brand/theme';

const BEAT_SFX: Record<string, string> = {
  beat2_seattle: 'ep01/sfx/whoosh.mp3',
  beat3_fjb: 'ep01/sfx/pop.mp3',
  beat4_rekber: 'ep01/sfx/cash_chime.mp3',
  beat5_decline: 'ep01/sfx/alert_ping.mp3',
  beat6_bridge: 'ep01/sfx/cash_chime.mp3',
};

export const Ep01Kaskus: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const beats = manifest.beats as UnifiedBeat[];
  const chunks = manifest.captionChunks as CaptionChunk[];
  const progress = Math.min(1, frame / durationInFrames);

  return (
    <AbsoluteFill style={{ backgroundColor: '#070B12' }}>
      {/* Fast-Paced Documentary Voiceover (+12% tempo) */}
      <Audio src={staticFile('ep01/voiceover.mp3')} volume={1.0} />

      {/* Energetic 122 BPM Rhythmic Documentary BGM */}
      <Audio src={staticFile('ep01/bgm.mp3')} volume={0.28} />

      {/* Cohesive 3D Prof + Unified Dark-Glass Motion Graphics (Smooth Cross-Fade Transitions!) */}
      {beats.map((beat, idx) => {
        const startFrame = idx === 0 ? 0 : Math.max(0, Math.floor(beat.start * fps) - 6);
        const endFrame =
          idx === beats.length - 1
            ? durationInFrames
            : Math.floor(beats[idx + 1].start * fps) + 4;
        const dur = Math.max(1, endFrame - startFrame);
        const sfxFile = BEAT_SFX[beat.id];

        return (
          <Sequence key={beat.id} from={startFrame} durationInFrames={dur}>
            <UnifiedBeatRenderer beat={beat} durationFrames={dur} isFirst={idx === 0} />
            {sfxFile && (
              <Sequence from={4} durationInFrames={30}>
                <Audio src={staticFile(sfxFile)} volume={0.42} />
              </Sequence>
            )}
          </Sequence>
        );
      })}

      {/* Synced Word-by-Word Pop Captions */}
      <WordCaptions chunks={chunks} />

      {/* Persistent Brand Watermark */}
      <BrandWatermark />

      {/* Sleek Top Gold-Emerald Progress Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          backgroundColor: 'rgba(255,255,255,0.14)',
          zIndex: 60,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${COLORS.emerald} 0%, ${COLORS.gold} 100%)`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
