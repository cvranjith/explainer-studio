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
sys.path.insert(0, str(Path(__file__).resolve().parent))

out = Path(job["outDir"]); out.mkdir(parents=True, exist_ok=True)
from tts_align import align, char_alignment, whisper_words  # noqa: E402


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
    wt, matched = align(item, whisper_words(mp3, job["whisperModel"]), dur)
    (out / f"{item['key']}.align.json").write_text(json.dumps(char_alignment(item["text"], wt)))
    raw.unlink()
    print(f"[{n}/{len(job['items'])}] {item['key']}  {dur:.1f}s  whisper-matched {matched}/{len(item['spoken'])} tokens", flush=True)
