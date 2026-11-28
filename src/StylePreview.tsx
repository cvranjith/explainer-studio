import { AbsoluteFill } from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { theme } from "../brand/theme";

const inter = loadInter("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] });
const c = theme.colors;

const Node: React.FC<{ x: number; y: number; label: string; sub: string; active?: boolean }> = ({
  x, y, label, sub, active,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: 260, height: 120,
      background: c.surface, borderRadius: theme.radius.md, boxShadow: theme.shadow,
      border: `3px solid ${active ? c.active : c.border}`,
      display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center",
    }}
  >
    <div style={{ fontSize: 30, fontWeight: 700 }}>{label}</div>
    <div style={{ fontSize: 20, color: c.textMuted, fontFamily: mono.fontFamily }}>{sub}</div>
  </div>
);

const Badge: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 16px",
    borderRadius: 999, border: `2px solid ${color}`, color, fontSize: 22, fontWeight: 600,
  }}>
    <span style={{ width: 12, height: 12, borderRadius: 6, background: color }} />
    {label}
  </span>
);

const Swatch: React.FC<{ name: string; hex: string }> = ({ name, hex }) => (
  <div style={{ width: 150 }}>
    <div style={{ height: 64, borderRadius: theme.radius.sm, background: hex, border: `1px solid ${c.border}` }} />
    <div style={{ fontSize: 18, marginTop: 8, fontWeight: 600 }}>{name}</div>
    <div style={{ fontSize: 16, color: c.textMuted, fontFamily: mono.fontFamily }}>{hex}</div>
  </div>
);

export const StylePreview: React.FC = () => (
  <AbsoluteFill style={{ background: c.bg, color: c.text, fontFamily: inter.fontFamily }}>
    <div style={{ position: "absolute", left: 64, top: 40, fontSize: 56, fontWeight: 700 }}>
      What is an API Gateway?
    </div>
    <div style={{ position: "absolute", left: 64, top: 116, fontSize: 26, color: c.textMuted }}>
      Style preview · {theme.channelName}
    </div>

    {/* Diagram */}
    <Node x={64} y={230} label="Client" sub="GET /accounts" />
    <Node x={530} y={230} label="API Gateway" sub="route + auth" active />
    <Node x={1000} y={160} label="Accounts" sub="/accounts" active />
    <Node x={1000} y={320} label="Payments" sub="/payments" />
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <marker id="a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill={c.active} />
        </marker>
        <marker id="b" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill={c.secondary} />
        </marker>
      </defs>
      <line x1={324} y1={290} x2={526} y2={290} stroke={c.active} strokeWidth={4} strokeLinecap="round" markerEnd="url(#a)" />
      <line x1={790} y1={270} x2={996} y2={220} stroke={c.active} strokeWidth={4} strokeLinecap="round" markerEnd="url(#a)" />
      <line x1={790} y1={310} x2={996} y2={380} stroke={c.secondary} strokeWidth={4} strokeLinecap="round" strokeDasharray="10 10" markerEnd="url(#b)" />
      <circle cx={430} cy={290} r={theme.connector.dot} fill={c.active} />
      <circle cx={900} cy={245} r={theme.connector.dot} fill={c.active} />
    </svg>

    {/* Status badges */}
    <div style={{ position: "absolute", left: 1400, top: 190, display: "flex", flexDirection: "column", gap: 16 }}>
      <Badge color={c.success} label="200 OK" />
      <Badge color={c.warning} label="429 Rate limited" />
      <Badge color={c.error} label="502 Bad gateway" />
    </div>

    {/* Terminal */}
    <div style={{
      position: "absolute", left: 64, top: 540, width: 900, height: 250, background: "#0B1220",
      borderRadius: theme.radius.md, border: `2px solid ${c.border}`, boxShadow: theme.shadow,
      padding: 28, fontFamily: mono.fontFamily, fontSize: 26, lineHeight: 1.6,
    }}>
      <div><span style={{ color: c.textMuted }}>$ </span>curl -i https://api.example.com/accounts</div>
      <div style={{ color: c.success }}>HTTP/1.1 200 OK</div>
      <div style={{ color: c.textMuted }}>x-route: accounts-service</div>
      <div>{`{ "id": "acc_123", "balance": 42.00 }`}</div>
    </div>

    {/* Swatches */}
    <div style={{ position: "absolute", left: 1010, top: 540, display: "flex", flexWrap: "wrap", gap: 20, width: 860 }}>
      <Swatch name="Background" hex={c.bg} />
      <Swatch name="Text" hex={c.text} />
      <Swatch name="Active" hex={c.active} />
      <Swatch name="Secondary" hex={c.secondary} />
      <Swatch name="Success" hex={c.success} />
      <Swatch name="Warning" hex={c.warning} />
      <Swatch name="Error" hex={c.error} />
    </div>

    {/* Caption */}
    <div style={{
      position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center",
      fontSize: 48, fontWeight: 700, textShadow: "0 2px 8px rgba(0,0,0,.6)",
    }}>
      The gateway routes the request to the <span style={{ color: c.active }}>accounts service</span>
    </div>
  </AbsoluteFill>
);
