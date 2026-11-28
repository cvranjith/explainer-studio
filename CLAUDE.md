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

## Episodes (local only)
- Episode code: `src/videos/<slug>/composition.tsx` exporting `Episode`; auto-discovered by `src/Root.tsx` (no Root edits per episode). Episode assets: `public/episodes/<slug>/`. Client handoff packs live in `projects/` (confidential, ignored).
- Reusable motion primitives: `src/components/motion.tsx` (Camera, PathLine, Packet, Panel, Captions...).

## Status
- Done: env, scaffold, theme, approved style preview, scripts/new-video.ts, scripts/voice.ts (dry-run, fixture, cache, manifests), api-gateway DRAFT script + scenes.json (validated).
- Next: user reviews `videos/api-gateway/script.md`; then build components, scripts/render.ts, pilot composition; pilot voice = one scene first (`--only=hook`).
- Pending from user: channel name, ELEVENLABS_API_KEY / VOICE_ID in .env, plan/licence check.
