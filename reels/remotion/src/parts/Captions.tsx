import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { SceneTiming, Word } from '../types';
import { C, LAYOUT, fontFamily } from '../theme';
import { assertFits } from './fit';

// Word-by-word captions: at most 3 words per chunk, the word
// being said in the accent colour. Chunks break early after punctuation so a
// chunk never straddles two sentences, and never cross a scene.
const MAX_WORDS = 3;
const FONT = 80;
const WEIGHT = 800;

type Chunk = { words: Word[]; start: number; end: number };

export const toChunks = (scenes: SceneTiming[]): Chunk[] => {
  const chunks: Chunk[] = [];
  for (const scene of scenes) {
    let cur: Word[] = [];
    const flush = () => {
      if (cur.length) chunks.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
      cur = [];
    };
    for (const w of scene.words) {
      cur.push(w);
      if (cur.length === MAX_WORDS || /[.,:;?!]$/.test(w.text)) flush();
    }
    flush();
  }
  // Each chunk stays up until the next one starts (no flicker in short pauses),
  // but not more than 0.6 s after its last word.
  chunks.forEach((c, i) => {
    const next = chunks[i + 1];
    c.end = next ? Math.min(next.start, c.end + 0.6) : c.end + 0.6;
  });
  return chunks;
};

// onDark: over the blue end card, white words with a dark shadow instead of the white halo.
export const Captions: React.FC<{ chunks: Chunk[]; t: number; onDark?: boolean }> = ({ chunks, t, onDark = false }) => {
  const chunk = chunks.find((c) => t >= c.start && t < c.end);
  if (!chunk) return null;
  const text = chunk.words.map((w) => w.text).join(' ');
  assertFits(text, { fontSize: FONT, fontWeight: WEIGHT, maxWidth: LAYOUT.captions.width, maxLines: 2 });
  const pop = interpolate(t - chunk.start, [0, 0.12], [0.88, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        position: 'absolute',
        ...{ left: LAYOUT.captions.left, top: LAYOUT.captions.top, width: LAYOUT.captions.width, height: LAYOUT.captions.height },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontFamily,
          fontSize: FONT,
          fontWeight: WEIGHT,
          lineHeight: 1.05,
          letterSpacing: '-0.02em',
          color: onDark ? '#fff' : C.fg,
          scale: String(pop),
          textWrap: 'balance',
          // A white halo keeps dark text readable on the portrait and on cards.
          textShadow: onDark
            ? '0 3px 12px rgba(14,17,22,0.45)'
            : '0 0 4px #fff, 0 0 10px #fff, 0 0 18px rgba(255,255,255,0.9), 0 3px 0 rgba(255,255,255,0.9)',
        }}
      >
        {chunk.words.map((w, i) => (
          <span key={i} style={{ color: t >= w.start && t < (chunk.words[i + 1]?.start ?? chunk.end) ? (onDark ? '#fde68a' : C.accent) : onDark ? '#fff' : C.fg }}>
            {w.text}
            {i < chunk.words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};
