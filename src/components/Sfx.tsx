import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

export type SfxCue = { f: number; s: string; v?: number };

/** Short UI sound effects at frame offsets (relative to the enclosing Sequence). Clips live in public/sfx/. */
export const SfxTrack: React.FC<{ cues: SfxCue[]; master?: number }> = ({ cues, master = 1 }) => (
  <>
    {cues.map((c, i) => (
      <Sequence key={i} from={Math.max(0, Math.round(c.f))} durationInFrames={60} layout="none">
        <Audio src={staticFile(`sfx/${c.s}.wav`)} volume={(c.v ?? 0.3) * master} />
      </Sequence>
    ))}
  </>
);
