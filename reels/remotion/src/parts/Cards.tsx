import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { Word } from '../types';
import { C, LAYOUT, fontFamily } from '../theme';
import { assertFits } from './fit';

// Template B's three card scenes: Before, After, Check yours.
// Everything is drawn here: a made-up page, never a real business's site and
// never a screenshot. Parts appear when the voice says the matching word,
// so something on screen changes at least every 3 s.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.out(Easing.cubic);
const appear = (t: number, at: number, dur = 0.25) => interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: ease });

/** Seconds into the scene when the first word matching `re` starts; `fallback` (0–1 of the scene) if none matches. */
export const cue = (words: Word[], sceneStart: number, seconds: number, re: RegExp, fallback: number) => {
  const w = words.find((x) => re.test(x.text.toLowerCase().replace(/[^a-z']/g, '')));
  return w ? w.start - sceneStart : fallback * seconds;
};

type CardProps = { t: number; seconds: number; words: Word[]; sceneStart: number };

const Shell: React.FC<{ t: number; chip: string; chipColor: string; chipBg: string; title: string; children: React.ReactNode }> = ({
  t,
  chip,
  chipColor,
  chipBg,
  title,
  children,
}) => {
  const { left, top, width, height } = LAYOUT.card;
  assertFits(title, { fontSize: 72, fontWeight: 800, maxWidth: width - 112, maxLines: 2 });
  const enter = appear(t, 0, 0.35);
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        borderRadius: 40,
        background: C.panel,
        border: `2px solid ${C.line}`,
        boxShadow: '0 24px 60px rgba(14,17,22,0.10)',
        padding: '52px 56px',
        boxSizing: 'border-box',
        fontFamily,
        color: C.fg,
        opacity: enter,
        translate: `0 ${(1 - enter) * 60}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <div style={{ alignSelf: 'flex-start', fontSize: 30, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: chipColor, background: chipBg, padding: '10px 22px', borderRadius: 999 }}>
        {chip}
      </div>
      <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', textWrap: 'balance' }}>{title}</div>
      {children}
    </div>
  );
};

const Stamp: React.FC<{ show: number; text: string; good?: boolean; style?: React.CSSProperties }> = ({ show, text, good, style }) => (
  <div
    style={{
      position: 'absolute',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 22px',
      borderRadius: 16,
      fontSize: 34,
      fontWeight: 800,
      color: '#fff',
      background: good ? C.good : C.bad,
      boxShadow: '0 10px 24px rgba(14,17,22,0.22)',
      opacity: show,
      scale: String(interpolate(show, [0, 1], [1.4, 1])),
      rotate: '-3deg',
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    <span style={{ fontSize: 38 }}>{good ? '✓' : '✕'}</span>
    {text}
  </div>
);

// Before: the problem on a made-up page. Prices are a picture, hours are a PDF.
export const BeforeCard: React.FC<CardProps & { title: string }> = ({ t, seconds, words, sceneStart, title }) => {
  const atImage = cue(words, sceneStart, seconds, /^(image|photo|picture)$/, 0.3);
  const atPdf = cue(words, sceneStart, seconds, /^pdf$/, 0.5);
  const atPeople = cue(words, sceneStart, seconds, /^people$/, 0.62);
  const atAi = cue(words, sceneStart, seconds, /^ai$/, 0.85);
  return (
    <Shell t={t} chip="The problem" chipColor={C.bad} chipBg={C.badSoft} title={title}>
      <div style={{ position: 'relative', border: `2px solid ${C.line}`, borderRadius: 24, overflow: 'visible', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', borderBottom: `2px solid ${C.line}`, background: C.bg, borderRadius: '24px 24px 0 0' }}>
          {['#f87171', '#fbbf24', '#34d399'].map((c) => (
            <span key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
          ))}
          <span style={{ marginLeft: 14, fontSize: 26, color: C.muted, fontWeight: 600 }}>yourbusiness.example</span>
        </div>
        <div style={{ padding: '22px 26px 26px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 34, fontWeight: 800 }}>Our prices</div>
          <div style={{ position: 'relative', height: 170, borderRadius: 18, background: 'linear-gradient(135deg,#f3e8d6,#e7d3b4)', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: '20px 60px', background: '#3b3027', borderRadius: 10, rotate: '-2deg', padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[0.8, 0.62, 0.72, 0.5].map((w, i) => (
                <div key={i} style={{ height: 12, width: `${w * 100}%`, borderRadius: 6, background: 'rgba(255,246,230,0.75)', filter: 'blur(1.2px)' }} />
              ))}
            </div>
            <div style={{ position: 'absolute', right: 12, bottom: 10, fontSize: 22, fontWeight: 700, color: '#fff', background: 'rgba(14,17,22,0.6)', padding: '4px 12px', borderRadius: 8 }}>
              prices.jpg
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '12px 18px', border: `2px solid ${C.line}`, borderRadius: 16 }}>
            <div style={{ width: 50, height: 60, borderRadius: 8, background: C.bad, color: '#fff', fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 7, boxSizing: 'border-box' }}>
              PDF
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 30, fontWeight: 800 }}>Opening hours</span>
              <span style={{ fontSize: 24, fontWeight: 600, color: C.muted }}>hours.pdf</span>
            </div>
          </div>
        </div>
        <Stamp show={appear(t, atImage)} text="AI can miss this" style={{ left: 240, top: 170 }} />
        <Stamp show={appear(t, atPdf)} text="AI can miss this" style={{ left: 380, top: 352 }} />
      </div>
      <div style={{ display: 'flex', gap: 20 }}>
        <Pill show={appear(t, atPeople)} good text="People see it" />
        <Pill show={appear(t, atAi)} text="AI may not" />
      </div>
    </Shell>
  );
};

const Pill: React.FC<{ show: number; text: string; good?: boolean }> = ({ show, text, good }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      fontSize: 36,
      fontWeight: 800,
      padding: '14px 26px',
      borderRadius: 999,
      color: good ? C.good : C.bad,
      background: good ? '#e8f6ee' : C.badSoft,
      opacity: show,
      translate: `0 ${(1 - show) * 20}px`,
    }}
  >
    <span>{good ? '✓' : '✕'}</span>
    {text}
  </div>
);

// After: the fix in at most 3 short steps, each appearing as it is said.
export const AfterCard: React.FC<CardProps & { steps: string[]; title: string }> = ({ t, seconds, words, sceneStart, steps, title }) => {
  if (steps.length < 1 || steps.length > 3) throw new Error(`The after card needs 1–3 steps, got ${steps.length}`);
  // Cue each step on its first word ("Type", "Write", "Keep"); fall back to even spacing.
  const at = steps.map((s, i) => {
    const first = s.split(/\s+/)[0].toLowerCase().replace(/[^a-z']/g, '');
    return cue(words, sceneStart, seconds, new RegExp(`^${first}$`), 0.12 + (i * 0.8) / steps.length);
  });
  return (
    <Shell t={t} chip="The fix" chipColor={C.good} chipBg="#e8f6ee" title={title}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 10 }}>
        {steps.map((s, i) => {
          assertFits(s, { fontSize: 50, fontWeight: 700, maxWidth: LAYOUT.card.width - 112 - 96 - 24 - 60, maxLines: 2 });
          const show = appear(t, at[i], 0.3);
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '26px 28px',
                borderRadius: 24,
                background: C.accentSoft,
                opacity: show,
                translate: `${(1 - show) * -40}px 0`,
              }}
            >
              <div style={{ flex: '0 0 72px', height: 72, borderRadius: 36, background: C.accent, color: '#fff', fontSize: 40, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {i + 1}
              </div>
              <div style={{ fontSize: 50, fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.01em', flex: 1, textWrap: 'balance' }}>{s}</div>
              <div style={{ fontSize: 48, color: C.good, fontWeight: 800, opacity: appear(t, at[i] + 0.35, 0.2) }}>✓</div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

// Check yours: one test to try today. A cursor drags over a price shown as a
// picture (nothing selects) and over the same price as text (it highlights).
export const CheckCard: React.FC<CardProps & { test: string }> = ({ t, seconds, words, sceneStart, test }) => {
  const atPicture = cue(words, sceneStart, seconds, /^highlight$/, 0.2);
  const atText = cue(words, sceneStart, seconds, /^mouse$/, 0.45);
  const atVerdict = cue(words, sceneStart, seconds, /^can't$|^cant$/, 0.7);
  const drag = (at: number) => interpolate(t, [at, at + 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const dPic = drag(atPicture);
  const dTxt = drag(atText);
  const PANEL_W = (LAYOUT.card.width - 112 - 24) / 2;
  return (
    <Shell t={t} chip="Check yours" chipColor={C.accentStrong} chipBg={C.accentSoft} title={test}>
      <div style={{ display: 'flex', gap: 24, marginTop: 6 }}>
        {[
          { label: 'Photo', d: dPic, picture: true, at: atPicture },
          { label: 'Text', d: dTxt, picture: false, at: atText },
        ].map((p) => (
          <div key={p.label} style={{ width: PANEL_W, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: C.muted }}>{p.label}</div>
            <div
              style={{
                position: 'relative',
                height: 190,
                borderRadius: 20,
                border: `2px solid ${C.line}`,
                background: p.picture ? 'linear-gradient(135deg,#f3e8d6,#e7d3b4)' : '#fff',
                display: 'flex',
                alignItems: 'center',
                padding: '0 26px',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'relative', fontSize: 40, fontWeight: 700, color: p.picture ? '#3b3027' : C.fg, filter: p.picture ? 'blur(0.6px)' : 'none', fontStyle: p.picture ? 'italic' : 'normal' }}>
                {!p.picture && (
                  <div style={{ position: 'absolute', left: -4, top: -6, bottom: -6, width: `calc(${p.d * 100}% + 8px)`, background: 'rgba(91,107,255,0.35)', borderRadius: 6 }} />
                )}
                <span style={{ position: 'relative' }}>Standard visit</span>
              </div>
              {/* the cursor: an I-beam that drags left to right */}
              <div style={{ position: 'absolute', top: 66, left: 26 + p.d * (PANEL_W - 110), width: 6, height: 60, borderRadius: 3, background: C.fg, opacity: interpolate(t, [p.at - 0.2, p.at, p.at + 1.2, p.at + 1.5], [0, 1, 1, 0], clamp) }} />
            </div>
            <Pill show={appear(t, p.at + 0.9)} good={!p.picture} text={p.picture ? "Can't select" : 'Selects'} />
          </div>
        ))}
      </div>
      <div
        style={{
          marginTop: 10,
          padding: '22px 28px',
          borderRadius: 22,
          background: C.fg,
          color: '#fff',
          fontSize: 44,
          fontWeight: 800,
          opacity: appear(t, atVerdict),
          translate: `0 ${(1 - appear(t, atVerdict)) * 24}px`,
        }}
      >
        Can't select it? It's a photo.
      </div>
    </Shell>
  );
};
