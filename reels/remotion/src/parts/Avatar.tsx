import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from 'remotion';
import { C, LAYOUT, SAFE, W, fontFamily } from '../theme';
import { assertFits } from './fit';

// Kai as a still portrait: slow motion on the picture plus a voice waveform.

// Full screen, for the hook, setup and payoff. `t` is seconds into the scene.
export const AvatarFull: React.FC<{ face: string; t: number; seconds: number; bars: number[]; zoomFrom?: number; headline?: string }> = ({
  face,
  t,
  seconds,
  bars,
  zoomFrom = 1,
  headline,
}) => (
  <AbsoluteFill style={{ background: '#d9dadc', overflow: 'hidden' }}>
    <Img
      src={staticFile(face)}
      style={{
        position: 'absolute',
        height: '100%',
        left: '50%',
        top: 0,
        translate: '-50% 0',
        transformOrigin: '50% 30%',
        scale: String(interpolate(t, [0, Math.max(seconds, 0.1)], [zoomFrom, zoomFrom + 0.06], { extrapolateRight: 'clamp' })),
      }}
    />
    <Waveform bars={bars} top={1320} width={520} height={110} />
    {headline ? <Headline text={headline} t={t} /> : null}
  </AbsoluteFill>
);

// The bold on-screen line with Kai (the hook's matching text), above the face.
const Headline: React.FC<{ text: string; t: number }> = ({ text, t }) => {
  const width = SAFE.right - SAFE.left;
  assertFits(text, { fontSize: 70, fontWeight: 800, maxWidth: width - 64, maxLines: 3 });
  const k = interpolate(t, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4)) });
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: 170, width, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          fontFamily,
          fontSize: 70,
          fontWeight: 800,
          lineHeight: 1.08,
          letterSpacing: '-0.025em',
          textAlign: 'center',
          textWrap: 'balance',
          color: C.fg,
          background: 'rgba(255,255,255,0.95)',
          padding: '22px 32px',
          borderRadius: 28,
          boxShadow: '0 16px 40px rgba(14,17,22,0.18)',
          opacity: k,
          scale: String(interpolate(k, [0, 1], [0.85, 1])),
          rotate: '-1.5deg',
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Waveform: React.FC<{ bars: number[]; top: number; width: number; height: number }> = ({ bars, top, width, height }) => {
  const gap = 8;
  const barW = (width - gap * (bars.length - 1)) / bars.length;
  return (
    <div style={{ position: 'absolute', top, left: (W - width) / 2, width, height, display: 'flex', alignItems: 'center', gap }}>
      {bars.map((v, i) => (
        <div
          key={i}
          style={{
            width: barW,
            height: Math.max(barW, v * height),
            borderRadius: barW,
            background: C.accent,
            opacity: 0.9,
            boxShadow: '0 0 0 3px rgba(255,255,255,0.7)',
          }}
        />
      ))}
    </div>
  );
};

// The corner "avatar bubble" over the cards: Kai cut out of the portrait once
// with rembg, on our own background, with a ring that moves with the voice.
export const AvatarBubble: React.FC<{ cutout: string; level: number; enter: number }> = ({ cutout, level, enter }) => {
  const { left, top, size } = LAYOUT.bubble;
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        scale: String(interpolate(enter, [0, 1], [0.6, 1])),
        opacity: enter,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -10 - level * 14,
          borderRadius: '50%',
          background: C.accent,
          opacity: 0.25 + level * 0.5,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          overflow: 'hidden',
          background: `linear-gradient(160deg, ${C.accentSoft}, #c9cfff)`,
          border: '6px solid #fff',
          boxShadow: '0 10px 30px rgba(14,17,22,0.18)',
        }}
      >
        <Img
          src={staticFile(cutout)}
          style={{ position: 'absolute', width: size * 1.55, left: '50%', top: -size * 0.06, translate: '-50% 0' }}
        />
      </div>
    </div>
  );
};
