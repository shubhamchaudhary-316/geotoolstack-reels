// The two inputs every reel render gets.
//   script  the reel's script JSON (reels/scripts/*.json)
//   timing  measured from the voice: where each scene's audio sits and when each
//           spoken word starts and ends (scripts/align.mjs, whisper.cpp base.en)

// Every reel follows one skeleton: hook (0–3 s) → setup (3–7 s) → 1–3 body
// points (7–25 s) → payoff + one call to action. Template B's body points are before/after/checkYours.
export type SceneKind = 'avatarHook' | 'setup' | 'before' | 'after' | 'checkYours' | 'avatarPayoff';

export type Scene = {
  kind: SceneKind;
  say: string;
  onScreen?: string; // avatar scenes: the bold line shown with Kai (the hook's matching on-screen text)
  title?: string; // card scenes: the card's headline
  steps?: string[]; // after: the fix in at most 3 short steps
  test?: string; // checkYours: the one test to try today
  cta?: string; // avatarPayoff
};

export type Script = {
  date: string;
  template: 'B';
  materialId: string;
  takeaway: string;
  hookType: string;
  scenes: Scene[];
  captions: Record<string, string>;
};

export type Word = { text: string; start: number; end: number }; // seconds, whole reel

export type SceneTiming = { kind: SceneKind; start: number; end: number; words: Word[] };

export type Timing = {
  voiceSeconds: number; // where the last word ends
  scenes: SceneTiming[];
};

export type ReelProps = {
  script: Script;
  timing: Timing;
  // Files in public/, copied in by the workflow.
  assets: { voice: string; bed: string; whoosh: string; face: string; cutout: string };
};
