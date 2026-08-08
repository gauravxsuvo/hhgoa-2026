export const BRAND = {
  eventName: "HACKER HOUSE GOA",
  shortName: "HH GOA",
  year: "2026",
  dates: "28–31 OCT 2026",
  location: "GOA, INDIA",
  tagline: "Less Noise. More Signal.",
  hashtag: "#FrameInGoa",
  handle: "@247pmstudio",
  applyUrl: "https://hacker-house-goa-2026.devfolio.co/",
  siteUrl: "https://hhgoa.com",
  creator: {
    github: "https://github.com/gauravxsuvo/hhgoa-2026.git",
    linkedin: "https://linkedin.com/in/gauravxsuvo",
    twitter: "https://x.com/suvoisreal",
  },
  colors: {
    green: "#0B6839",
    greenDark: "#073F22",
    greenDarker: "#052918",
    yellow: "#FEE101",
    yellowSoft: "#F9DC01",
    pink: "#FF0080",
    cream: "#FBF1D9",
    ink: "#0A2414",
  },
} as const;

export type ExportFormat = "pfp" | "card";

export const FORMAT_META: Record<ExportFormat, { label: string; sub: string; w: number; h: number }> = {
  pfp: { label: "PFP Frame", sub: "Square profile picture", w: 1080, h: 1080 },
  card: { label: "Builder ID Card", sub: "Portrait badge card", w: 1080, h: 1350 },
};
