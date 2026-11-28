"""Generate original UI sound effects (no third-party audio, no licence to track).
Run: <voice-clone>/.venv/bin/python scripts/make_sfx.py   -> public/sfx/*.wav
"""
import numpy as np, soundfile as sf
from pathlib import Path

SR = 44100
out = Path(__file__).resolve().parent.parent / "public" / "sfx"
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)
t_ = lambda d: np.linspace(0, d, int(SR * d), endpoint=False)


def save(name, x, peak=0.7):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    n = int(SR * 0.004); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    sf.write(out / f"{name}.wav", x.astype(np.float32), SR, subtype="PCM_16")


def bandnoise(d, f0, f1, q=0.12):
    """Noise through a resonant band-pass whose centre sweeps f0->f1 (state-variable filter)."""
    n = int(SR * d); x = rng.standard_normal(n); fc = np.geomspace(f0, f1, n)
    y = np.zeros(n); low = band = 0.0
    for i in range(n):
        f = 2 * np.sin(np.pi * fc[i] / SR)
        low += f * band; high = x[i] - low - q * band; band += f * high; y[i] = band
    return y


def whoosh(name, d, f0, f1, peak_at=0.45, peak=0.8):
    t = t_(d); env = np.sin(np.pi * np.clip(t / d, 0, 1) ** (np.log(0.5) / np.log(peak_at))) ** 1.6
    save(name, bandnoise(d, f0, f1) * env, peak)


whoosh("whoosh", 0.8, 200, 1600, 0.5, 0.32)
whoosh("whoosh_soft", 1.0, 160, 1000, 0.5, 0.25)
whoosh("whoosh_down", 0.8, 1500, 200, 0.4, 0.28)

# pop: quick pitch-dropping sine + tiny click
t = t_(0.14); f = 520 * np.exp(-t * 18) + 150
save("pop", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28) + 0.2 * rng.standard_normal(len(t)) * np.exp(-t * 400), 0.75)
t = t_(0.10); f = 760 * np.exp(-t * 22) + 220
save("pop_soft", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 36), 0.5)

# cling / ting: inharmonic bell partials
def bell(name, base, d=1.1, decay=4.2, partials=(1, 2.76, 5.4, 8.93), amps=(1, .55, .3, .15)):
    t = t_(d); x = sum(a * np.sin(2 * np.pi * base * p * t) * np.exp(-t * decay * (1 + 0.5 * i)) for i, (p, a) in enumerate(zip(partials, amps)))
    save(name, x, 0.7)
bell("cling", 1568, 1.1, 4.0); bell("ting", 2093, 0.7, 7.0); bell("bell_low", 784, 1.4, 3.2)

# success chime: two rising notes
def note(freq, d, decay):
    t = t_(d); return (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2 * t)) * np.exp(-t * decay)
a, b = note(1318.5, 0.5, 7), note(1760.0, 0.8, 5)
x = np.zeros(int(SR * 1.2)); x[: len(a)] += a; x[int(SR * 0.11): int(SR * 0.11) + len(b)] += b
save("chime", x, 0.7)

# dip: soft downward sweep (negative / "something settles")
t = t_(0.55); f = 640 * np.exp(-t * 3.4) + 90
save("dip", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.55) ** 1.5, 0.6)

# sparkle: short cluster of high pings
x = np.zeros(int(SR * 0.9))
for i, fr in enumerate([2637, 3136, 3951, 4699, 3520]):
    s = int(SR * 0.07 * i); t = t_(0.35); x[s: s + len(t)] += np.sin(2 * np.pi * fr * t) * np.exp(-t * 11) * (0.8 ** i)
save("sparkle", x, 0.55)

# tick: tiny UI click
t = t_(0.04); save("tick", np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 130) + 0.3 * rng.standard_normal(len(t)) * np.exp(-t * 300), 0.5)
# swell: gentle riser into a hit
d = 1.6; t = t_(d); sw = bandnoise(d, 200, 2500) * (t / d) ** 2.2; hit = np.sin(2 * np.pi * 70 * t) * np.exp(-np.clip(t - 1.45, 0, None) * 18) * (t > 1.45)
save("swell", sw / (np.max(np.abs(sw)) + 1e-9) * 0.8 + hit * 0.6, 0.75)

# bubble: water-bubble blip (pitch rises as it forms), three sizes for variety
for i, f0 in enumerate([420, 560, 760], 1):
    t = t_(0.16); f = f0 * (1 + 2.2 * t) ; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 24) * np.minimum(t / 0.006, 1)
    save(f"bubble{i}", x + 0.15 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-t * 40), 0.6)

# key1..3: mechanical keyboard clicks (short noise burst + low thump), slightly different each
for i, (fc, th) in enumerate([(3200, 180), (2600, 150), (3800, 210)], 1):
    t = t_(0.05); n = rng.standard_normal(len(t)) * np.exp(-t * 170)
    x = np.sin(2 * np.pi * fc * t) * np.exp(-t * 220) * 0.5 + n * 0.5 + np.sin(2 * np.pi * th * t) * np.exp(-t * 90) * 0.7
    save(f"key{i}", x, 0.5)
print(sorted(p.name for p in out.glob("*.wav")))
