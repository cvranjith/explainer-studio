# Explainer Video Studio

## Start here on the Mac mini

Save this file in a working directory, open Claude Code there, and give it this instruction:

> Read README.md and implement the studio on this Mac mini. Start with the local environment and style preview. Show me the preview file at the first checkpoint. Continue after my approval. Ask before any charge or irreversible action.

**To Claude Code:** This is a build brief for my personal YouTube channel. Deliver a working local project called `explainer-studio` and keep this brief available in it. If I already placed it inside a directory of that name, use that directory. On subsequent sessions, inspect the existing project and resume. Preserve my edits. Do not publish videos, push Git commits, or provision cloud services as part of setup.

## 1. What we are making

Short, instructor-led technical and professional explainers. Use KodeKloud as a reference for teaching rhythm: introduce a practical problem, build a diagram in steps, and demonstrate one consequence. Create original artwork, scripts and channel branding. Keep components in stable positions so viewers can follow a request, a decision or a change of state.

| Cut | Canvas | Editorial target |
|---|---|---|
| Standard | 1920 × 1080 at 30 fps | Usually 3–8 minutes. The API Gateway pilot is 60–90 seconds. |
| Short | 1080 × 1920 at 30 fps | One idea in 30–55 seconds. Finished runtime including bumpers must be under 60 seconds. |

Use Remotion with its official agent skills for visuals and local rendering. Use ElevenLabs for final narration. **Freeze the script, generate the voice, then time the scenes to the actual recording.** Studio preview, stills and rendering must never trigger paid synthesis.

## 2. Bootstrap and stop for the style review

1. Inspect the directory and Git status. Check macOS version, Apple Silicon architecture, available disk space, Homebrew, Git, Node, npm, ffmpeg and ffprobe. Use an actively supported Node LTS compatible with current Remotion; record the selected version in the repo. Reuse compatible installations. Install missing listed prerequisites using official instructions. Let me handle any administrator prompt. Ask before additional global installs or irreversible changes.
2. Verify commands against the official docs linked below and the installed CLI help. Scaffold a blank TypeScript Remotion project. The documented starting point is `npx create-video@latest --yes --blank explainer-studio` from the parent directory. If the target exists, scaffold in a temporary sibling and merge only needed files. Never overwrite this brief. Use matching Remotion package versions, install the official project skills with `npx remotion skills add`, and commit the lockfile. The Claude Code plugin and ElevenLabs MCP are optional. The baseline needs neither.
3. Initialise Git only if needed. Install the official ElevenLabs JS SDK, dotenv and a compatible project-local TypeScript script runner. Keep ElevenLabs code in Node-side scripts. Create `.env.example` with empty `ELEVENLABS_API_KEY=` and `ELEVENLABS_VOICE_ID=` entries. I will enter the values in a local `.env`. Never print them, read them into chat, embed them in a composition, or log request headers. Ignore `.env`, local env variants, dependencies, generated audio/cache and rendered outputs. Keep `.env.example` tracked. Default to local-only generated audio.
4. Create the theme and a single style-preview composition. Render a one-page PNG under `out/style-preview.png` using the installed Remotion still command. Show a real diagram, a terminal excerpt, a caption and colour swatches together at representative sizes. Give me the file path and the Studio command. **Pause here for visual approval before building the component library or calling ElevenLabs.**
5. Maintain a short `CLAUDE.md` recording approved conventions, commands, approval boundaries and the next unfinished step. Make small local commits with clear messages after coherent milestones. If Git identity is missing, leave changes intact and ask before changing Git configuration.

## 3. Visual direction and building blocks

Start with a deep navy background (#101827), off-white text (#F3F6FA), cyan for the active route (#58D3EC) and lavender for a secondary path (#B4A4FF). Use distinct labelled success, warning and error states. Propose Inter and IBM Plex Mono through `@remotion/google-fonts`. Load only needed weights and ensure fonts are ready before measuring text or capturing a frame. Specify typography, spacing, corners, shadows and connector widths in `brand/style-kit.md`; implement the values in `brand/theme.ts`.

Keep UI entrances to 8–15 frames with restrained springs and 3–5 frame staggers. Reserve animation for the element being discussed. Use a reusable text bumper of 2–3 seconds; bring the hook in immediately, with channel identity over the action where appropriate. Keep the channel name configurable. Use a temporary neutral label pending my choice. Leave music off by default.

Define named, adjustable Shorts safe insets for top, bottom, left and the right-side action rail. Add a preview-only overlay. Reflow diagrams vertically, stack comparison cards, and shorten displayed code for portrait. Check the most crowded frame on a phone-sized preview. Treat the insets as design margins that can be revised when the YouTube UI changes.

| Component | Behaviour |
|---|---|
| TitleCard, Bumper | Title, optional subtitle, text intro/outro and format-aware sizing |
| BulletReveal, Callout | Reveal one point or focus area on a named narration cue |
| DiagramBox, Connector, ArchitectureDiagram | Typed node/edge data, original or licensed icons, animated arrows and optional packet dots; preserve node identity across reveals |
| CodeBlock, Terminal | Syntax highlighting (e.g. Shiki), line focus, selective typing and legible output. Precompute highlighting outside the frame loop. |
| Comparison | Two or three columns on landscape, stacked or sequential on portrait |
| Captions | Phrase-sized groups with the current word highlighted, stable wrapping and readable contrast in both formats |
| ProgressBar | Standard cut only; derives progress from the active cut timeline |

## 4. Repository conventions

| Location | Owns |
|---|---|
| `brand/` | Style kit, theme tokens and configurable channel identity |
| `src/components/`, `src/layouts/` | Generic blocks and landscape/portrait layouts |
| `src/videos/<slug>/`, `src/Root.tsx` | Topic-specific composition code and scene mapping; root registers both cuts and the thumbnail |
| `videos/<slug>/script.md` | Authoritative spoken script, stable scene IDs, cut order and editorial notes |
| `videos/<slug>/scenes.json` | Validated scene data derived from the approved script, named cues and ordered cut lists |
| `public/audio/<slug>/` | Generated MP3s, timing sidecars and per-cut manifests |
| `public/icons/`, `public/music/` | Original or licensed assets. Track source, licence and attribution with each imported asset. |
| `scripts/` | new-video.ts, voice.ts and render.ts |
| `out/` | Review stills, final MP4s, thumbnail and YouTube copy |

Use stable IDs independent of array order. The same scene ID may occur in both cuts when narration is identical; give rewritten Shorts lines their own IDs. Keep topic text in the editorial files and topic-specific visuals in the corresponding source folder. New episodes should need no changes to shared rendering or voice code.

For example, this is a fragment of the pilot scene data:

```json
{
  "scenes": [{
    "id": "route",
    "narration": "The gateway routes the request to the payments service.",
    "visual": {
      "component": "ArchitectureDiagram",
      "description": "Reveal the route from the gateway to payments.",
      "cues": [{"id": "show-payments", "phrase": "payments service", "occurrence": 1}]
    }
  }],
  "cuts": {"standard": ["route"], "short": ["route"]}
}
```

Validate IDs, component names, cut references and cue matches before any paid request. Keep script-to-scene conversion reviewable: show changed narration and cut membership after edits. Never silently replace my edited script.

## 5. Narration, cost consent and timing

- Implement `npm run voice -- <slug> --dry-run` with no synthesis and no key requirement. Show cached, changed and missing scenes per cut. Count billable input characters across unique cache misses. Estimate credits using the selected model and current plan if known. Label uncertainty; if a reliable conversion is unavailable, show the character count and ask me to accept an explicitly unknown credit amount. Before production use, remind me to confirm my ElevenLabs plan permits the intended YouTube use, including monetisation if applicable.
- `npm run voice -- <slug>` must show that same plan and ask before sending any billable request. With no interactive terminal, exit before spending and give me the exact command to run locally. A prior approval covers only the displayed batch. Cache hits must succeed without credentials or a confirmation. Never synthesise merely to list voices or test the API key.
- Generate a calm, neutral voice at a slightly slower pace using settings supported by the selected model. Read the voice ID from the environment. Start with one approved pilot scene so I can check voice quality and acronym pronunciation. Count it as a cache hit when generating the rest.
- Use ElevenLabs’ timestamped TTS endpoint through the installed SDK. Verify the SDK method and response fields against its version. Decode the returned audio; the alignment is **character-level**. Group aligned characters into words, attach punctuation, and preserve start/end seconds. Explicitly map spoken forms such as “A P I” to display forms such as “API” when needed. Validate ordering, array lengths and cue resolution. Keep raw alignment alongside derived timings so caption groupings can be corrected locally.
- Compute a stable cache key from the exact spoken input and all synthesis-affecting settings, including voice, model, speed, pronunciation dictionaries and output format where used. Theme, cut order and caption styling do not affect that key. Write audio, alignment and metadata to temporary files, validate, then publish each cache entry atomically. Guard concurrent runs. Retain successful entries after partial failure. If a paid request times out or returns unusable alignment, retain any received response privately, report the scene, and ask before any billable retry. Disable automatic retries for ambiguous paid requests.
- Measure actual audio duration with ffprobe. For each cut use integer frames: scene frames = ceil(audio seconds × 30) + explicit tail padding. Add bumper frames only once. Store each scene start, duration and word timings in a manifest shared by sequences, captions, cues, chapter generation and `calculateMetadata`. Clamp cue frames to the scene. Serve generated media as static assets. Never fetch ElevenLabs from React or during render.
- If the key or approval is pending, use a local fixture with clearly marked temporary audio and timing for development. Keep it outside the paid cache. A fixture can prove the pipeline mechanics; final pilot acceptance requires real approved narration.

## 6. Editorial and rendering workflow

1. I supply a topic. Draft a hook in the first 5–10 seconds, one idea per scene, usually 10–20 seconds per scene. Write a separate 30–55 second Shorts cut with its own hook and payoff. I review and edit the script.
2. Convert the approved script to structured scenes. Dry-run narration, obtain spending consent, and generate missing audio. Build each visual around a named word or phrase. Preview in Studio. On feedback, change the affected scene and preview that range; export a full cut once ready.
3. Render locally to H.264 MP4 with AAC audio, 30 fps and high-quality settings. Export the intentional 1280 × 720 thumbnail composition. Keep the headline legible at small size. Generate `out/<slug>-description.md` with suggested title, description, tags and chapter times computed from the finished standard cut. For short pilots where YouTube chapter requirements are unmet, label them as editorial timestamps.
4. Use owned or appropriately licensed icons, fonts and music. Start with original simple SVGs or Lucide. Check individual brand terms before using a branded icon. Add required credits to the description. Keep third-party logos, footage and characters out of the pilot.

| Command | Expected outcome |
|---|---|
| `npm run dev` | Open Remotion Studio for local preview |
| `npm run new -- <slug>` | Scaffold an episode; preserve existing files if the slug exists |
| `npm run voice -- <slug> --dry-run` | Show planned cache use and estimated spend |
| `npm run voice -- <slug>` | Generate approved missing narration and update timelines |
| `npm run render -- <slug>` | Export standard MP4, Shorts MP4 when defined, thumbnail and description. Report missing/stale audio before rendering. |

## 7. Acceptance test: What is an API Gateway?

Use the slug `api-gateway`. Open on a client sending `GET /accounts`. Trace it through the gateway to an accounts service. Show one short terminal exchange, then replay with a different route so the purpose of routing is visible. Use synthetic data. Give the Short a single route and a concise takeaway. Both cuts should demonstrate TitleCard, ArchitectureDiagram with animated connectors, CodeBlock or Terminal, Captions and Bumper.

- Deliver `out/api-gateway-16x9.mp4`, `out/api-gateway-9x16.mp4`, `out/api-gateway-thumb.png` and `out/api-gateway-description.md`.
- Check actual dimensions, codec, audio presence, frame rate and duration with ffprobe. Open both files and check the first, middle and last scenes; listen for clipped narration and check that cue highlights coincide with the spoken words. Inspect crowded frames with safe-zone guides enabled and confirm guides disappear from exports.
- Re-run voice generation with the unchanged approved script. Show zero provider calls and zero new credits. Change one line in a temporary copy and dry-run: only that unique narration should miss the cache. A visual-only edit should produce zero misses.
- Report the verified outputs, their paths, commands for episode two, and anything pending my review. For a failed operation, give the relevant redacted error and proposed fix. Pause for a decision when recovery could spend credits or lose work.

## Official references to check at setup

- [Remotion coding-agent workflow](https://www.remotion.dev/docs/agents) · [Official skills](https://www.remotion.dev/docs/agents/skills) · [License](https://www.remotion.dev/docs/license)
- [Composition metadata](https://www.remotion.dev/docs/calculate-metadata) · [Local renders](https://www.remotion.dev/docs/render)
- [ElevenLabs timestamped TTS response](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) · [Official JS SDK](https://github.com/elevenlabs/elevenlabs-js) · [Plans](https://elevenlabs.io/pricing)
