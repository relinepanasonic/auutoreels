import React from 'react';
import { Composition, Still } from 'remotion';
import manifest from './episodes/ep01/manifest.json';
import { Ep01Kaskus } from './compositions/Ep01Kaskus';
import { Ep01KaskusThumb } from './compositions/Ep01KaskusThumb';
import { UniversalReelComposition } from './engine/UniversalReelComposition';
import { UniversalReelProps } from './engine/types';
import {
  SampleConcept1Diorama,
  SampleConcept2Stickman,
  SampleConcept3Sketchbook,
  SampleConcept4Pixar,
  SampleConcept5VectorHuman,
} from './compositions/ConceptSamples';
import defaultBrand from '../clients/umkm-menuju-digital/brand.json';

const FALLBACK_PROPS: UniversalReelProps = {
  brand: defaultBrand as UniversalReelProps['brand'],
  episode: {
    episodeId: 'preview',
    clientId: defaultBrand.clientId,
    pillar: 'ARSIP DIGITAL',
    title: 'Preview',
    beats: [],
  },
  manifest: {
    episodeId: 'preview',
    clientId: defaultBrand.clientId,
    fps: 30,
    durationSeconds: 10,
    durationFrames: 300,
    audioDir: 'ep01',
    beats: [],
    captionChunks: [],
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Universal Multi-Client, JSON-Driven Reel Composition */}
      <Composition
        id="UniversalReel"
        component={UniversalReelComposition as unknown as React.FC<Record<string, unknown>>}
        defaultProps={FALLBACK_PROPS as unknown as Record<string, unknown>}
        calculateMetadata={({ props }) => {
          const p = props as unknown as UniversalReelProps;
          return {
            durationInFrames: p?.manifest?.durationFrames || 300,
            fps: p?.manifest?.fps || 30,
            width: 1080,
            height: 1920,
          };
        }}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* Legacy Ep 01 Composition (kept intact for reference) */}
      <Composition
        id="Ep01Kaskus"
        component={Ep01Kaskus}
        durationInFrames={manifest.durationFrames}
        fps={manifest.fps}
        width={1080}
        height={1920}
      />
      <Still
        id="Ep01KaskusThumb"
        component={Ep01KaskusThumb}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleConcept1Diorama"
        component={SampleConcept1Diorama}
        durationInFrames={330}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleConcept2Stickman"
        component={SampleConcept2Stickman}
        durationInFrames={315}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleConcept3Sketchbook"
        component={SampleConcept3Sketchbook}
        durationInFrames={345}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleConcept4Pixar"
        component={SampleConcept4Pixar}
        durationInFrames={315}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SampleConcept5VectorHuman"
        component={SampleConcept5VectorHuman}
        durationInFrames={420}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
