// Word timings for the captions.
//
// Chatterbox gives no word timings, so whisper.cpp (base.en, via
// @remotion/install-whisper-cpp) listens to each scene's audio. The words shown
// on screen are always the script's own words; whisper only says when each one
// is spoken. Its words are matched to the script letter by letter, so "ChatGPT"
// heard as "Chat GPT" still lines up; any word it missed gets a time between
// its neighbours.
//
//   node scripts/align.mjs <script.json> <voice dir> <out timing.json>
//
// <voice dir> holds voice.json and scene-N.wav from scripts/reels/voice.py.
// WHISPER_DIR (default ~/.cache/whisper-cpp) holds the build and the model, so
// the workflow can cache it.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from '@remotion/install-whisper-cpp';

const WHISPER_VERSION = '1.7.6';
const MODEL = 'base.en';

const [scriptPath, voiceDir, outPath] = process.argv.slice(2);
if (!outPath) {
  console.error('usage: node scripts/align.mjs <script.json> <voice dir> <out timing.json>');
  process.exit(2);
}
const whisperDir = process.env.WHISPER_DIR || path.join(homedir(), '.cache', 'whisper-cpp');

const script = JSON.parse(readFileSync(scriptPath, 'utf8'));
const voice = JSON.parse(readFileSync(path.join(voiceDir, 'voice.json'), 'utf8'));
if (voice.scenes.length !== script.scenes.length) throw new Error('voice.json and the script have different scene counts');

await installWhisperCpp({ to: whisperDir, version: WHISPER_VERSION, printOutput: false });
await downloadWhisperModel({ model: MODEL, folder: whisperDir, printOutput: false });

const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Script words with times, from whisper's words, matched letter by letter. */
export const alignWords = (scriptWords, heard) => {
  const sChars = [];
  scriptWords.forEach((w, i) => [...key(w)].forEach((ch) => sChars.push({ ch, i })));
  const hChars = [];
  for (const h of heard) {
    const k = [...key(h.text)];
    k.forEach((ch, j) => hChars.push({ ch, t: h.start + ((h.end - h.start) * j) / Math.max(1, k.length), tEnd: h.start + ((h.end - h.start) * (j + 1)) / Math.max(1, k.length) }));
  }
  // Longest-common-subsequence over letters (small: ~150 × 150 per scene).
  const n = sChars.length;
  const m = hChars.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let a = n - 1; a >= 0; a--)
    for (let b = m - 1; b >= 0; b--)
      dp[a][b] = sChars[a].ch === hChars[b].ch ? dp[a + 1][b + 1] + 1 : Math.max(dp[a + 1][b], dp[a][b + 1]);
  const times = scriptWords.map(() => ({ start: null, end: null }));
  for (let a = 0, b = 0; a < n && b < m; ) {
    if (sChars[a].ch === hChars[b].ch) {
      const w = times[sChars[a].i];
      if (w.start === null) w.start = hChars[b].t;
      w.end = hChars[b].tEnd;
      a++;
      b++;
    } else if (dp[a + 1][b] >= dp[a][b + 1]) a++;
    else b++;
  }
  // Fill words whisper missed, then keep times in order.
  const first = heard.length ? heard[0].start : 0;
  const last = heard.length ? heard[heard.length - 1].end : 0.5;
  for (let i = 0; i < times.length; i++) {
    if (times[i].start !== null) continue;
    let j = i;
    while (j < times.length && times[j].start === null) j++;
    const from = i === 0 ? first : times[i - 1].end;
    const to = j < times.length ? times[j].start : last;
    for (let k = i; k < j; k++) {
      times[k].start = from + ((to - from) * (k - i)) / (j - i);
      times[k].end = from + ((to - from) * (k - i + 1)) / (j - i);
    }
    i = j - 1;
  }
  let prev = 0;
  return scriptWords.map((text, i) => {
    const start = Math.max(times[i].start, prev);
    const end = Math.max(times[i].end, start + 0.05);
    prev = start + 0.01;
    return { text, start, end };
  });
};

const scenes = [];
const report = [];
for (const [i, s] of voice.scenes.entries()) {
  const wav = path.join(voiceDir, s.file);
  const wav16 = wav.replace(/\.wav$/, '.16k.wav');
  if (!existsSync(wav16)) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-ar', '16000', '-ac', '1', wav16]);
  const out = await transcribe({ inputPath: wav16, whisperPath: whisperDir, whisperCppVersion: WHISPER_VERSION, model: MODEL, modelFolder: whisperDir, tokenLevelTimestamps: true, splitOnWord: true });
  const { captions } = toCaptions({ whisperCppOutput: out });
  const heard = captions.filter((c) => key(c.text)).map((c) => ({ text: c.text.trim(), start: c.startMs / 1000, end: c.endMs / 1000 }));
  const said = script.scenes[i].say.split(/\s+/).filter(Boolean);
  const words = alignWords(said, heard).map((w) => ({ text: w.text, start: +(w.start + s.start).toFixed(3), end: +(Math.min(w.end, s.seconds) + s.start).toFixed(3) }));
  scenes.push({ kind: s.kind, start: words[0].start, end: words[words.length - 1].end, words });
  report.push({ kind: s.kind, heard: heard.map((h) => h.text).join(' '), seconds: +(words[words.length - 1].end - words[0].start).toFixed(2) });
}

const timing = { voiceSeconds: scenes[scenes.length - 1].end, scenes };
writeFileSync(outPath, JSON.stringify(timing, null, 2) + '\n');
for (const r of report) console.log(`${r.kind.padEnd(13)} ${String(r.seconds).padStart(5)} s  heard: ${r.heard}`);
console.log(`voice ends at ${timing.voiceSeconds.toFixed(2)} s; hook ${report[0].seconds} s (check 2 wants ≤ 3.0 s)`);
