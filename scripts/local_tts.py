"""Local narration via the voice-clone project's F5-TTS engine (free, offline).

Run with the voice-clone venv:  <VOICE_CLONE_DIR>/.venv/bin/python scripts/local_tts.py < job.json
Job JSON: {voiceCloneDir, ref, speed, gapMs, outDir, whisperModel,
           items:[{key, text, spoken:[{t, parent}], words:[narration words]}]}
Writes <outDir>/<key>.mp3 and <outDir>/<key>.align.json (character alignment of `text`).
"""
import difflib, json, os, re, subprocess, sys, tempfile
from pathlib import Path

job = json.load(sys.stdin)
sys.path.insert(0, job["voiceCloneDir"])
import engine  # noqa: E402  (voice-clone project)
import numpy as np  # noqa: E402

out = Path(job["outDir"]); out.mkdir(parents=True, exist_ok=True)
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def whisper_words(wav_path: Path) -> list[tuple[str, float, float]]:
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["whisper", str(wav_path), "--model", job["whisperModel"], "--language", "en", "--word_timestamps", "True",
                        "--output_format", "json", "--output_dir", td, "--verbose", "False", "--fp16", "False"], check=True, capture_output=True)
        data = json.loads((Path(td) / f"{wav_path.stem}.json").read_text())
    return [(w["word"], w["start"], w["end"]) for seg in data["segments"] for w in seg.get("words", [])]


def align(item, wwords, duration):
    """Spoken tokens -> whisper tokens (difflib); unmatched tokens interpolated; narration words take min/max of their tokens."""
    sp = item["spoken"]
    a = [norm(x["t"]) for x in sp]; b = [norm(w[0]) for w in wwords]
    t0 = [None] * len(sp); t1 = [None] * len(sp)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            t0[blk.a + k], t1[blk.a + k] = wwords[blk.b + k][1], wwords[blk.b + k][2]
    # interpolate gaps between anchors
    i = 0
    while i < len(sp):
        if t0[i] is None:
            j = i
            while j < len(sp) and t0[j] is None: j += 1
            lo = t1[i - 1] if i > 0 else 0.0
            hi = t0[j] if j < len(sp) else duration
            step = (hi - lo) / (j - i)
            for k in range(i, j): t0[k], t1[k] = lo + (k - i) * step, lo + (k - i + 1) * step
            i = j
        else: i += 1
    words = {}
    for k, x in enumerate(sp):
        s, e = words.get(x["parent"], (t0[k], t1[k]))
        words[x["parent"]] = (min(s, t0[k]), max(e, t1[k]))
    return [words[i] for i in range(len(item["words"]))], sum(1 for v in t0 if v is not None)


def char_alignment(text, word_times):
    chars = list(text); starts = [0.0] * len(chars); ends = [0.0] * len(chars)
    wi = -1; pos = 0; prev_end = 0.0
    for m in re.finditer(r"\S+", text):
        wi += 1
        s, e = word_times[wi]; n = m.end() - m.start()
        for c in range(pos, m.start()): starts[c] = prev_end; ends[c] = s       # whitespace between words
        for k, c in enumerate(range(m.start(), m.end())):
            starts[c] = round(s + (e - s) * k / n, 3); ends[c] = round(s + (e - s) * (k + 1) / n, 3)
        pos = m.end(); prev_end = e
    for c in range(pos, len(chars)): starts[c] = prev_end; ends[c] = prev_end
    for i in range(1, len(starts)): starts[i] = max(starts[i], starts[i - 1])
    return {"characters": chars, "starts": starts, "ends": ends}


print("Loading F5-TTS on", engine.get_device(), flush=True)
engine.get_model()
for n, item in enumerate(job["items"], 1):
    spoken = " ".join(x["t"] for x in item["spoken"])
    # one sentence per paragraph => a short, calm pause between sentences
    script = "\n\n".join(s for s in re.split(r"(?<=[.!?])\s+", spoken) if s)
    wav, sr = engine.synthesize_script(job["ref"], script, speed=job["speed"], silence_gap_ms=job["gapMs"])
    wav = np.concatenate([wav, np.zeros(int(sr * 0.15), dtype=np.float32)])
    raw = out / f"{item['key']}.raw.wav"; engine.save_wav(wav, sr, raw)
    mp3 = out / f"{item['key']}.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=7", "-ar", "44100", "-b:a", "128k", str(mp3)], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)]))
    wt, matched = align(item, whisper_words(mp3), dur)
    (out / f"{item['key']}.align.json").write_text(json.dumps(char_alignment(item["text"], wt)))
    raw.unlink()
    print(f"[{n}/{len(job['items'])}] {item['key']}  {dur:.1f}s  whisper-matched {matched}/{len(item['spoken'])} tokens", flush=True)
