export type CoverRatio = "2.35:1" | "1:1" | "16:9";
export type CoverDeco = "classic" | "cyberpunk" | "sphere" | "minimal";

export type CoverConfig = {
  version: 1;
  ratio: CoverRatio;
  schemeId: string;
  customBg?: string;
  deco: CoverDeco;
  fontKey: "system" | "serif";
  content: { label: string; title: string; subtitle: string; author: string };
  visibility: { label: boolean; title: boolean; subtitle: boolean; author: boolean };
  typography: { titleSize: number; contentWidth: number };
  backgroundImage?: string;
  lastExportDataUrl?: string;
  updatedAt: number;
};

export function createDefaultCoverConfig(): CoverConfig {
  return {
    version: 1,
    ratio: "2.35:1",
    schemeId: "ocean",
    deco: "classic",
    fontKey: "system",
    content: {
      label: "FEATURE",
      title: "封面标题",
      subtitle: "副标题或一句话导读",
      author: "作者",
    },
    visibility: {
      label: true,
      title: true,
      subtitle: true,
      author: true,
    },
    typography: {
      titleSize: 42,
      contentWidth: 86,
    },
    updatedAt: Date.now(),
  };
}
