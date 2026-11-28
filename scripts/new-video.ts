import fs from "node:fs";
import path from "node:path";
import { ROOT, videoDir } from "./lib/common";

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) { console.error("Usage: npm run new -- <kebab-slug>"); process.exit(1); }
const files: Record<string, string> = {
  [path.join(videoDir(slug), "script.md")]: `# ${slug}\n\n## Standard cut\n\n### scene-1\nNarration here.\n\n## Short cut\n\n### short-hook\nHook here.\n\n## Editorial notes\n`,
  [path.join(videoDir(slug), "scenes.json")]: JSON.stringify({ scenes: [{ id: "scene-1", narration: "Narration here.", visual: { component: "TitleCard", cues: [] } }], cuts: { standard: ["scene-1"], short: [] } }, null, 2) + "\n",
  [path.join(ROOT, "src/videos", slug, "index.tsx")]: `// Topic-specific composition for ${slug}. Map scene IDs to visuals here.\nexport {};\n`,
};
for (const [f, c] of Object.entries(files)) {
  if (fs.existsSync(f)) { console.log(`keep   ${path.relative(ROOT, f)}`); continue; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c);
  console.log(`create ${path.relative(ROOT, f)}`);
}
