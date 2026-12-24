import React, { useMemo } from 'react';
import { Audio } from '@remotion/media';
import { useWindowedAudioData, visualizeAudio } from '@remotion/media-utils';
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ReelProps, SceneKind } from './types';
import { C, LAYOUT, fontFamily } from './theme';
import { AvatarBubble, AvatarFull } from './parts/Avatar';
import { AfterCard, BeforeCard, CheckCard } from './parts/Cards';
import { Captions, toChunks } from './parts/Captions';
import { AiTag, EndCard, ProgressBar } from './parts/Chrome';

// Template B "Fix in 30 seconds": one lesson.
//   avatarHook → setup → before → after → checkYours → avatarPayoff → end card
// (hook, setup, three body points, payoff)
// Scene lengths come from the measured voice (timing), not fixed seconds.

const ORDER: SceneKind[] = ['avatarHook', 'setup', 'before', 'after', 'checkYours', 'avatarPayoff'];
const ON_CAMERA: SceneKind[] = ['avatarHook', 'setup', 'avatarPayoff'];

/** Total length: the end card starts just before the last word ends and runs 1.5 s. */
export const reelSeconds = (voiceSeconds: number) => voiceSeconds - LAYOUT.endCardOverlap + LAYOUT.endCardSeconds;

export const TemplateB: React.FC<ReelProps> = ({ script, timing, assets }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const kinds = timing.scenes.map((s) => s.kind).join(',');
  if (kinds !== ORDER.join(',')) throw new Error(`Template B needs scenes ${ORDER.join(',')}, got ${kinds}`);
  if (script.scenes.map((s) => s.kind).join(',') !== kinds) throw new Error('Script and timing scenes differ');

  const chunks = useMemo(() => toChunks(timing.scenes), [timing]);

  // Voice level, for the waveform and the bubble's ring.
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({ src: staticFile(assets.voice), frame, fps, windowInSeconds: 30 });
  const spectrum = audioData
    ? visualizeAudio({ fps, frame, audioData, numberOfSamples: 64, optimizeFor: 'speed', dataOffsetInSeconds })
    : new Array(64).fill(0);
  // Voice energy sits in the low bins; log-scale them so quiet words still move.
  const bars = spectrum.slice(1, 17).map((v) => Math.min(1, Math.max(0, (20 * Math.log10(v + 1e-6) + 60) / 45)));
  const level = bars.reduce((a, b) => a + b, 0) / bars.length;

  const endStart = timing.voiceSeconds - LAYOUT.endCardOverlap;
  // A scene is on screen from its first word (the first scene from 0) until the next scene's first word.
  const visual = timing.scenes.map((s, i) => ({
    ...s,
    from: i === 0 ? 0 : s.start,
    to: i === timing.scenes.length - 1 ? durationInFrames / fps : timing.scenes[i + 1].start,
  }));

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily }}>
      {visual.map((s, i) => {
        const scene = script.scenes[i];
        const from = Math.round(s.from * fps);
        const dur = Math.max(1, Math.round(s.to * fps) - from);
        const local = t - s.from;
        const seconds = s.to - s.from;
        const cardProps = { t: local, seconds, words: s.words, sceneStart: s.from };
        return (
          <Sequence key={s.kind} from={from} durationInFrames={dur} name={s.kind}>
            {ON_CAMERA.includes(s.kind) ? (
              <AvatarFull face={assets.face} t={local} seconds={seconds} bars={bars} zoomFrom={s.kind === 'avatarHook' ? 1.04 : 1} headline={scene.onScreen} />
            ) : (
              <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 20%, #ffffff, ${C.bg} 60%, ${C.accentSoft})` }}>
                {s.kind === 'before' && <BeforeCard {...cardProps} title={scene.title ?? 'The problem'} />}
                {s.kind === 'after' && <AfterCard {...cardProps} steps={scene.steps ?? []} title={scene.title ?? 'The fix'} />}
                {s.kind === 'checkYours' && <CheckCard {...cardProps} test={scene.test ?? ''} />}
                <AvatarBubble
                  cutout={assets.cutout}
                  level={level}
                  enter={interpolate(local, [0.1, 0.45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) })}
                />
              </AbsoluteFill>
            )}
            {s.kind !== 'avatarHook' && s.kind !== 'setup' && <Audio src={staticFile(assets.whoosh)} volume={0.5} />}
          </Sequence>
        );
      })}

      {t >= endStart && <EndCard t={t - endStart} />}
      <Captions chunks={chunks} t={t} onDark={t >= endStart + 0.1} />
      <AiTag />
      <ProgressBar progress={frame / Math.max(1, durationInFrames - 1)} />

      <Audio src={staticFile(assets.voice)} />
      <Audio src={staticFile(assets.bed)} />
    </AbsoluteFill>
  );
};
