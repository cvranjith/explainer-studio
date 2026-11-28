export const theme = {
  channelName: "Channel Name",
  colors: {
    bg: "#101827",
    surface: "#18233A",
    surfaceAlt: "#1F2D49",
    border: "#2E3F63",
    text: "#F3F6FA",
    textMuted: "#9FB0C8",
    active: "#58D3EC",
    secondary: "#B4A4FF",
    success: "#4ADE80",
    warning: "#FBBF24",
    error: "#F87171",
  },
  fonts: { sans: "Inter", mono: "IBM Plex Mono" },
  radius: { sm: 8, md: 16, lg: 24 },
  space: [4, 8, 16, 24, 32, 48, 64] as const,
  shadow: "0 8px 24px rgba(0,0,0,0.35)",
  connector: { width: 4, dot: 10 },
  motion: { enterFrames: 12, stagger: 4 },
  // Shorts safe insets (px at 1080x1920); design margins, revisit when YouTube UI changes.
  shortsInsets: { top: 220, bottom: 380, left: 60, right: 160 },
} as const;
