import React from "react";
import { Composition } from "remotion";
import { StylePreview } from "./StylePreview";

// Episodes live in src/videos/<slug>/composition.tsx (local, untracked) and export `Episode`.
const ctx = import.meta.webpackContext("./videos", { recursive: true, regExp: /\/composition\.tsx$/ });
const episodes: React.FC[] = ctx.keys().map((k: string) => (ctx(k) as { Episode: React.FC }).Episode).filter(Boolean);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StylePreview" component={StylePreview} durationInFrames={1} fps={30} width={1920} height={1080} />
    {episodes.map((E, i) => <E key={i} />)}
  </>
);
