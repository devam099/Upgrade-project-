export type ThemePalette = {
  id: string;
  name: string;
  swatchA: string;
  swatchB: string;
  vars: Record<string, string>;
};

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: "meadow-green",
    name: "Meadow Green",
    swatchA: "#9fe236",
    swatchB: "#f8faf7",
    vars: {
      "--background": "oklch(.977 .003 140)",
      "--foreground": "oklch(.25 .009 150)",
      "--card": "oklch(1 0 0)",
      "--primary": "oklch(.86 .18 124)",
      "--primary-foreground": "oklch(.23 .04 133)",
      "--secondary": "oklch(.946 .008 140)",
      "--muted": "oklch(.95 .005 140)",
      "--muted-foreground": "oklch(.53 .01 145)",
      "--accent": "oklch(.94 .035 128)",
      "--border": "oklch(.9 .006 140)",
      "--sidebar": "oklch(.22 .013 150)",
      "--sidebar-foreground": "oklch(.96 .005 140)",
      "--success": "oklch(.55 .11 157)",
    },
  },
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    swatchA: "#2563eb",
    swatchB: "#f5f9ff",
    vars: {
      "--background": "#f5f9ff",
      "--foreground": "#0f172a",
      "--card": "#ffffff",
      "--primary": "#2563eb",
      "--primary-foreground": "#ffffff",
      "--secondary": "#e8f0fe",
      "--muted": "#eef3fb",
      "--muted-foreground": "#475569",
      "--accent": "#dbeafe",
      "--border": "#dbe4f0",
      "--sidebar": "#0f1d36",
      "--sidebar-foreground": "#f1f5f9",
      "--success": "#1d4ed8",
    },
  },
  {
    id: "sunset-coral",
    name: "Sunset Coral",
    swatchA: "#e11d48",
    swatchB: "#fff8f8",
    vars: {
      "--background": "#fff8f8",
      "--foreground": "#271318",
      "--card": "#ffffff",
      "--primary": "#f43f5e",
      "--primary-foreground": "#ffffff",
      "--secondary": "#ffe8ec",
      "--muted": "#fdf0f2",
      "--muted-foreground": "#6b4850",
      "--accent": "#ffe4e6",
      "--border": "#f3dce0",
      "--sidebar": "#2b1219",
      "--sidebar-foreground": "#fff1f2",
      "--success": "#be123c",
    },
  },
  {
    id: "royal-indigo",
    name: "Royal Indigo",
    swatchA: "#4f46e5",
    swatchB: "#f7f7ff",
    vars: {
      "--background": "#f7f7ff",
      "--foreground": "#16162a",
      "--card": "#ffffff",
      "--primary": "#6366f1",
      "--primary-foreground": "#ffffff",
      "--secondary": "#ececfe",
      "--muted": "#f0f0fa",
      "--muted-foreground": "#52527a",
      "--accent": "#e0e7ff",
      "--border": "#dfe0f2",
      "--sidebar": "#171733",
      "--sidebar-foreground": "#eef2ff",
      "--success": "#4338ca",
    },
  },
  {
    id: "amber-gold",
    name: "Amber Gold",
    swatchA: "#d97706",
    swatchB: "#fffcf3",
    vars: {
      "--background": "#fffcf3",
      "--foreground": "#291d09",
      "--card": "#ffffff",
      "--primary": "#f59e0b",
      "--primary-foreground": "#1f1402",
      "--secondary": "#fef3d6",
      "--muted": "#fbf4e2",
      "--muted-foreground": "#6e5a35",
      "--accent": "#fef3c7",
      "--border": "#efe3c6",
      "--sidebar": "#291d0a",
      "--sidebar-foreground": "#fffbeb",
      "--success": "#b45309",
    },
  },
  {
    id: "teal-mint",
    name: "Teal Mint",
    swatchA: "#0d9488",
    swatchB: "#f3fbf9",
    vars: {
      "--background": "#f3fbf9",
      "--foreground": "#0f2422",
      "--card": "#ffffff",
      "--primary": "#14b8a6",
      "--primary-foreground": "#052e2b",
      "--secondary": "#dff5f2",
      "--muted": "#e9f6f4",
      "--muted-foreground": "#436662",
      "--accent": "#ccfbf1",
      "--border": "#d2eae6",
      "--sidebar": "#0d2624",
      "--sidebar-foreground": "#f0fdfa",
      "--success": "#0f766e",
    },
  },
  {
    id: "violet-plum",
    name: "Violet Plum",
    swatchA: "#7c3aed",
    swatchB: "#faf7ff",
    vars: {
      "--background": "#faf7ff",
      "--foreground": "#211533",
      "--card": "#ffffff",
      "--primary": "#8b5cf6",
      "--primary-foreground": "#ffffff",
      "--secondary": "#f1e8ff",
      "--muted": "#f4effc",
      "--muted-foreground": "#5d4b7a",
      "--accent": "#ede9fe",
      "--border": "#e5dcf5",
      "--sidebar": "#201336",
      "--sidebar-foreground": "#f5f3ff",
      "--success": "#6d28d9",
    },
  },
  {
    id: "terracotta-clay",
    name: "Terracotta Clay",
    swatchA: "#ea580c",
    swatchB: "#fff9f5",
    vars: {
      "--background": "#fff9f5",
      "--foreground": "#2b160c",
      "--card": "#ffffff",
      "--primary": "#f97316",
      "--primary-foreground": "#ffffff",
      "--secondary": "#ffecdf",
      "--muted": "#fbf1ea",
      "--muted-foreground": "#6f4e3d",
      "--accent": "#ffedd5",
      "--border": "#f0dfd4",
      "--sidebar": "#2b150b",
      "--sidebar-foreground": "#fff7ed",
      "--success": "#c2410c",
    },
  },
  {
    id: "midnight-cyan",
    name: "Midnight Cyan",
    swatchA: "#22d3ee",
    swatchB: "#111827",
    vars: {
      "--background": "#111827",
      "--foreground": "#f1f5f9",
      "--card": "#1b2434",
      "--primary": "#22d3ee",
      "--primary-foreground": "#082f49",
      "--secondary": "#243044",
      "--muted": "#222d40",
      "--muted-foreground": "#94a3b8",
      "--accent": "#164e63",
      "--border": "#2d3a50",
      "--sidebar": "#0b111d",
      "--sidebar-foreground": "#f1f5f9",
      "--success": "#38bdf8",
    },
  },
  {
    id: "obsidian-lime",
    name: "Obsidian Lime",
    swatchA: "#a3e635",
    swatchB: "#121413",
    vars: {
      "--background": "#121413",
      "--foreground": "#f3f5f3",
      "--card": "#1b1f1c",
      "--primary": "#a3e635",
      "--primary-foreground": "#182406",
      "--secondary": "#242925",
      "--muted": "#222723",
      "--muted-foreground": "#9ca3af",
      "--accent": "#283618",
      "--border": "#2c322d",
      "--sidebar": "#0a0c0b",
      "--sidebar-foreground": "#f3f5f3",
      "--success": "#84cc16",
    },
  },
];

const STORAGE_KEY = "upgrade-theme-palette";

export function getSavedPaletteId(): string {
  if (typeof window === "undefined") return "meadow-green";
  return localStorage.getItem(STORAGE_KEY) || "meadow-green";
}

function updateThemeColorMeta(color: string) {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!(meta instanceof HTMLMetaElement)) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.append(meta);
  }
  meta.setAttribute("content", color);
}

export function applyThemePalette(paletteId: string) {
  if (typeof document === "undefined") return;
  const palette = THEME_PALETTES.find((p) => p.id === paletteId) ?? THEME_PALETTES[0]!;
  const root = document.documentElement;
  for (const [key, val] of Object.entries(palette.vars)) {
    root.style.setProperty(key, val);
  }
  updateThemeColorMeta(palette.swatchA);
  localStorage.setItem(STORAGE_KEY, palette.id);
}
