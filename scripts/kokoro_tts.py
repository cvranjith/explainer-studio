"""Local narration with Kokoro-82M (free, offline, Apache-2.0). Same job/outputs as local_tts.py.

Run with the project venv:  .cache/kvenv/bin/python scripts/kokoro_tts.py < job.json
The whole scene is spoken as one passage so the model sets its own phrasing and pauses.
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts_align import align, char_alignment, whisper_words  # noqa: E402
from kokoro import KPipeline  # noqa: E402

job = json.load(sys.stdin)
out = Path(job["outDir"]); out.mkdir(parents=True, exist_ok=True)
SR = 24000
print("Loading Kokoro voice", job["voice"], flush=True)
pipe = KPipeline(lang_code=job["voice"][0], repo_id="hexgrad/Kokoro-82M")

for n, item in enumerate(job["items"], 1):
    spoken = " ".join(x["t"] for x in item["spoken"])
    parts = [a for _, _, a in pipe(spoken, voice=job["voice"], speed=job["speed"], split_pattern=r"\n+")]
    wav = np.concatenate([np.concatenate([np.asarray(p, dtype=np.float32), np.zeros(int(SR * 0.08), dtype=np.float32)]) for p in parts] + [np.zeros(int(SR * 0.2), dtype=np.float32)])
    raw = out / f"{item['key']}.raw.wav"; sf.write(raw, wav, SR)
    mp3 = out / f"{item['key']}.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=7", "-ar", "44100", "-b:a", "128k", str(mp3)], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)]))
    wt, matched = align(item, whisper_words(mp3, job["whisperModel"]), dur)
    (out / f"{item['key']}.align.json").write_text(json.dumps(char_alignment(item["text"], wt)))
    raw.unlink()
    print(f"[{n}/{len(job['items'])}] {item['key']}  {dur:.1f}s  whisper-matched {matched}/{len(item['spoken'])} tokens", flush=True)
