export type CutName = "standard" | "short";
export const FPS = 30;

export type Cue = { id: string; phrase: string; occurrence?: number };
export type SceneData = {
  id: string;
  narration: string;
  /** spoken form -> display form, e.g. "A P I" -> "API" */
  display?: Record<string, string>;
  visual: { component: string; description?: string; cues?: Cue[] };
};
export type ScenesFile = { scenes: SceneData[]; cuts: Record<CutName, string[]>; pronounce?: Record<string, string> };

export type Word = { text: string; start: number; end: number };
export type Alignment = { characters: string[]; starts: number[]; ends: number[] };

export type ManifestScene = {
  id: string;
  startFrame: number;
  durationInFrames: number;
  audio: string; // path under public/
  words: Word[]; // seconds relative to scene audio start
  cues: Record<string, number>; // cue id -> frame relative to scene start
};
export type Manifest = {
  slug: string;
  cut: CutName;
  fps: number;
  bumperFrames: number;
  tailFrames: number;
  totalFrames: number;
  fixture: boolean;
  scenes: ManifestScene[];
};
