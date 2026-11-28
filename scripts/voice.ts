import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { execFileSync, spawnSync } from "node:child_process";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { FPS, type Alignment, type CutName, type Manifest, type ManifestScene, type SceneData } from "../src/lib/types";
import { LOCAL, SYNTH, audioDir, cacheKey, cueSeconds, ROOT, ffprobeDuration, groupWords, loadScenes, spokenText, validate } from "./lib/common";

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
const flag = (f: string) => args.includes(`--${f}`);
const local = flag("local");
const only = args.find((a) => a.startsWith("--only="))?.slice(7)?.split(",");
if (!slug) { console.error("Usage: npm run voice -- <slug> [--dry-run] [--fixture] [--only=scene-id,...]"); process.exit(1); }

const VOICE_CLONE_DIR = process.env.VOICE_CLONE_DIR ?? path.resolve(ROOT, "../voice-clone");
const BUMPER_FRAMES = 75;
const TAIL_FRAMES = 12;
const dir = local ? path.join(audioDir(slug), "local") : audioDir(slug);
const fixtureDir = path.join(dir, "fixture");
const scenesFile = loadScenes(slug);
const errs = validate(scenesFile);
if (errs.length) { console.error("Validation failed:\n- " + errs.join("\n- ")); process.exit(1); }
const byId = new Map(scenesFile.scenes.map((s) => [s.id, s]));
const voiceId = process.env.ELEVENLABS_VOICE_ID ?? "";
const pronounce = scenesFile.pronounce ?? {};
const spokenTokens = (s: SceneData) => s.narration.split(/\s+/).flatMap((w, parent) => {
  const m = w.match(/^([^\w]*)(.*?)([^\w]*)$/)!;
  const rep = pronounce[m[2]];
  const toks = rep ? rep.split(/\s+/) : [m[2]];
  toks[0] = m[1] + toks[0]; toks[toks.length - 1] += m[3];
  return toks.map((t) => ({ t, parent }));
});
const spokenLocal = (s: SceneData) => spokenTokens(s).map((x) => x.t).join(" ");
const keyFor = (s: SceneData) => (local ? cacheKey(spokenLocal(s), `local:${LOCAL.engine}:${LOCAL.engine === "kokoro" ? LOCAL.voice : LOCAL.ref}`, LOCAL) : cacheKey(spokenText(s), voiceId || "UNSET"));
const paths = (key: string) => ({ mp3: path.join(dir, `${key}.mp3`), json: path.join(dir, `${key}.json`) });
const cached = (s: SceneData) => { const p = paths(keyFor(s)); return fs.existsSync(p.mp3) && fs.existsSync(p.json); };

const cuts = Object.keys(scenesFile.cuts) as CutName[];
const unique = new Map<string, SceneData>();
for (const cut of cuts) for (const id of scenesFile.cuts[cut]) {
  if (only && !only.includes(id)) continue;
  unique.set(id, byId.get(id)!);
}

function plan() {
  console.log(local ? `Voice plan for "${slug}" (LOCAL ${LOCAL.engine}, ${LOCAL.engine === "kokoro" ? LOCAL.voice : LOCAL.ref}, speed ${LOCAL.speed}) - free, offline` : `Voice plan for "${slug}" (model ${SYNTH.model}, speed ${SYNTH.speed}, ${SYNTH.outputFormat})`);
  for (const cut of cuts) {
    const ids = scenesFile.cuts[cut];
    const hit = ids.filter((i) => cached(byId.get(i)!)).length;
    console.log(`  ${cut}: ${ids.length} scenes, ${hit} cached, ${ids.length - hit} to generate`);
  }
  const miss = [...unique.values()].filter((s) => !cached(s));
  const chars = miss.reduce((n, s) => n + spokenText(s).length, 0);
  for (const s of miss) console.log(`    miss: ${s.id} (${spokenText(s).length} chars)`);
  console.log(`  Unique cache misses: ${miss.length}; ${local ? "characters to synthesize locally" : "billable characters"}: ${chars}`);
  if (local) return miss;
  console.log(`  Estimated credits: UNKNOWN. Conversion depends on model and plan; confirm at https://elevenlabs.io/pricing.`);
  console.log(`  Also confirm your plan permits YouTube use (incl. monetisation) before production.`);
  return miss;
}

function writeAtomic(file: string, data: string | Buffer) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

async function synthesize(s: SceneData) {
  const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
  const res = await client.textToSpeech.convertWithTimestamps(
    voiceId,
    {
      text: spokenText(s),
      modelId: SYNTH.model,
      outputFormat: SYNTH.outputFormat as never,
      voiceSettings: { speed: SYNTH.speed, stability: SYNTH.stability, similarityBoost: SYNTH.similarityBoost },
    },
    { maxRetries: 0, timeoutInSeconds: 120 },
  );
  const al = res.alignment;
  const key = keyFor(s);
  const raw = path.join(dir, `${key}.response.private.json`);
  fs.writeFileSync(raw, JSON.stringify({ alignment: al, normalizedAlignment: res.normalizedAlignment }));
  if (!res.audioBase64 || !al || al.characters.length !== spokenText(s).length) {
    throw new Error(`Unusable response for scene "${s.id}" (raw kept at ${raw}). Not retrying: a retry is billable.`);
  }
  const alignment: Alignment = { characters: al.characters, starts: al.characterStartTimesSeconds, ends: al.characterEndTimesSeconds };
  groupWords(alignment); // validates ordering and lengths
  const p = paths(key);
  writeAtomic(p.mp3, Buffer.from(res.audioBase64, "base64"));
  writeAtomic(p.json, JSON.stringify({ text: spokenText(s), settings: SYNTH, alignment }, null, 1));
  fs.rmSync(raw, { force: true });
}

function synthLocal(miss: SceneData[]) {
  const job = {
    voiceCloneDir: VOICE_CLONE_DIR, ref: LOCAL.ref, voice: LOCAL.voice, speed: LOCAL.speed, gapMs: LOCAL.gapMs, outDir: dir, whisperModel: LOCAL.whisperModel,
    items: miss.map((s) => ({ key: keyFor(s), text: s.narration, spoken: spokenTokens(s), words: s.narration.split(/\s+/) })),
  };
  const kokoro = LOCAL.engine === "kokoro";
  const r = spawnSync(kokoro ? path.join(ROOT, ".cache/kvenv/bin/python") : path.join(VOICE_CLONE_DIR, ".venv/bin/python"), [path.join(ROOT, kokoro ? "scripts/kokoro_tts.py" : "scripts/local_tts.py")], { input: JSON.stringify(job), stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, PYTHONPYCACHEPREFIX: path.join(ROOT, ".cache/pycache"), PYTORCH_ENABLE_MPS_FALLBACK: "1" } });
  if (r.status !== 0) throw new Error("local synthesis failed (see output above)");
  for (const s of miss) {
    const k = keyFor(s), p = paths(k);
    const al = JSON.parse(fs.readFileSync(path.join(dir, `${k}.align.json`), "utf8"));
    groupWords(al.characters.length ? { characters: al.characters, starts: al.starts, ends: al.ends } : al);
    writeAtomic(p.json, JSON.stringify({ text: s.narration, settings: LOCAL, alignment: al }, null, 1));
    fs.rmSync(path.join(dir, `${k}.align.json`), { force: true });
  }
}

function makeFixture(s: SceneData) {
  fs.mkdirSync(fixtureDir, { recursive: true });
  const text = spokenText(s);
  const chars = [...text];
  const per = 0.07; // ~ temporary pace
  const starts = chars.map((_, i) => +(0.1 + i * per).toFixed(3));
  const ends = starts.map((t) => +(t + per).toFixed(3));
  const dur = ends[ends.length - 1] + 0.3;
  const mp3 = path.join(fixtureDir, `${s.id}.mp3`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", dur.toFixed(2), "-b:a", "64k", mp3]);
  fs.writeFileSync(path.join(fixtureDir, `${s.id}.json`), JSON.stringify({ fixture: true, alignment: { characters: chars, starts, ends } }));
}

function buildManifests(fixture: boolean) {
  for (const cut of cuts) {
    let frame = cut === "standard" || cut === "short" ? BUMPER_FRAMES : 0; // intro bumper once
    const scenes: ManifestScene[] = [];
    for (const id of scenesFile.cuts[cut]) {
      const s = byId.get(id)!;
      let mp3: string, meta: { alignment: Alignment };
      if (fixture) {
        mp3 = path.join(fixtureDir, `${id}.mp3`);
        meta = JSON.parse(fs.readFileSync(path.join(fixtureDir, `${id}.json`), "utf8"));
      } else {
        const p = paths(keyFor(s));
        if (!fs.existsSync(p.mp3)) { console.warn(`  skip manifest for ${cut}: scene ${id} has no audio yet`); return; }
        mp3 = p.mp3; meta = JSON.parse(fs.readFileSync(p.json, "utf8"));
      }
      const dur = Math.ceil(ffprobeDuration(mp3) * FPS) + TAIL_FRAMES;
      const cues: Record<string, number> = {};
      for (const c of s.visual.cues ?? [])
        cues[c.id] = Math.min(dur - 1, Math.max(0, Math.round(cueSeconds(s.narration, c.phrase, c.occurrence ?? 1, meta.alignment) * FPS)));
      scenes.push({
        id, startFrame: frame, durationInFrames: dur,
        audio: path.relative(path.join(ROOT, "public"), mp3),
        words: groupWords(meta.alignment, s.display), cues,
      });
      frame += dur;
    }
    const m: Manifest = { slug: slug!, cut, fps: FPS, bumperFrames: BUMPER_FRAMES, tailFrames: TAIL_FRAMES, totalFrames: frame, fixture, scenes };
    writeAtomic(path.join(dir, `${cut}.manifest.json`), JSON.stringify(m, null, 1));
    console.log(`  wrote ${cut}.manifest.json (${frame} frames, ${(frame / FPS).toFixed(1)}s${fixture ? ", FIXTURE" : ""})`);
  }
}

async function main() {
  fs.mkdirSync(dir, { recursive: true });
  if (flag("fixture")) {
    console.log("Fixture mode: silent placeholder audio, synthetic timings. No provider calls.");
    for (const s of unique.values()) makeFixture(s);
    buildManifests(true);
    return;
  }
  const miss = plan();
  if (flag("dry-run")) return;
  if (local) {
    if (miss.length) synthLocal(miss); else console.log("All cached; nothing to synthesize.");
    buildManifests(false);
    return;
  }
  if (miss.length) {
    if (!process.env.ELEVENLABS_API_KEY || !voiceId) { console.error("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env first."); process.exit(1); }
    if (!process.stdin.isTTY) { console.error(`No interactive terminal; nothing sent. Run locally:\n  npm run voice -- ${slug}${only ? ` --only=${only.join(",")}` : ""}`); process.exit(2); }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ans = await rl.question(`Send ${miss.length} billable request(s) shown above? Type "yes" to approve: `);
    rl.close();
    if (ans.trim().toLowerCase() !== "yes") { console.log("Cancelled. Nothing sent."); return; }
    const lock = path.join(dir, ".lock");
    try { fs.writeFileSync(lock, String(process.pid), { flag: "wx" }); } catch { console.error(`Another run holds ${lock}`); process.exit(1); }
    try {
      for (const s of miss) {
        try { await synthesize(s); console.log(`  generated ${s.id}`); }
        catch (e) { console.error(`  FAILED ${s.id}: ${(e as Error).message}\n  Stopping; ask before any billable retry.`); process.exitCode = 1; break; }
      }
    } finally { fs.rmSync(lock, { force: true }); }
  } else console.log("All cached; no provider calls, no credentials needed.");
  buildManifests(false);
}
main();
