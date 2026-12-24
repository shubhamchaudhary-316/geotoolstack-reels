import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { C, SAFE, W, fontFamily } from '../theme';

// Parts on every frame of every template.

// The "AI co-founder" tag, top-left, never removed, plus a visible
// "AI-generated" label (Instagram cuts reach for unlabelled realistic AI people).
export const AiTag: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: SAFE.left,
      top: SAFE.top,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '10px 22px 10px 10px',
      borderRadius: 999,
      background: 'rgba(255,255,255,0.94)',
      border: `2px solid ${C.line}`,
      boxShadow: '0 6px 18px rgba(14,17,22,0.10)',
      fontFamily,
    }}
  >
    <span
      style={{
        background: C.accent,
        color: '#fff',
        fontSize: 26,
        fontWeight: 800,
        padding: '6px 14px',
        borderRadius: 999,
        letterSpacing: '0.02em',
      }}
    >
      AI-generated
    </span>
    <span style={{ color: C.fg, fontSize: 28, fontWeight: 700 }}>Kai, AI co-founder</span>
  </div>
);

export const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 10, background: 'rgba(14,17,22,0.08)' }}>
    <div style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%`, height: '100%', background: C.accent }} />
  </div>
);

// The site's logo mark: three stacked bars.
export const LogoMark: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" style={{ display: 'block' }}>
    <g fill={color}>
      <rect x="0" y="12" width="20" height="8" />
      <rect x="3" y="6" width="14" height="5" />
      <rect x="6" y="0" width="8" height="5" />
    </g>
  </svg>
);

// The same end card on every template: logo plus geotoolstack.com, 1.5 s.
export const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const k = (a: number, b: number, from: number | string, to: number | string) =>
    interpolate(t, [a, b], [from, to] as never, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${C.brandFrom}, ${C.brandTo})`,
        opacity: k(0, 0.2, 0, 1),
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily,
        color: '#fff',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 36, marginTop: -260, translate: `0 ${k(0, 0.4, 40, 0)}px` }}>
        <LogoMark size={190} color="#fff" />
        <div style={{ fontSize: 92, fontWeight: 800, letterSpacing: '-0.03em' }}>GEO Tool Stack</div>
        <div
          style={{
            fontSize: 54,
            fontWeight: 700,
            padding: '16px 40px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.16)',
            border: '2px solid rgba(255,255,255,0.45)',
          }}
        >
          {C.url}
        </div>
      </div>
    </AbsoluteFill>
  );
};
