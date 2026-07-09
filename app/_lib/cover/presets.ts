import type { CoverConfig, CoverDeco, CoverRatio } from "./types";
import { createDefaultCoverConfig } from "./types";

export type ColorScheme = {
  id: string;
  name: string;
  /** solid hex or CSS gradient */
  bg: string;
  label: string;
  title: string;
  subtitle: string;
  meta: string;
  accent: string;
};

export type CoverPreset = {
  id: string;
  name: string;
  schemeId: string;
  deco: CoverDeco;
  ratio: CoverRatio;
  fontKey: CoverConfig["fontKey"];
  typography?: Partial<CoverConfig["typography"]>;
  visibility?: Partial<CoverConfig["visibility"]>;
};

export const COLOR_SCHEMES: ColorScheme[] = [
  {
    id: "ocean",
    name: "深海",
    bg: "linear-gradient(135deg, #0c4a6e 0%, #0369a1 50%, #0ea5e9 100%)",
    label: "#bae6fd",
    title: "#ffffff",
    subtitle: "#e0f2fe",
    meta: "#7dd3fc",
    accent: "#38bdf8",
  },
  {
    id: "ink",
    name: "水墨",
    bg: "linear-gradient(160deg, #18181b 0%, #27272a 55%, #3f3f46 100%)",
    label: "#a1a1aa",
    title: "#fafafa",
    subtitle: "#d4d4d8",
    meta: "#a1a1aa",
    accent: "#e4e4e7",
  },
  {
    id: "warm",
    name: "暖纸",
    bg: "linear-gradient(145deg, #78350f 0%, #b45309 45%, #f59e0b 100%)",
    label: "#fde68a",
    title: "#fffbeb",
    subtitle: "#fef3c7",
    meta: "#fcd34d",
    accent: "#fbbf24",
  },
  {
    id: "forest",
    name: "松林",
    bg: "linear-gradient(135deg, #14532d 0%, #166534 40%, #4ade80 100%)",
    label: "#bbf7d0",
    title: "#f0fdf4",
    subtitle: "#dcfce7",
    meta: "#86efac",
    accent: "#4ade80",
  },
  {
    id: "cyber",
    name: "赛博",
    bg: "linear-gradient(135deg, #0f172a 0%, #312e81 50%, #db2777 100%)",
    label: "#c4b5fd",
    title: "#fdf4ff",
    subtitle: "#e9d5ff",
    meta: "#a78bfa",
    accent: "#f472b6",
  },
  {
    id: "magazine",
    name: "杂志红",
    bg: "#111111",
    label: "#f87171",
    title: "#ffffff",
    subtitle: "#d4d4d4",
    meta: "#a3a3a3",
    accent: "#ef4444",
  },
  {
    id: "business",
    name: "商务蓝",
    bg: "linear-gradient(160deg, #1e3a5f 0%, #1e40af 100%)",
    label: "#93c5fd",
    title: "#ffffff",
    subtitle: "#dbeafe",
    meta: "#bfdbfe",
    accent: "#60a5fa",
  },
  {
    id: "minimal-light",
    name: "极简白",
    bg: "#f8fafc",
    label: "#64748b",
    title: "#0f172a",
    subtitle: "#334155",
    meta: "#64748b",
    accent: "#2563eb",
  },
];

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: "ocean-minimal",
    name: "深海极简",
    schemeId: "ocean",
    deco: "minimal",
    ratio: "2.35:1",
    fontKey: "system",
    typography: { titleSize: 44, contentWidth: 88 },
  },
  {
    id: "magazine",
    name: "杂志封面",
    schemeId: "magazine",
    deco: "classic",
    ratio: "1:1",
    fontKey: "serif",
    typography: { titleSize: 48, contentWidth: 82 },
  },
  {
    id: "cyber",
    name: "赛博朋克",
    schemeId: "cyber",
    deco: "cyberpunk",
    ratio: "16:9",
    fontKey: "system",
    typography: { titleSize: 40, contentWidth: 90 },
  },
  {
    id: "sphere-ai",
    name: "球体 AI",
    schemeId: "cyber",
    deco: "sphere",
    ratio: "16:9",
    fontKey: "system",
    typography: { titleSize: 42, contentWidth: 84 },
  },
  {
    id: "business",
    name: "商务简报",
    schemeId: "business",
    deco: "classic",
    ratio: "2.35:1",
    fontKey: "system",
    typography: { titleSize: 38, contentWidth: 86 },
  },
  {
    id: "ink",
    name: "水墨疏朗",
    schemeId: "ink",
    deco: "minimal",
    ratio: "2.35:1",
    fontKey: "serif",
    typography: { titleSize: 46, contentWidth: 80 },
  },
  {
    id: "warm",
    name: "暖纸档案",
    schemeId: "warm",
    deco: "classic",
    ratio: "16:9",
    fontKey: "serif",
    typography: { titleSize: 42, contentWidth: 85 },
  },
  {
    id: "forest",
    name: "松林清新",
    schemeId: "forest",
    deco: "sphere",
    ratio: "1:1",
    fontKey: "system",
    typography: { titleSize: 40, contentWidth: 84 },
  },
];

const schemeMap = new Map(COLOR_SCHEMES.map((s) => [s.id, s]));

export function getScheme(id: string): ColorScheme {
  return schemeMap.get(id) ?? COLOR_SCHEMES[0];
}

export function getPreset(id: string): CoverPreset | undefined {
  return COVER_PRESETS.find((p) => p.id === id);
}

/** 将预设合并进当前配置（保留 content / lastExport 等用户字段可选） */
export function applyPresetToConfig(
  config: CoverConfig,
  presetId: string,
  options?: { keepContent?: boolean },
): CoverConfig {
  const preset = getPreset(presetId);
  if (!preset) return config;
  const base = createDefaultCoverConfig();
  return {
    ...config,
    schemeId: preset.schemeId,
    deco: preset.deco,
    ratio: preset.ratio,
    fontKey: preset.fontKey,
    customBg: undefined,
    typography: {
      ...config.typography,
      ...base.typography,
      ...preset.typography,
    },
    visibility: {
      ...config.visibility,
      ...preset.visibility,
    },
    content: options?.keepContent
      ? config.content
      : {
          ...config.content,
        },
    updatedAt: Date.now(),
  };
}
