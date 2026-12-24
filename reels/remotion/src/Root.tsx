import React from 'react';
import { Composition } from 'remotion';
import { TemplateB, reelSeconds } from './TemplateB';
import type { ReelProps } from './types';
import { FPS, H, W } from './theme';

// Props come from the workflow (--props=props.json): the script plus the
// measured timing. These defaults only let Studio open without them.
const emptyProps: ReelProps = {
  script: { date: '', template: 'B', materialId: '', takeaway: '', hookType: '', scenes: [], captions: {} },
  timing: { voiceSeconds: 1, scenes: [] },
  assets: { voice: 'voice.wav', bed: 'bed.wav', whoosh: 'whoosh.wav', face: 'face.png', cutout: 'kai-cutout.png' },
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="TemplateB"
    component={TemplateB}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={FPS * 30}
    defaultProps={emptyProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(reelSeconds(props.timing.voiceSeconds) * FPS) })}
  />
);
