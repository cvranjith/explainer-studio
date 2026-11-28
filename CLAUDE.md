# Explainer Studio

Build brief: `README.md` (authoritative; never overwrite). Remotion 4 + TypeScript, Node 22 (`.nvmrc`).

## Commands
- `npm run dev` Studio. Style still: `npx remotion still src/index.ts StylePreview out/style-preview.png`

## Approval boundaries
- No ElevenLabs calls, charges, publishing, pushes or cloud provisioning without explicit approval. Never read/print `.env`.

- `npm run new -- <slug>` scaffold; `npm run voice -- <slug> --dry-run` plan (no key); `--fixture` placeholder audio/manifests (no provider calls); `npm run voice -- <slug>` asks "yes" before billable calls (TTY only).

## Git policy
- Studio changes (brand/, src/components, src/layouts, scripts/, src/lib, CLAUDE.md, config): commit and push to origin/main without asking.
- Episode content (videos/<slug>/, src/videos/<slug>/, public/audio, out/) stays local; gitignored. Never push it.

## Free local narration + SFX
- Default local engine is Kokoro-82M (voice `af_heart`, `LOCAL_VOICE=`; venv `.cache/kvenv`, `pip install kokoro soundfile`; whole scene spoken as one passage for natural pacing). `LOCAL_ENGINE=f5-tts` switches to the voice clone below.
- `npm run voice -- <slug> --local [--only=id]` (F5 path) uses the sibling `../voice-clone` F5-TTS engine (user's own voice refs, `LOCAL_VOICE_REF`, default natural_explorer) + local Whisper for word timings. Free, offline, no consent needed. Spoken forms per episode: `pronounce` map in scenes.json. Output: `public/audio/<slug>/local/` (ignored). Python pyc cache is redirected to `.cache/pycache` (first import is very slow in the sandbox; run once in a normal terminal if stuck).
- SFX are original and generated: `<voice-clone>/.venv/bin/python scripts/make_sfx.py` -> `public/sfx/*.wav` (whoosh, pop, cling, dip, chime...). Cue tables per episode live in `src/videos/<slug>/sfx.ts`; `src/components/Sfx.tsx` plays them.

## Episodes (local only)
- Episode code: `src/videos/<slug>/composition.tsx` exporting `Episode`; auto-discovered by `src/Root.tsx` (no Root edits per episode). Episode assets: `public/episodes/<slug>/`. Client handoff packs live in `projects/` (confidential, ignored).
- Reusable motion primitives: `src/components/motion.tsx` (Camera, PathLine, Packet, Panel, Captions...).

## Status
- Done: env, scaffold, theme, approved style preview, scripts/new-video.ts, scripts/voice.ts (dry-run, fixture, cache, manifests), api-gateway DRAFT script + scenes.json (validated).
- Next: user reviews `videos/api-gateway/script.md`; then build components, scripts/render.ts, pilot composition; pilot voice = one scene first (`--only=hook`).
- Pending from user: channel name, ELEVENLABS_API_KEY / VOICE_ID in .env, plan/licence check.
