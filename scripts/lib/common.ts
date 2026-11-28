import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Alignment, CutName, SceneData, ScenesFile, Word } from "../../src/lib/types";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const videoDir = (slug: string) => path.join(ROOT, "videos", slug);
export const audioDir = (slug: string) => path.join(ROOT, "public", "audio", slug);

export const KNOWN_COMPONENTS = [
  "TitleCard", "Bumper", "BulletReveal", "Callout", "DiagramBox", "Connector",
  "ArchitectureDiagram", "CodeBlock", "Terminal", "Comparison", "Captions", "ProgressBar",
];

export const SYNTH = {
  model: "eleven_multilingual_v2",
  speed: 0.92,
  outputFormat: "mp3_44100_128",
  stability: 0.6,
  similarityBoost: 0.75,
  dictionaries: [] as string[],
};

export const LOCAL = {
  engine: process.env.LOCAL_ENGINE ?? "kokoro", model: "Kokoro-82M", voice: process.env.LOCAL_VOICE ?? "af_heart",
  ref: process.env.LOCAL_VOICE_REF ?? "natural_explorer", // F5-TTS voice clone (LOCAL_ENGINE=f5-tts)
  speed: process.env.LOCAL_ENGINE === "f5-tts" ? 0.95 : 0.97, gapMs: 350, loudnorm: "I=-16", whisperModel: "small.en", pron: 1,
};

export function loadScenes(slug: string): ScenesFile {
  const p = path.join(videoDir(slug), "scenes.json");
  if (!fs.existsSync(p)) throw new Error(`Missing ${p}`);
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function findCue(text: string, phrase: string, occurrence = 1): number {
  let idx = -1;
  for (let i = 0; i < occurrence; i++) {
    idx = text.toLowerCase().indexOf(phrase.toLowerCase(), idx + 1);
    if (idx < 0) return -1;
  }
  return idx;
}

export function validate(f: ScenesFile): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const s of f.scenes) {
    if (!/^[a-z0-9-]+$/.test(s.id)) errs.push(`scene id "${s.id}" must be kebab-case`);
    if (ids.has(s.id)) errs.push(`duplicate scene id "${s.id}"`);
    ids.add(s.id);
    if (!s.narration?.trim()) errs.push(`${s.id}: empty narration`);
    if (!KNOWN_COMPONENTS.includes(s.visual?.component)) errs.push(`${s.id}: unknown component "${s.visual?.component}"`);
    const cueIds = new Set<string>();
    for (const c of s.visual?.cues ?? []) {
      if (cueIds.has(c.id)) errs.push(`${s.id}: duplicate cue "${c.id}"`);
      cueIds.add(c.id);
      if (findCue(s.narration, c.phrase, c.occurrence ?? 1) < 0)
        errs.push(`${s.id}: cue "${c.id}" phrase "${c.phrase}" (#${c.occurrence ?? 1}) not found in narration`);
    }
  }
  for (const cut of ["standard", "short"] as CutName[]) {
    for (const id of f.cuts?.[cut] ?? []) if (!ids.has(id)) errs.push(`cut ${cut}: unknown scene "${id}"`);
  }
  return errs;
}

export const spokenText = (s: SceneData) => s.narration;

export function cacheKey(text: string, voiceId: string, settings: object = SYNTH): string {
  const payload = JSON.stringify({ text, voiceId, ...settings });
  return createHash("sha256").update(payload).digest("hex").slice(0, 24);
}

export function ffprobeDuration(file: string): number {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return parseFloat(out.toString().trim());
}

/** Group character-level alignment into words; punctuation attaches to the word; spoken->display mapping applied. */
export function groupWords(a: Alignment, display: Record<string, string> = {}): Word[] {
  const n = a.characters.length;
  if (a.starts.length !== n || a.ends.length !== n) throw new Error("alignment array lengths differ");
  for (let i = 1; i < n; i++) if (a.starts[i] < a.starts[i - 1] - 1e-6) throw new Error("alignment not ordered");
  const words: Word[] = [];
  let cur: { t: string; s: number; e: number } | null = null;
  for (let i = 0; i < n; i++) {
    const ch = a.characters[i];
    if (/\s/.test(ch)) { if (cur) { words.push({ text: cur.t, start: cur.s, end: cur.e }); cur = null; } continue; }
    if (!cur) cur = { t: "", s: a.starts[i], e: a.ends[i] };
    cur.t += ch; cur.e = a.ends[i];
  }
  if (cur) words.push({ text: cur.t, start: cur.s, end: cur.e });
  let out = words;
  for (const [spoken, shown] of Object.entries(display)) {
    const parts = spoken.split(/\s+/);
    const next: Word[] = [];
    for (let i = 0; i < out.length; i++) {
      const match = parts.every((p, j) => out[i + j]?.text.replace(/[^\w]/g, "").toLowerCase() === p.toLowerCase());
      if (match) {
        const tail = out[i + parts.length - 1].text.match(/[^\w]+$/)?.[0] ?? "";
        next.push({ text: shown + tail, start: out[i].start, end: out[i + parts.length - 1].end });
        i += parts.length - 1;
      } else next.push(out[i]);
    }
    out = next;
  }
  return out;
}

/** Map a cue phrase to the start time of the word where it begins (by character offset in narration). */
export function cueSeconds(narration: string, phrase: string, occ: number, a: Alignment): number {
  const idx = findCue(narration, phrase, occ);
  // alignment characters index the exact spoken input, so offsets line up
  return a.starts[Math.min(idx, a.starts.length - 1)];
}
