import { loadFont } from '@remotion/google-fonts/Inter';

export const { fontFamily } = loadFont('normal', {
  weights: ['400', '600', '700', '800'],
  subsets: ['latin'],
});

// GEO Tool Stack's colours, the same as on its social cards.
export const C = {
  bg: '#fafbfd',
  panel: '#ffffff',
  line: '#e3e6ef',
  fg: '#0e1116',
  muted: '#5b6475',
  accent: '#5b6bff',
  accentStrong: '#4655e8',
  accentSoft: '#eef0ff',
  good: '#15803d',
  bad: '#dc2626',
  badSoft: '#fdecec',
  brandFrom: '#6b7aff',
  brandTo: '#3a46d1',
  url: 'geotoolstack.com',
};

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Safe area: no text in the bottom 20% or the right 12%, where the
// platform buttons and caption sit. Every text box stays inside these.
export const SAFE = { left: 60, top: 64, right: Math.round(W * 0.88), bottom: Math.round(H * 0.8) };

// Fixed places on the 1080×1920 frame.
export const LAYOUT = {
  card: { left: 96, top: 236, width: 888, height: 820 }, // text inside stays left of SAFE.right
  captions: { left: SAFE.left, top: 1100, width: SAFE.right - SAFE.left, height: 170 },
  bubble: { left: 56, top: 1286, size: 240 }, // bottom edge 1526 < SAFE.bottom
  endCardSeconds: 1.5,
  endCardOverlap: 0.6, // the end card starts this long before the last word ends, so the last line loops into the hook
};
