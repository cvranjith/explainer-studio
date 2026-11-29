import React, { useId } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { getLength, getPointAtLength as rawPoint } from "@remotion/paths";

const getPointAtLength = (d: string, l: number) => rawPoint(d, l)!;

export const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Eased 0..1 progress over [start, start+dur] frames. */
export const prog = (f: number, start: number, dur = 15) =>
  interpolate(f, [start, start + dur], [0, 1], { ...clamp, easing: ease });
export const linear = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

export type Palette = Record<"bg" | "panel" | "line" | "ink" | "muted" | "cyan" | "green" | "purple" | "red" | "gold", string> & { extra?: string[] };

/** Camera: looks at world point (x,y) at scale s; keyframes interpolate with easing. */
export const Camera: React.FC<{ keys: { f: number; x: number; y: number; s: number }[]; children: React.ReactNode }> = ({ keys, children }) => {
  const f = useCurrentFrame();
  const fr = keys.map((k) => k.f);
  const at = (p: "x" | "y" | "s") => interpolate(f, fr, keys.map((k) => k[p]), { ...clamp, easing: ease });
  const [x, y, s] = [at("x"), at("y"), at("s")];
  return (
    <AbsoluteFill style={{ transform: `translate(960px, 540px) scale(${s}) translate(${-x}px, ${-y}px)`, transformOrigin: "0 0" }}>
      {children}
    </AbsoluteFill>
  );
};

/** Deterministic drifting particles + faint grid, behind the story. */
export const Backdrop: React.FC<{ p: Palette; seed?: string }> = ({ p, seed = "bg" }) => {
  const f = useCurrentFrame();
  const cols = [p.cyan, p.green, p.purple, p.gold, p.red, ...(p.extra ?? [])];
  const dots = Array.from({ length: 90 }, (_, i) => {
    const depth = 0.3 + random(`${seed}d${i}`) * 0.7;
    const x = (random(`${seed}x${i}`) * 2100 - f * 0.14 * depth + 2100) % 2100 - 90;
    const y = random(`${seed}y${i}`) * 1080 + Math.sin((f + i * 17) / 90) * 12 * depth;
    const c = cols[i % cols.length];
    return <circle key={i} cx={x} cy={y} r={1.4 + depth * 3} fill={c} opacity={0.18 + depth * 0.4} style={{ filter: `drop-shadow(0 0 ${3 + depth * 5}px ${c})` }} />;
  });
  const blobs = [[0.2, 0.3, p.purple], [0.8, 0.25, p.cyan], [0.55, 0.85, p.red], [0.1, 0.85, p.green]].map(([bx, by, c], i) => (
    <div key={i} style={{ position: "absolute", left: (bx as number) * 1920 - 450 + Math.sin(f / 140 + i * 2) * 40, top: (by as number) * 1080 - 300 + Math.cos(f / 160 + i) * 30, width: 900, height: 600, borderRadius: "50%",
      background: `radial-gradient(closest-side, ${c}1f, transparent)`, filter: "blur(10px)" }} />
  ));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1200px 700px at 50% 40%, #0f1e38 0%, ${p.bg} 70%)` }}>
      {blobs}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: 20 }, (_, i) => <line key={i} x1={i * 100} y1={0} x2={i * 100} y2={1080} stroke={p.line} strokeOpacity={0.1} />)}
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={0} y1={i * 100} x2={1920} y2={i * 100} stroke={p.line} strokeOpacity={0.1} />)}
        {dots}
      </svg>
    </AbsoluteFill>
  );
};

const glow = (c: string, r = 8) => ({ filter: `drop-shadow(0 0 ${r}px ${c})` });

/** A connector that draws itself; the arrow head follows the drawn tip. */
export const PathLine: React.FC<{ d: string; color: string; progress: number; width?: number; dashed?: boolean; head?: boolean; opacity?: number }> = ({
  d, color, progress, width = 4, dashed, head = true, opacity = 1,
}) => {
  const id = useId().replace(/:/g, "");
  const len = getLength(d);
  const t = Math.max(0, Math.min(1, progress));
  if (t <= 0) return null;
  const tip = getPointAtLength(d, len * t);
  const back = getPointAtLength(d, Math.max(0, len * t - 6));
  const ang = (Math.atan2(tip.y - back.y, tip.x - back.x) * 180) / Math.PI;
  return (
    <g opacity={opacity} style={glow(color, 5)}>
      {dashed ? (
        <>
          <mask id={id}><path d={d} fill="none" stroke="#fff" strokeWidth={width + 4} strokeDasharray={len} strokeDashoffset={len * (1 - t)} /></mask>
          <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray="12 10" strokeLinecap="round" strokeLinejoin="round" mask={`url(#${id})`} />
        </>
      ) : (
        <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - t)} />
      )}
      {head && t > 0.04 && <polygon points="0,0 -16,-8 -16,8" fill={color} transform={`translate(${tip.x} ${tip.y}) rotate(${ang})`} />}
    </g>
  );
};

/** A glowing token riding a path; position is a pure function of t (0..1). */
export const Packet: React.FC<{ d: string; t: number; color: string; size?: number; trail?: number; label?: string }> = ({ d, t, color, size = 11, trail = 5, label }) => {
  if (t <= 0 || t >= 1) return null;
  const len = getLength(d);
  const pts = Array.from({ length: trail + 1 }, (_, k) => getPointAtLength(d, len * Math.max(0, t - k * 0.018)));
  return (
    <g style={glow(color, 10)}>
      {pts.map((pt, k) => k > 0 && <circle key={k} cx={pt.x} cy={pt.y} r={size * (1 - k / (trail + 2))} fill={color} opacity={0.5 * (1 - k / (trail + 1))} />)}
      <circle cx={pts[0].x} cy={pts[0].y} r={size} fill={color} />
      <circle cx={pts[0].x} cy={pts[0].y} r={size * 0.45} fill="#fff" />
      {label && <text x={pts[0].x} y={pts[0].y - size - 10} fill={color} fontSize={24} fontWeight={700} textAnchor="middle">{label}</text>}
    </g>
  );
};

/** Position along a path (for HTML tokens). */
export const pointOn = (d: string, t: number) => getPointAtLength(d, getLength(d) * Math.max(0, Math.min(1, t)));

export const Panel: React.FC<{
  x: number; y: number; w: number; h: number; color: string; p: Palette; title?: string; lines?: string[];
  at?: number; glowAmt?: number; dashed?: boolean; titleSize?: number; lineSize?: number; children?: React.ReactNode; opacity?: number;
}> = ({ x, y, w, h, color, p, title, lines = [], at = 0, glowAmt = 0, dashed, titleSize = 34, lineSize = 26, children, opacity = 1 }) => {
  const f = useCurrentFrame();
  const e = prog(f, at, 14);
  return (
    <div style={{
      position: "absolute", left: x, top: y + (1 - e) * 18, width: w, height: h, boxSizing: "border-box", opacity: e * opacity,
      background: `linear-gradient(155deg, ${color}30 0%, ${p.panel} 52%, #0c1829 100%)`, borderRadius: 18, padding: "20px 26px 20px 34px",
      border: `2px ${dashed ? "dashed" : "solid"} ${color}`, color: p.ink,
      boxShadow: `0 0 ${18 + glowAmt * 44}px ${color}${Math.round(55 + glowAmt * 120).toString(16).padStart(2, "0")}, inset 0 0 30px ${color}14`,
    }}>
      <div style={{ position: "absolute", left: 14, top: 20, bottom: 20, width: 5, borderRadius: 3, background: color, boxShadow: `0 0 12px ${color}` }} />
      {title && <div style={{ fontSize: titleSize, fontWeight: 700, color, lineHeight: 1.15 }}>{title}</div>}
      {lines.map((l, i) => <div key={i} style={{ fontSize: lineSize, color: p.muted, marginTop: i ? 4 : 10, lineHeight: 1.25 }}>{l}</div>)}
      {children}
    </div>
  );
};

export const Chip: React.FC<{ x: number; y: number; text: string; color: string; p: Palette; at?: number; filled?: boolean; size?: number }> = ({ x, y, text, color, p, at = 0, filled, size = 24 }) => {
  const f = useCurrentFrame();
  const e = prog(f, at, 10);
  return (
    <div style={{
      position: "absolute", left: x, top: y, transform: `scale(${0.9 + e * 0.1})`, transformOrigin: "left center", opacity: e, whiteSpace: "nowrap",
      padding: "6px 18px", borderRadius: 999, border: `2px solid ${color}`, background: filled ? color : `${color}22`,
      color: filled ? p.bg : color, fontSize: size, fontWeight: 700,
    }}>{text}</div>
  );
};

export const Person: React.FC<{ x: number; y: number; color: string; label?: string; p: Palette; scale?: number; at?: number }> = ({ x, y, color, label, p, scale = 1, at = 0 }) => {
  const f = useCurrentFrame();
  const e = prog(f, at, 14);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,0) scale(${scale})`, opacity: e, textAlign: "center", color: p.ink }}>
      <svg width={90} height={90} viewBox="0 0 90 90"><circle cx={45} cy={26} r={18} fill={color} /><path d="M10 86 C10 56 80 56 80 86 Z" fill={color} /></svg>
      {label && <div style={{ fontSize: 26, marginTop: 6 }}>{label}</div>}
    </div>
  );
};

export const Typewriter: React.FC<{ text: string; start: number; framesPerChar?: number; style?: React.CSSProperties; caret?: boolean }> = ({ text, start, framesPerChar = 2, style, caret = true }) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((f - start) / framesPerChar)));
  const typing = n < text.length && f >= start;
  return <div style={{ whiteSpace: "pre-wrap", ...style }}>{text.slice(0, n)}{caret && (typing || (f >= start && Math.floor(f / 15) % 2 === 0)) && <span style={{ opacity: 0.8 }}>▌</span>}</div>;
};

/** Phrase-group captions with the current word highlighted. Word timing is proportional until real audio is measured. */
export const Captions: React.FC<{ text: string; duration: number; p: Palette; lead?: number; tail?: number; bottom?: number; words?: { text: string; start: number; end: number }[]; fps?: number }> = ({ text, duration, p, lead = 18, tail = 24, bottom = 62, words: real, fps = 30 }) => {
  const f = useCurrentFrame();
  const words = text.split(/\s+/);
  const total = words.reduce((n, w) => n + w.length + 2, 0);
  let acc = 0;
  const timed = real?.length
    ? real.map((w) => ({ w: w.text, s: lead + w.start * fps, e: lead + w.end * fps }))
    : words.map((w) => { const s = lead + ((duration - lead - tail) * acc) / total; acc += w.length + 2; return { w, s, e: lead + ((duration - lead - tail) * acc) / total }; });
  const groups: typeof timed[] = [];
  let cur: typeof timed = [];
  for (const t of timed) { cur.push(t); if (cur.length >= 8 || /[.?!:]$/.test(t.w) || (cur.length >= 5 && /[,;—]$/.test(t.w))) { groups.push(cur); cur = []; } }
  if (cur.length) groups.push(cur);
  const g = groups.find((gr) => f < gr[gr.length - 1].e + 6) ?? groups[groups.length - 1];
  if (f < lead - 6) return null;
  return (
    <div style={{ position: "absolute", left: 160, right: 160, bottom, textAlign: "center", fontSize: 40, fontWeight: 600, lineHeight: 1.3 }}>
      <span style={{ background: "rgba(5,10,20,0.72)", padding: "8px 24px", borderRadius: 14, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>
        {g.map((t, i) => <span key={i} style={{ color: f >= t.s && f < t.e ? p.cyan : f >= t.e ? p.ink : p.muted }}>{t.w}{" "}</span>)}
      </span>
    </div>
  );
};

/** Generic "AI" sparkle mark (a large and a small four-point star) - deliberately not any vendor's logo. */
export const AiIcon: React.FC<{ size?: number; color: string; spin?: number }> = ({ size = 44, color, spin = 0 }) => (
  <svg viewBox="-50 -50 100 100" width={size} height={size} style={{ filter: `drop-shadow(0 0 6px ${color})` }}>
    <path transform={`rotate(${spin})`} d="M0,-40 C4,-12 12,-4 40,0 C12,4 4,12 0,40 C-4,12 -12,4 -40,0 C-12,-4 -4,-12 0,-40 Z" fill={color} />
    <path transform="translate(30,-30) scale(0.32)" d="M0,-40 C4,-12 12,-4 40,0 C12,4 4,12 0,40 C-4,12 -12,4 -40,0 C-12,-4 -4,-12 0,-40 Z" fill={color} opacity={0.85} />
  </svg>
);
