import { Marked, Renderer, type Tokens } from "marked";
import { expandFunBlocks } from "./_lib/fun-blocks";
import { highlightCode } from "./_lib/highlight/code-highlight";
import type { FormatTweaks, H1LayoutType } from "./_types/formatter";

export interface TemplateConfig {
  id: string;
  name: string;
  desc: string;
  category: string;
  themeColor: string;
  backgroundColor: string;
  baseStyle: {
    color: string;
    fontFamily: string;
  };
  containerStyle: string;
  h1Style: string;
  h2Style: string;
  h3Style: string;
  pStyle: string;
  blockquoteStyle: string;
  blockquoteInnerBefore: string;
  blockquoteInnerAfter: string;
  listStyle: string;
  listItemStyle: string;
  listIcon: string;
  /** 有序列表编号形态 */
  listNumberStyle: "plain" | "badge" | "brutal";
  strongStyle: string;
  emStyle: string;
  codeContainerStyle: string;
  codeHeaderStyle: string;
  codeBlockStyle: string;
  imgStyle: string;
  hrStyle: string;
  linkStyle: string;
  tableStyle: string;
  thStyle: string;
  tdStyle: string;
  delStyle: string;
  defaultH2Layout: H1LayoutType;
  /** 样式选择器色条：底 / 主标题色 / 强调色 */
  previewSwatches?: [string, string, string];
  tags?: string[];
}

type SkinBuilder = (color: string) => Omit<
  TemplateConfig,
  "id" | "name" | "desc" | "category" | "previewSwatches" | "tags"
>;

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "").trim();
  const fullHex =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  const value = Number.parseInt(fullHex, 16);

  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function hexToRgba(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex);
  const safeAlpha = Math.max(0, Math.min(1, Number(alpha.toFixed(3))));
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

function getStyleValue(style: string, property: string) {
  const escapedProperty = property.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  const match = style.match(new RegExp(`${escapedProperty}\\s*:\\s*([^;]+)`, "i"));
  return match?.[1]?.trim() ?? "";
}

function ensureStyleValue(style: string, property: string, value: string) {
  const escapedProperty = property.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  const regex = new RegExp(`${escapedProperty}\\s*:\\s*[^;]+;?`, "i");

  if (regex.test(style)) {
    return style.replace(regex, `${property}: ${value};`);
  }

  const normalizedStyle = style.trim();
  if (!normalizedStyle) {
    return `${property}: ${value};`;
  }

  return normalizedStyle.endsWith(";")
    ? `${normalizedStyle} ${property}: ${value};`
    : `${normalizedStyle}; ${property}: ${value};`;
}

/** 极简阅读：细左边线标题、浅灰引用、轻表格 */
const buildMinimalRead: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#374151", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 16px; background-color: #ffffff;",
  h1Style: `font-size: 1.45em; font-weight: 700; text-align: center; margin: 20px 0 16px; color: #111827; letter-spacing: 0.02em; line-height: 1.35;`,
  h2Style: `font-size: 1.2em; font-weight: 700; margin: 28px 0 12px; color: #111827; padding-left: 12px; border-left: 3px solid ${color}; line-height: 1.4;`,
  h3Style: `font-size: 1.05em; font-weight: 600; margin: 18px 0 10px; color: #1f2937; line-height: 1.4;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.85;",
  blockquoteStyle: `border-left: 3px solid ${color}; margin: 18px 0; padding: 12px 14px; color: #4b5563; background-color: #f9fafb;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-weight: bold;">•</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color};`,
  emStyle: "font-style: italic; color: #4b5563;",
  codeContainerStyle:
    "margin: 18px 0; border-radius: 8px; border: 1px solid #e5e7eb; overflow: hidden; background-color: #f8fafc;",
  codeHeaderStyle: "background-color: #e2e8f0; padding: 8px 12px; border-bottom: 1px solid #e5e7eb;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #334155; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 8px; display: block; margin: 18px auto;",
  hrStyle: "border: none; border-top: 1px solid #e5e7eb; margin: 28px 0;",
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px dashed ${color};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 0.95em; table-layout: fixed; word-wrap: break-word;",
  thStyle: `border-bottom: 2px solid ${color}; padding: 10px 8px; text-align: left; color: #111827; font-weight: 700;`,
  tdStyle:
    "border-bottom: 1px solid #f3f4f6; padding: 10px 8px; color: #4b5563; word-wrap: break-word; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #9ca3af;",
  defaultH2Layout: "left",
});

/** 商务简报：色块二级标题、首行缩进、方块列表 */
const buildBusinessBrief: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#334155", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 18px; background-color: #ffffff;",
  h1Style: `font-size: 1.5em; font-weight: 800; text-align: left; margin: 16px 0 20px; color: ${color}; border-bottom: 3px solid ${color}; padding-bottom: 10px; line-height: 1.35;`,
  h2Style: `font-size: 1.12em; font-weight: 700; background-color: ${color}; color: #ffffff; display: inline-block; padding: 6px 14px; margin: 22px 0 12px; border-radius: 2px; line-height: 1.35;`,
  h3Style: `font-size: 1.05em; font-weight: 700; margin: 16px 0 10px; color: ${color}; border-bottom: 1px dashed ${hexToRgba(color, 0.45)}; padding-bottom: 4px;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.85; text-indent: 2em;",
  blockquoteStyle: `border-left: 5px solid ${color}; margin: 18px 0; padding: 12px 14px; color: #475569; background-color: #f8fafc; font-weight: 500;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-size: 11px;">■</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 700; color: ${color}; background-color: ${hexToRgba(color, 0.08)}; padding: 0 2px;`,
  emStyle: "font-style: italic; color: #64748b;",
  codeContainerStyle:
    "margin: 18px 0; border-radius: 6px; border: 1px solid #475569; overflow: hidden; background-color: #1e293b;",
  codeHeaderStyle: "background-color: #334155; padding: 8px 12px; border-bottom: 1px solid #0f172a;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #f8fafc; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border: 1px solid #e2e8f0; padding: 3px; display: block; margin: 18px auto;",
  hrStyle: `border: none; border-top: 2px dashed ${hexToRgba(color, 0.45)}; margin: 28px 0;`,
  linkStyle: `color: ${color}; font-weight: 600; text-decoration: none; border-bottom: 1px solid ${color};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; border: 1px solid #e2e8f0; table-layout: fixed;",
  thStyle: `border: 1px solid #e2e8f0; padding: 10px; background-color: ${color}; color: #ffffff; font-weight: 700; text-align: left;`,
  tdStyle: "border: 1px solid #e2e8f0; padding: 10px; color: #334155; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #94a3b8;",
  defaultH2Layout: "left",
});

/** 技术笔记：深色代码、等宽内联、清晰层级 */
const buildTechNote: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#1e293b", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 16px; background-color: #ffffff;",
  h1Style: `font-size: 1.4em; font-weight: 800; text-align: left; margin: 12px 0 16px; color: #0f172a; padding-bottom: 10px; border-bottom: 2px solid #e2e8f0; line-height: 1.35;`,
  h2Style: `font-size: 1.18em; font-weight: 700; margin: 26px 0 12px; color: #0f172a; padding: 6px 0 6px 12px; border-left: 4px solid ${color}; background: linear-gradient(90deg, ${hexToRgba(color, 0.08)}, transparent); line-height: 1.4;`,
  h3Style: `font-size: 1.05em; font-weight: 700; margin: 16px 0 8px; color: ${color}; font-family: ui-monospace, monospace;`,
  pStyle: "margin: 0 0 12px 0; line-height: 1.8;",
  blockquoteStyle: `margin: 16px 0; padding: 12px 14px; border: 1px solid ${hexToRgba(color, 0.35)}; border-left: 4px solid ${color}; background-color: #f1f5f9; color: #334155; border-radius: 0 6px 6px 0;`,
  blockquoteInnerBefore: `<section style="font-size: 11px; font-weight: 700; color: ${color}; margin-bottom: 6px; letter-spacing: 0.04em;">NOTE</section>`,
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 6px 0; line-height: 1.65;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-family: monospace;">›</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 700; color: #0f172a; background-color: ${hexToRgba(color, 0.12)}; padding: 0 3px; border-radius: 2px;`,
  emStyle: "font-style: italic; color: #64748b;",
  codeContainerStyle:
    "margin: 16px 0; border-radius: 8px; border: 1px solid #1e293b; overflow: hidden; background-color: #0f172a;",
  codeHeaderStyle: "background-color: #1e293b; padding: 8px 12px; border-bottom: 1px solid #334155;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #e2e8f0; font-size: 12.5px; font-family: ui-monospace, SFMono-Regular, monospace; line-height: 1.65; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 6px; border: 1px solid #e2e8f0; display: block; margin: 16px auto;",
  hrStyle: "border: none; border-top: 1px dashed #cbd5e1; margin: 24px 0;",
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.5)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 0.92em; table-layout: fixed; border: 1px solid #e2e8f0;",
  thStyle: `padding: 8px; background-color: #0f172a; color: #f8fafc; text-align: left; border: 1px solid #1e293b;`,
  tdStyle: "padding: 8px; border: 1px solid #e2e8f0; color: #334155; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #94a3b8;",
  defaultH2Layout: "left",
});

/** 杂志封面：大号居中标题、金句引号 */
const buildMagazine: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#fffdf9",
  baseStyle: {
    color: "#292524",
    fontFamily: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
  },
  containerStyle: "padding: 20px 16px; background-color: #fffdf9;",
  h1Style: `font-size: 1.7em; font-weight: 700; text-align: center; margin: 12px 0 20px; color: #1c1917; line-height: 1.3; letter-spacing: 0.04em;`,
  h2Style: `font-size: 1.25em; font-weight: 700; text-align: center; margin: 28px 0 14px; color: ${color}; line-height: 1.35;`,
  h3Style: `font-size: 1.08em; font-weight: 600; margin: 18px 0 10px; color: #44403c; text-align: left; border-bottom: 1px solid ${hexToRgba(color, 0.35)}; padding-bottom: 4px;`,
  pStyle: "margin: 0 0 16px 0; line-height: 1.95; text-align: justify;",
  blockquoteStyle: `margin: 24px 16px; padding: 16px 12px; color: #57534e; background-color: ${hexToRgba(color, 0.06)}; text-align: center; font-size: 1.05em; line-height: 1.7;`,
  blockquoteInnerBefore: `<section style="display: block; font-size: 2.2em; line-height: 1; color: ${color}; font-family: Georgia, serif; opacity: 0.7;">“</section>`,
  blockquoteInnerAfter: `<section style="display: block; font-size: 2.2em; line-height: 1; text-align: right; color: ${color}; font-family: Georgia, serif; opacity: 0.7;">”</section>`,
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 10px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color};">◆</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color};`,
  emStyle: "font-style: italic; color: #78716c;",
  codeContainerStyle:
    "margin: 18px 0; border-radius: 4px; border: 1px solid #e7e5e4; overflow: hidden; background-color: #fafaf9;",
  codeHeaderStyle: "background-color: #f5f5f4; padding: 8px 12px; border-bottom: 1px solid #e7e5e4;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #44403c; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 22px auto; border-radius: 2px;",
  hrStyle: `border: none; height: 1px; background: linear-gradient(90deg, transparent, ${color}, transparent); margin: 32px 0;`,
  linkStyle: `color: ${color}; text-decoration: underline; text-underline-offset: 3px;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 20px 0; table-layout: fixed;",
  thStyle: `padding: 10px; border-bottom: 2px solid ${color}; text-align: left; color: #1c1917; font-weight: 700;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #e7e5e4; color: #57534e; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #a8a29e;",
  defaultH2Layout: "center",
});

/** 教程步骤：强清单与步骤感 */
const buildTutorial: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#1f2937", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 16px; background-color: #ffffff;",
  h1Style: `font-size: 1.4em; font-weight: 800; text-align: left; margin: 12px 0 16px; color: #111827; line-height: 1.35;`,
  h2Style: `font-size: 1.15em; font-weight: 800; margin: 24px 0 12px; color: #ffffff; background-color: ${color}; display: inline-block; padding: 7px 14px; border-radius: 999px; line-height: 1.3;`,
  h3Style: `font-size: 1.05em; font-weight: 700; margin: 16px 0 8px; color: ${color}; padding-left: 10px; border-left: 3px solid ${hexToRgba(color, 0.5)};`,
  pStyle: "margin: 0 0 12px 0; line-height: 1.8;",
  blockquoteStyle: `margin: 16px 0; padding: 12px 14px; background-color: ${hexToRgba(color, 0.08)}; border: 1px solid ${hexToRgba(color, 0.25)}; border-radius: 8px; color: #374151;`,
  blockquoteInnerBefore: `<section style="font-size: 12px; font-weight: 700; color: ${color}; margin-bottom: 4px;">💡 提示</section>`,
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${color}; vertical-align: middle;"></section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 800; color: #111827; border-bottom: 2px solid ${hexToRgba(color, 0.55)};`,
  emStyle: "font-style: italic; color: #4b5563;",
  codeContainerStyle:
    "margin: 16px 0; border-radius: 10px; border: 1px solid #e5e7eb; overflow: hidden; background-color: #111827;",
  codeHeaderStyle: "background-color: #1f2937; padding: 8px 12px; border-bottom: 1px solid #374151;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #f9fafb; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 10px; display: block; margin: 16px auto; box-shadow: 0 4px 14px rgba(0,0,0,0.06);",
  hrStyle: `border: none; border-top: 2px solid ${hexToRgba(color, 0.25)}; margin: 24px 0;`,
  linkStyle: `color: ${color}; font-weight: 600; text-decoration: none;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed; border-radius: 8px; overflow: hidden;",
  thStyle: `padding: 10px; background-color: ${color}; color: #ffffff; text-align: left;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #f3f4f6; background-color: #f9fafb; color: #374151; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #9ca3af;",
  defaultH2Layout: "left",
});

/** 日报资讯：紧凑密度、细分割 */
const buildDailyNews: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#1f2937", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 12px 14px; background-color: #ffffff;",
  h1Style: `font-size: 1.35em; font-weight: 800; text-align: left; margin: 8px 0 12px; color: #111827; line-height: 1.3; padding: 8px 0; border-top: 3px solid ${color}; border-bottom: 1px solid #e5e7eb;`,
  h2Style: `font-size: 1.08em; font-weight: 800; margin: 18px 0 8px; color: #111827; background-color: #f3f4f6; padding: 8px 10px; border-left: 3px solid ${color}; line-height: 1.35;`,
  h3Style: `font-size: 1em; font-weight: 700; margin: 12px 0 6px; color: ${color};`,
  pStyle: "margin: 0 0 10px 0; line-height: 1.7; font-size: 0.98em;",
  blockquoteStyle: `margin: 12px 0; padding: 8px 12px; background-color: #fffbeb; border-left: 3px solid #f59e0b; color: #78350f; font-size: 0.95em;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 10px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 5px 0; line-height: 1.55;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-size: 10px;">●</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 800; color: #111827;",
  emStyle: "font-style: normal; color: #6b7280;",
  codeContainerStyle:
    "margin: 12px 0; border: 1px solid #e5e7eb; overflow: hidden; background-color: #f9fafb;",
  codeHeaderStyle: "background-color: #f3f4f6; padding: 6px 10px; border-bottom: 1px solid #e5e7eb;",
  codeBlockStyle:
    "margin: 0; padding: 10px; overflow-x: auto; color: #111827; font-size: 12px; font-family: ui-monospace, monospace; line-height: 1.5; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 12px auto;",
  hrStyle: "border: none; border-top: 1px solid #e5e7eb; margin: 16px 0;",
  linkStyle: `color: ${color}; text-decoration: none;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 0.9em; table-layout: fixed;",
  thStyle: "padding: 6px 8px; background-color: #f3f4f6; border-bottom: 1px solid #d1d5db; text-align: left; font-weight: 700;",
  tdStyle: "padding: 6px 8px; border-bottom: 1px solid #f3f4f6; color: #374151; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #9ca3af;",
  defaultH2Layout: "left",
});

/** 温馨随笔：柔和圆角引用卡 */
const buildWarmEssay: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#fffaf7",
  baseStyle: { color: "#44403c", fontFamily: "system-ui, -apple-system, 'PingFang SC', sans-serif" },
  containerStyle: "padding: 18px 16px; background-color: #fffaf7;",
  h1Style: `font-size: 1.45em; font-weight: 700; text-align: center; margin: 14px 0 18px; color: #292524; line-height: 1.4;`,
  h2Style: `font-size: 1.18em; font-weight: 700; margin: 24px 0 12px; color: ${color}; text-align: left; line-height: 1.4;`,
  h3Style: `font-size: 1.05em; font-weight: 600; margin: 16px 0 8px; color: #57534e;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.95;",
  blockquoteStyle: `margin: 18px 0; padding: 14px 16px; background-color: #ffffff; border-radius: 12px; border: 1px solid ${hexToRgba(color, 0.25)}; box-shadow: 0 4px 12px ${hexToRgba(color, 0.08)}; color: #57534e;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color};">❀</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color}; background: linear-gradient(180deg, transparent 60%, ${hexToRgba(color, 0.25)} 60%);`,
  emStyle: "font-style: italic; color: #78716c;",
  codeContainerStyle:
    "margin: 16px 0; border-radius: 12px; border: 1px solid #e7e5e4; overflow: hidden; background-color: #fafaf9;",
  codeHeaderStyle: "background-color: #f5f5f4; padding: 8px 12px; border-bottom: 1px solid #e7e5e4;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #44403c; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 14px; display: block; margin: 18px auto;",
  hrStyle: `border: none; text-align: center; margin: 28px 0; height: 0; border-top: 1px solid ${hexToRgba(color, 0.3)};`,
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.4)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: separate; border-spacing: 0; margin: 16px 0; table-layout: fixed; overflow: hidden; border-radius: 10px; border: 1px solid #e7e5e4;",
  thStyle: `padding: 10px; background-color: ${hexToRgba(color, 0.12)}; color: #292524; text-align: left; font-weight: 700;`,
  tdStyle: "padding: 10px; border-top: 1px solid #f5f5f4; color: #57534e; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #a8a29e;",
  defaultH2Layout: "left",
});

/** 对比说明：表格/卡片感强 */
const buildCompare: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#1e293b", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 16px; background-color: #ffffff;",
  h1Style: `font-size: 1.4em; font-weight: 800; text-align: center; margin: 12px 0 18px; color: #0f172a; line-height: 1.35;`,
  h2Style: `font-size: 1.12em; font-weight: 800; margin: 22px 0 12px; color: #0f172a; padding: 10px 12px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid ${color}; border-radius: 6px; line-height: 1.35;`,
  h3Style: `font-size: 1.02em; font-weight: 700; margin: 14px 0 8px; color: ${color};`,
  pStyle: "margin: 0 0 12px 0; line-height: 1.8;",
  blockquoteStyle: `margin: 14px 0; padding: 12px 14px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; color: #475569;`,
  blockquoteInnerBefore: `<section style="font-size: 11px; font-weight: 800; color: ${color}; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.06em;">Key point</section>`,
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.65;",
  listIcon: `<section style="display: inline-block; width: 14px; height: 14px; line-height: 12px; text-align: center; border: 1.5px solid ${color}; color: ${color}; border-radius: 3px; font-size: 10px; font-weight: 800;">✓</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 800; color: #0f172a; background-color: ${hexToRgba(color, 0.14)}; padding: 1px 4px; border-radius: 3px;`,
  emStyle: "font-style: italic; color: #64748b;",
  codeContainerStyle:
    "margin: 14px 0; border-radius: 8px; border: 1px solid #cbd5e1; overflow: hidden; background-color: #0f172a;",
  codeHeaderStyle: "background-color: #1e293b; padding: 8px 12px; border-bottom: 1px solid #334155;",
  codeBlockStyle:
    "margin: 0; padding: 12px; overflow-x: auto; color: #e2e8f0; font-size: 12.5px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 8px; border: 1px solid #e2e8f0; display: block; margin: 14px auto;",
  hrStyle: "border: none; border-top: 1px solid #e2e8f0; margin: 22px 0;",
  linkStyle: `color: ${color}; font-weight: 600; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.4)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 14px 0; table-layout: fixed; box-shadow: 0 1px 3px rgba(15,23,42,0.06);",
  thStyle: `padding: 10px; background-color: ${color}; color: #ffffff; text-align: center; font-weight: 700; border: 1px solid ${color};`,
  tdStyle: "padding: 10px; border: 1px solid #e2e8f0; color: #334155; text-align: center; word-break: break-all; background-color: #ffffff;",
  delStyle: "text-decoration: line-through; color: #94a3b8;",
  defaultH2Layout: "left",
});

/** 新粗野冲击：粗边框硬投影（布局独立，非仅换色） */
const buildBrutal: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#000000", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 20px; background-color: #ffffff;",
  h1Style: `font-size: 1.55em; font-weight: 900; text-align: center; margin: 16px 0; color: #000000; background-color: ${color}; border: 3px solid #000000; padding: 14px 12px; box-shadow: 8px 8px 0 #000000; line-height: 1.3; display: block;`,
  h2Style: `font-size: 1.25em; font-weight: 800; margin: 22px 0 12px; color: #000000; background-color: ${color}; border: 3px solid #000000; padding: 8px 14px; box-shadow: 5px 5px 0 #000000; display: inline-block; line-height: 1.25;`,
  h3Style: `font-size: 1.1em; font-weight: 700; margin: 18px 0 10px; color: #000000; background-color: #ffffff; border: 2px solid #000000; padding: 4px 10px; box-shadow: 3px 3px 0 #000000; display: inline-block;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.8; font-weight: 500;",
  blockquoteStyle: `border: 3px solid #000000; margin: 20px 0; padding: 16px; color: #000000; background-color: ${hexToRgba(color, 0.12)}; box-shadow: 6px 6px 0 #000000;`,
  blockquoteInnerBefore: `<section style="display: block; font-size: 2em; line-height: 1; margin-bottom: 8px; color: #000000; font-family: Georgia, serif;">“</section>`,
  blockquoteInnerAfter: `<section style="display: block; font-size: 2em; line-height: 1; text-align: right; margin-top: 8px; color: #000000; font-family: Georgia, serif;">”</section>`,
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.65; font-weight: 500;",
  listIcon: `<section style="display: inline-block; width: 12px; height: 12px; background-color: ${color}; border: 2px solid #000000; vertical-align: middle; box-shadow: 2px 2px 0 #000000; box-sizing: border-box;"><br/></section>`,
  listNumberStyle: "brutal",
  strongStyle: `font-weight: 800; background-color: ${color}; color: #000000; padding: 0 4px; border: 2px solid #000000;`,
  emStyle: "font-style: italic; text-decoration: underline; text-decoration-thickness: 2px;",
  codeContainerStyle: `margin: 18px 0; border: 3px solid #000000; box-shadow: 6px 6px 0 #000000; background-color: #ffffff; overflow: hidden;`,
  codeHeaderStyle: `background-color: ${color}; padding: 8px 12px; border-bottom: 3px solid #000000;`,
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #000000; font-size: 13px; font-family: monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle:
    "max-width: 100%; border: 3px solid #000000; box-shadow: 6px 6px 0 #000000; display: block; margin: 20px auto;",
  hrStyle: "border: none; border-top: 4px solid #000000; margin: 32px 0;",
  linkStyle: `color: #000000; font-weight: 700; text-decoration: none; border-bottom: 3px solid ${color};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; border: 3px solid #000000; table-layout: fixed;",
  thStyle: `border: 2px solid #000000; padding: 10px; background-color: ${color}; color: #000000; font-weight: 800; text-align: left;`,
  tdStyle: "border: 2px solid #000000; padding: 10px; color: #000000; font-weight: 500; word-break: break-all;",
  delStyle: "text-decoration: line-through; opacity: 0.6;",
  defaultH2Layout: "left",
});

/** 节庆强调：醒目标题与色块强调 */
const buildFestive: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#fffbf5",
  baseStyle: { color: "#1c1917", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 18px 16px; background-color: #fffbf5;",
  h1Style: `font-size: 1.55em; font-weight: 900; text-align: center; margin: 12px 0 18px; color: #ffffff; background-color: ${color}; padding: 16px 12px; border-radius: 12px; line-height: 1.3;`,
  h2Style: `font-size: 1.2em; font-weight: 800; margin: 24px 0 12px; color: ${color}; text-align: left; padding-bottom: 6px; border-bottom: 3px double ${color}; line-height: 1.35;`,
  h3Style: `font-size: 1.05em; font-weight: 700; margin: 14px 0 8px; color: #44403c; background-color: ${hexToRgba(color, 0.12)}; display: inline-block; padding: 3px 10px; border-radius: 6px;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.85;",
  blockquoteStyle: `margin: 18px 0; padding: 14px; background-color: #ffffff; border: 2px solid ${color}; border-radius: 10px; color: #44403c;`,
  blockquoteInnerBefore: `<section style="font-size: 18px; margin-bottom: 6px;">✨</section>`,
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color};">★</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 800; color: #ffffff; background-color: ${color}; padding: 0 5px; border-radius: 4px;`,
  emStyle: "font-style: italic; color: #78716c;",
  codeContainerStyle: `margin: 16px 0; border-radius: 10px; border: 2px solid ${color}; overflow: hidden; background-color: #1c1917;`,
  codeHeaderStyle: `background-color: ${color}; padding: 8px 12px;`,
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #fafaf9; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: `max-width: 100%; border-radius: 12px; border: 2px solid ${color}; display: block; margin: 18px auto;`,
  hrStyle: `border: none; height: 4px; background: repeating-linear-gradient(90deg, ${color}, ${color} 12px, transparent 12px, transparent 20px); margin: 28px 0;`,
  linkStyle: `color: ${color}; font-weight: 700; text-decoration: none; border-bottom: 2px solid ${hexToRgba(color, 0.45)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed;",
  thStyle: `padding: 10px; background-color: ${color}; color: #ffffff; text-align: left; font-weight: 800;`,
  tdStyle: `padding: 10px; border-bottom: 1px solid ${hexToRgba(color, 0.25)}; color: #44403c; word-break: break-all;`,
  delStyle: "text-decoration: line-through; color: #a8a29e;",
  defaultH2Layout: "left",
});

/** 学术严谨：衬线感弱、编号清晰、引用脚注感 */
const buildAcademic: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: {
    color: "#1c1917",
    fontFamily: "Georgia, 'Times New Roman', 'Songti SC', serif",
  },
  containerStyle: "padding: 20px 18px; background-color: #ffffff;",
  h1Style: `font-size: 1.5em; font-weight: 700; text-align: center; margin: 12px 0 20px; color: #0c0a09; line-height: 1.35; padding-bottom: 12px; border-bottom: 1px solid #d6d3d1;`,
  h2Style: `font-size: 1.2em; font-weight: 700; margin: 28px 0 12px; color: #0c0a09; line-height: 1.4; padding-bottom: 4px; border-bottom: 1px solid ${hexToRgba(color, 0.4)};`,
  h3Style: `font-size: 1.08em; font-weight: 700; margin: 18px 0 10px; color: ${color}; font-style: italic;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.9; text-align: justify; text-indent: 2em;",
  blockquoteStyle: `margin: 18px 24px; padding: 4px 0 4px 14px; border-left: 2px solid ${color}; color: #57534e; font-size: 0.98em;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-size: 10px;">●</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 700; color: #0c0a09;",
  emStyle: "font-style: italic; color: #44403c;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #d6d3d1; overflow: hidden; background-color: #fafaf9;",
  codeHeaderStyle: "background-color: #f5f5f4; padding: 6px 10px; border-bottom: 1px solid #e7e5e4;",
  codeBlockStyle:
    "margin: 0; padding: 12px; overflow-x: auto; color: #1c1917; font-size: 12.5px; font-family: ui-monospace, monospace; line-height: 1.55; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 18px auto; border: 1px solid #e7e5e4;",
  hrStyle: "border: none; border-top: 1px solid #d6d3d1; margin: 28px 0;",
  linkStyle: `color: ${color}; text-decoration: underline; text-underline-offset: 2px;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 0.95em; table-layout: fixed;",
  thStyle: "padding: 8px; border-top: 2px solid #1c1917; border-bottom: 1px solid #1c1917; text-align: left; font-weight: 700;",
  tdStyle: "padding: 8px; border-bottom: 1px solid #e7e5e4; color: #44403c; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #a8a29e;",
  defaultH2Layout: "left",
});

/** 财经暖报：奶油纸底、酒红强调、衬线标题 */
const buildMediaFtWarm: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#fff1e5",
  baseStyle: {
    color: "#33302e",
    fontFamily: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
  },
  containerStyle: "padding: 20px 18px; background-color: #fff1e5;",
  h1Style:
    "font-size: 1.6em; font-weight: 700; text-align: left; margin: 12px 0 18px; color: #1a0a0f; line-height: 1.3; letter-spacing: 0.01em;",
  h2Style: `font-size: 1.22em; font-weight: 700; margin: 26px 0 12px; color: ${color}; padding-bottom: 6px; border-bottom: 1px solid ${hexToRgba(color, 0.35)}; line-height: 1.35;`,
  h3Style: `font-size: 1.06em; font-weight: 700; margin: 16px 0 8px; color: #4a1a28;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.9;",
  blockquoteStyle: `margin: 18px 0; padding: 12px 14px; border-left: 3px solid ${color}; background-color: #ffe8d6; color: #5c4033;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-weight: bold;">•</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color};`,
  emStyle: "font-style: italic; color: #6b5344;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #e8c9b0; overflow: hidden; background-color: #fff8f0;",
  codeHeaderStyle: "background-color: #ffe8d6; padding: 8px 12px; border-bottom: 1px solid #e8c9b0;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #3d2b22; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 18px auto; border: 1px solid #e8c9b0;",
  hrStyle: `border: none; border-top: 1px solid ${hexToRgba(color, 0.3)}; margin: 28px 0;`,
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.5)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; table-layout: fixed;",
  thStyle: `padding: 10px 8px; border-bottom: 2px solid ${color}; text-align: left; color: #1a0a0f; font-weight: 700;`,
  tdStyle: "padding: 10px 8px; border-bottom: 1px solid #e8c9b0; color: #4a3f38; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #9a8578;",
  defaultH2Layout: "left",
});

/** 大报正刊：大标题、细线、黑白 */
const buildMediaBroadsheet: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: {
    color: "#222222",
    fontFamily: "Georgia, 'Times New Roman', 'Songti SC', serif",
  },
  containerStyle: "padding: 22px 18px; background-color: #ffffff;",
  h1Style:
    "font-size: 1.75em; font-weight: 800; text-align: center; margin: 8px 0 16px; color: #111111; line-height: 1.25; letter-spacing: -0.01em;",
  h2Style: `font-size: 1.2em; font-weight: 700; margin: 28px 0 12px; color: #111111; padding-top: 12px; border-top: 1px solid #111111; line-height: 1.35;`,
  h3Style: "font-size: 1.05em; font-weight: 700; margin: 16px 0 8px; color: #333333; font-style: italic;",
  pStyle: "margin: 0 0 14px 0; line-height: 1.85; text-align: justify;",
  blockquoteStyle:
    "margin: 20px 24px; padding: 0 0 0 14px; border-left: 1px solid #111111; color: #444444; font-style: italic;",
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-size: 10px;">■</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 800; color: #111111;",
  emStyle: "font-style: italic; color: #444444;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #d4d4d4; overflow: hidden; background-color: #fafafa;",
  codeHeaderStyle: "background-color: #f0f0f0; padding: 6px 10px; border-bottom: 1px solid #d4d4d4;",
  codeBlockStyle:
    "margin: 0; padding: 12px; overflow-x: auto; color: #222222; font-size: 12.5px; font-family: ui-monospace, monospace; line-height: 1.55; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 20px auto;",
  hrStyle: "border: none; border-top: 1px solid #111111; margin: 28px 0;",
  linkStyle: `color: ${color}; text-decoration: underline; text-underline-offset: 2px;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; table-layout: fixed;",
  thStyle:
    "padding: 8px; border-top: 2px solid #111111; border-bottom: 1px solid #111111; text-align: left; font-weight: 700; color: #111111;",
  tdStyle: "padding: 8px; border-bottom: 1px solid #e5e5e5; color: #333333; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #888888;",
  defaultH2Layout: "left",
});

/** 深度红讯：h2 朱红底白字 */
const buildMediaLateRed: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#1f1f1f", fontFamily: "system-ui, -apple-system, 'PingFang SC', sans-serif" },
  containerStyle: "padding: 18px 16px; background-color: #ffffff;",
  h1Style:
    "font-size: 1.55em; font-weight: 900; text-align: left; margin: 10px 0 16px; color: #111111; line-height: 1.3;",
  h2Style: `font-size: 1.12em; font-weight: 800; margin: 24px 0 12px; color: #ffffff; background-color: ${color}; display: inline-block; padding: 7px 14px; line-height: 1.3;`,
  h3Style: `font-size: 1.05em; font-weight: 800; margin: 16px 0 8px; color: ${color};`,
  pStyle: "margin: 0 0 13px 0; line-height: 1.8;",
  blockquoteStyle: `margin: 16px 0; padding: 12px 14px; border-left: 4px solid ${color}; background-color: #fef2f2; color: #4b1c1c;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 7px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-weight: 800;">●</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 800; color: ${color};`,
  emStyle: "font-style: italic; color: #555555;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #e5e5e5; overflow: hidden; background-color: #1a1a1a;",
  codeHeaderStyle: `background-color: ${color}; padding: 8px 12px;`,
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #f5f5f5; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 16px auto;",
  hrStyle: `border: none; border-top: 2px solid ${color}; margin: 26px 0;`,
  linkStyle: `color: ${color}; font-weight: 700; text-decoration: none; border-bottom: 1px solid ${color};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed;",
  thStyle: `padding: 10px; background-color: ${color}; color: #ffffff; text-align: left; font-weight: 800;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #f0f0f0; color: #333333; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #999999;",
  defaultH2Layout: "left",
});

/** 燕麦文档：燕麦底 + 赭石强调 */
const buildMediaClaudeOat: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#faf9f7",
  baseStyle: {
    color: "#3d3a36",
    fontFamily: "system-ui, -apple-system, 'PingFang SC', sans-serif",
  },
  containerStyle: "padding: 20px 18px; background-color: #faf9f7;",
  h1Style:
    "font-size: 1.5em; font-weight: 700; text-align: left; margin: 12px 0 18px; color: #2c2925; line-height: 1.35;",
  h2Style: `font-size: 1.18em; font-weight: 700; margin: 26px 0 12px; color: ${color}; line-height: 1.4;`,
  h3Style: `font-size: 1.05em; font-weight: 600; margin: 16px 0 8px; color: #5c5248;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.9;",
  blockquoteStyle: `margin: 18px 0; padding: 14px 16px; background-color: #f3f0ea; border-radius: 10px; border: 1px solid ${hexToRgba(color, 0.2)}; color: #5c5348;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color};">◦</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color};`,
  emStyle: "font-style: italic; color: #6b635a;",
  codeContainerStyle:
    "margin: 16px 0; border-radius: 8px; border: 1px solid #e6e1d8; overflow: hidden; background-color: #f3f0ea;",
  codeHeaderStyle: "background-color: #ebe6dc; padding: 8px 12px; border-bottom: 1px solid #e6e1d8;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #3d3a36; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 10px; display: block; margin: 18px auto;",
  hrStyle: `border: none; border-top: 1px solid ${hexToRgba(color, 0.25)}; margin: 28px 0;`,
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.4)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed;",
  thStyle: `padding: 10px; background-color: ${hexToRgba(color, 0.1)}; color: #2c2925; text-align: left; font-weight: 700;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #ebe6dc; color: #5c5348; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #a39e95;",
  defaultH2Layout: "left",
});

/** 极客青：青左边线 + 深 pre */
const buildMediaTechCyan: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: { color: "#0f172a", fontFamily: "system-ui, -apple-system, sans-serif" },
  containerStyle: "padding: 16px; background-color: #ffffff;",
  h1Style:
    "font-size: 1.4em; font-weight: 800; text-align: left; margin: 10px 0 16px; color: #0f172a; line-height: 1.35; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0;",
  h2Style: `font-size: 1.16em; font-weight: 700; margin: 24px 0 12px; color: #0f172a; padding: 4px 0 4px 12px; border-left: 4px solid ${color}; line-height: 1.4;`,
  h3Style: `font-size: 1.04em; font-weight: 700; margin: 14px 0 8px; color: ${color}; font-family: ui-monospace, monospace;`,
  pStyle: "margin: 0 0 12px 0; line-height: 1.8;",
  blockquoteStyle: `margin: 14px 0; padding: 12px 14px; border-left: 3px solid ${color}; background-color: #ecfeff; color: #164e63;`,
  blockquoteInnerBefore: `<section style="font-size: 11px; font-weight: 700; color: ${color}; margin-bottom: 4px; letter-spacing: 0.04em;">NOTE</section>`,
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 12px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 6px 0; line-height: 1.65;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-family: monospace;">›</section>`,
  listNumberStyle: "badge",
  strongStyle: `font-weight: 700; color: #0f172a; background-color: ${hexToRgba(color, 0.12)}; padding: 0 3px; border-radius: 2px;`,
  emStyle: "font-style: italic; color: #64748b;",
  codeContainerStyle:
    "margin: 16px 0; border-radius: 8px; border: 1px solid #164e63; overflow: hidden; background-color: #0c1a22;",
  codeHeaderStyle: "background-color: #164e63; padding: 8px 12px; border-bottom: 1px solid #0e7490;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #e0f2fe; font-size: 12.5px; font-family: ui-monospace, SFMono-Regular, monospace; line-height: 1.65; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 6px; border: 1px solid #e2e8f0; display: block; margin: 16px auto;",
  hrStyle: "border: none; border-top: 1px dashed #cbd5e1; margin: 24px 0;",
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.5)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 0.92em; table-layout: fixed; border: 1px solid #e2e8f0;",
  thStyle: `padding: 8px; background-color: #0c1a22; color: #e0f2fe; text-align: left; border: 1px solid #164e63;`,
  tdStyle: "padding: 8px; border: 1px solid #e2e8f0; color: #334155; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #94a3b8;",
  defaultH2Layout: "left",
});

/** 轻盈系统：浅灰正文、大留白 */
const buildMediaAppleAir: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: {
    color: "#6e6e73",
    fontFamily: "system-ui, -apple-system, 'SF Pro Text', 'PingFang SC', sans-serif",
  },
  containerStyle: "padding: 28px 22px; background-color: #ffffff;",
  h1Style:
    "font-size: 1.65em; font-weight: 600; text-align: left; margin: 8px 0 20px; color: #1d1d1f; line-height: 1.25; letter-spacing: -0.02em;",
  h2Style:
    "font-size: 1.22em; font-weight: 600; margin: 32px 0 14px; color: #1d1d1f; line-height: 1.35;",
  h3Style: "font-size: 1.05em; font-weight: 600; margin: 20px 0 10px; color: #1d1d1f;",
  pStyle: "margin: 0 0 16px 0; line-height: 1.75; color: #6e6e73;",
  blockquoteStyle:
    "margin: 20px 0; padding: 14px 16px; background-color: #f5f5f7; border-radius: 12px; color: #6e6e73;",
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 16px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 10px 0; line-height: 1.7; color: #6e6e73;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-size: 8px;">●</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 600; color: #1d1d1f;",
  emStyle: "font-style: italic; color: #86868b;",
  codeContainerStyle:
    "margin: 18px 0; border-radius: 12px; overflow: hidden; background-color: #f5f5f7;",
  codeHeaderStyle: "background-color: #e8e8ed; padding: 8px 12px;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #1d1d1f; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; border-radius: 12px; display: block; margin: 22px auto;",
  hrStyle: "border: none; border-top: 1px solid #d2d2d7; margin: 32px 0;",
  linkStyle: `color: ${color}; text-decoration: none;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 18px 0; table-layout: fixed;",
  thStyle: "padding: 10px; border-bottom: 1px solid #d2d2d7; text-align: left; color: #1d1d1f; font-weight: 600;",
  tdStyle: "padding: 10px; border-bottom: 1px solid #f0f0f2; color: #6e6e73; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #aeaeb2;",
  defaultH2Layout: "left",
});

/** 水墨疏朗：疏行高、低对比 */
const buildMediaInkWash: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#fafafa",
  baseStyle: {
    color: "#555555",
    fontFamily: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
  },
  containerStyle: "padding: 24px 20px; background-color: #fafafa;",
  h1Style:
    "font-size: 1.55em; font-weight: 500; text-align: center; margin: 16px 0 24px; color: #333333; line-height: 1.4; letter-spacing: 0.08em;",
  h2Style:
    "font-size: 1.15em; font-weight: 500; text-align: center; margin: 32px 0 16px; color: #333333; line-height: 1.5; letter-spacing: 0.06em;",
  h3Style: "font-size: 1.02em; font-weight: 500; margin: 20px 0 10px; color: #444444; letter-spacing: 0.04em;",
  pStyle: "margin: 0 0 18px 0; line-height: 2.1; color: #555555;",
  blockquoteStyle:
    "margin: 24px 20px; padding: 8px 0 8px 16px; border-left: 1px solid #bbbbbb; color: #666666; font-style: italic; line-height: 2;",
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 16px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 12px 0; line-height: 1.9; color: #555555;",
  listIcon: `<section style="display: inline-block; color: ${color}; opacity: 0.6;">○</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 600; color: #333333;",
  emStyle: "font-style: italic; color: #666666;",
  codeContainerStyle:
    "margin: 18px 0; border: 1px solid #e0e0e0; overflow: hidden; background-color: #f5f5f5;",
  codeHeaderStyle: "background-color: #eeeeee; padding: 6px 10px; border-bottom: 1px solid #e0e0e0;",
  codeBlockStyle:
    "margin: 0; padding: 12px; overflow-x: auto; color: #444444; font-size: 12.5px; font-family: ui-monospace, monospace; line-height: 1.7; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 92%; display: block; margin: 24px auto; opacity: 0.95;",
  hrStyle: "border: none; border-top: 1px solid #dddddd; margin: 36px 24px;",
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.3)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 20px 0; table-layout: fixed;",
  thStyle: "padding: 10px; border-bottom: 1px solid #cccccc; text-align: left; color: #333333; font-weight: 600;",
  tdStyle: "padding: 10px; border-bottom: 1px solid #eeeeee; color: #555555; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #999999;",
  defaultH2Layout: "center",
});

/** 卫报蓝调：海军蓝标题 + 点缀黄引用 */
const buildMediaGuardianNavy: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: {
    color: "#121212",
    fontFamily: "Georgia, 'Times New Roman', 'Songti SC', serif",
  },
  containerStyle: "padding: 18px 16px; background-color: #ffffff;",
  h1Style: `font-size: 1.6em; font-weight: 800; text-align: left; margin: 8px 0 16px; color: ${color}; line-height: 1.25;`,
  h2Style: `font-size: 1.2em; font-weight: 800; margin: 26px 0 12px; color: ${color}; line-height: 1.35; padding-bottom: 6px; border-bottom: 1px solid ${hexToRgba(color, 0.25)};`,
  h3Style: `font-size: 1.06em; font-weight: 700; margin: 16px 0 8px; color: ${color};`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.85;",
  blockquoteStyle:
    "margin: 18px 0; padding: 12px 14px; border-left: 4px solid #ffe500; background-color: #f6f6f6; color: #333333;",
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.7;",
  listIcon: `<section style="display: inline-block; color: ${color}; font-weight: bold;">•</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 800; color: ${color};`,
  emStyle: "font-style: italic; color: #444444;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #d0d0d0; overflow: hidden; background-color: #f6f6f6;",
  codeHeaderStyle: `background-color: ${color}; padding: 8px 12px;`,
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #121212; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 18px auto;",
  hrStyle: `border: none; border-top: 1px solid ${hexToRgba(color, 0.3)}; margin: 28px 0;`,
  linkStyle: `color: ${color}; text-decoration: underline; text-underline-offset: 2px;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed;",
  thStyle: `padding: 10px; background-color: ${color}; color: #ffffff; text-align: left; font-weight: 700;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #eaeaea; color: #333333; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #888888;",
  defaultH2Layout: "left",
});

/** 暖纸档案：陶土色 + 暖纸纯色底 */
const buildMediaDossier: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#f5f0e8",
  baseStyle: {
    color: "#3c2f24",
    fontFamily: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
  },
  containerStyle: "padding: 20px 18px; background-color: #f5f0e8;",
  h1Style: `font-size: 1.5em; font-weight: 700; text-align: left; margin: 10px 0 18px; color: ${color}; line-height: 1.35; letter-spacing: 0.02em;`,
  h2Style: `font-size: 1.18em; font-weight: 700; margin: 26px 0 12px; color: ${color}; padding-left: 10px; border-left: 3px solid ${color}; line-height: 1.4;`,
  h3Style: `font-size: 1.05em; font-weight: 700; margin: 16px 0 8px; color: #5c3d2e;`,
  pStyle: "margin: 0 0 14px 0; line-height: 1.9;",
  blockquoteStyle: `margin: 18px 0; padding: 12px 14px; background-color: #ebe3d6; border: 1px solid ${hexToRgba(color, 0.25)}; color: #5c4033;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 8px 0; line-height: 1.75;",
  listIcon: `<section style="display: inline-block; color: ${color};">◆</section>`,
  listNumberStyle: "plain",
  strongStyle: `font-weight: 700; color: ${color};`,
  emStyle: "font-style: italic; color: #6b5344;",
  codeContainerStyle:
    "margin: 16px 0; border: 1px solid #d9ceb8; overflow: hidden; background-color: #ebe3d6;",
  codeHeaderStyle: "background-color: #e0d4c0; padding: 8px 12px; border-bottom: 1px solid #d9ceb8;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #3c2f24; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 18px auto; border: 1px solid #d9ceb8;",
  hrStyle: `border: none; border-top: 1px dashed ${hexToRgba(color, 0.4)}; margin: 28px 0;`,
  linkStyle: `color: ${color}; text-decoration: none; border-bottom: 1px solid ${hexToRgba(color, 0.45)};`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 16px 0; table-layout: fixed;",
  thStyle: `padding: 10px; background-color: ${hexToRgba(color, 0.12)}; color: ${color}; text-align: left; font-weight: 700;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #e0d4c0; color: #5c4033; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #9a8578;",
  defaultH2Layout: "left",
});

/** 杂志衬线：居中大标题、首行缩进 */
const buildMediaMonoMagazine: SkinBuilder = (color) => ({
  themeColor: color,
  backgroundColor: "#ffffff",
  baseStyle: {
    color: "#2a2a2a",
    fontFamily: "Georgia, 'Times New Roman', 'Songti SC', serif",
  },
  containerStyle: "padding: 24px 18px; background-color: #ffffff;",
  h1Style:
    "font-size: 1.8em; font-weight: 700; text-align: center; margin: 12px 0 8px; color: #1a1a1a; line-height: 1.25; letter-spacing: 0.02em;",
  h2Style: `font-size: 1.2em; font-weight: 700; text-align: center; margin: 32px 0 14px; color: #1a1a1a; line-height: 1.35;`,
  h3Style: `font-size: 1.06em; font-weight: 600; margin: 18px 0 10px; color: ${color}; text-align: left;`,
  pStyle: "margin: 0 0 16px 0; line-height: 1.95; text-align: justify; text-indent: 2em;",
  blockquoteStyle: `margin: 24px 28px; padding: 0; color: #555555; font-style: italic; text-align: center; text-indent: 0; line-height: 1.8; border-top: 1px solid ${hexToRgba(color, 0.25)}; border-bottom: 1px solid ${hexToRgba(color, 0.25)}; padding: 16px 8px;`,
  blockquoteInnerBefore: "",
  blockquoteInnerAfter: "",
  listStyle: "margin: 0 0 14px 0; padding: 0; list-style-type: none;",
  listItemStyle: "margin: 0 0 10px 0; line-height: 1.8; text-indent: 0;",
  listIcon: `<section style="display: inline-block; color: ${color};">—</section>`,
  listNumberStyle: "plain",
  strongStyle: "font-weight: 700; color: #1a1a1a;",
  emStyle: "font-style: italic; color: #555555;",
  codeContainerStyle:
    "margin: 18px 0; border: 1px solid #e0e0e0; overflow: hidden; background-color: #fafafa;",
  codeHeaderStyle: "background-color: #f0f0f0; padding: 6px 10px; border-bottom: 1px solid #e0e0e0;",
  codeBlockStyle:
    "margin: 0; padding: 14px; overflow-x: auto; color: #2a2a2a; font-size: 13px; font-family: ui-monospace, monospace; line-height: 1.6; white-space: pre-wrap; word-break: break-all;",
  imgStyle: "max-width: 100%; display: block; margin: 24px auto;",
  hrStyle: "border: none; border-top: 1px solid #cccccc; margin: 32px 48px;",
  linkStyle: `color: ${color}; text-decoration: underline; text-underline-offset: 3px;`,
  tableStyle:
    "width: 100%; max-width: 100%; border-collapse: collapse; margin: 20px 0; table-layout: fixed;",
  thStyle: `padding: 10px; border-bottom: 1px solid ${color}; text-align: left; color: #1a1a1a; font-weight: 700;`,
  tdStyle: "padding: 10px; border-bottom: 1px solid #eeeeee; color: #444444; word-break: break-all;",
  delStyle: "text-decoration: line-through; color: #999999;",
  defaultH2Layout: "center",
});

type SkinDef = {
  id: string;
  name: string;
  desc: string;
  category: string;
  defaultColor: string;
  build: SkinBuilder;
};

const skinDefs: SkinDef[] = [
  {
    id: "minimal-read",
    name: "极简阅读",
    desc: "细左边线标题、浅灰引用、轻表格，适合长文阅读",
    category: "reading",
    defaultColor: "#2563eb",
    build: buildMinimalRead,
  },
  {
    id: "warm-essay",
    name: "温馨随笔",
    desc: "圆角引用卡、柔和强调，适合情感与生活内容",
    category: "reading",
    defaultColor: "#e11d48",
    build: buildWarmEssay,
  },
  {
    id: "daily-news",
    name: "日报资讯",
    desc: "紧凑行高与分区条，适合资讯汇总",
    category: "reading",
    defaultColor: "#dc2626",
    build: buildDailyNews,
  },
  {
    id: "business-brief",
    name: "商务简报",
    desc: "色块二级标题、首行缩进、方块列表",
    category: "business",
    defaultColor: "#1e40af",
    build: buildBusinessBrief,
  },
  {
    id: "compare-card",
    name: "对比说明",
    desc: "卡片式小标题与强表格，适合对比/选型",
    category: "business",
    defaultColor: "#0f766e",
    build: buildCompare,
  },
  {
    id: "tech-note",
    name: "技术笔记",
    desc: "深色代码块、NOTE 引用、编号徽章",
    category: "tech",
    defaultColor: "#2563eb",
    build: buildTechNote,
  },
  {
    id: "tutorial-steps",
    name: "教程步骤",
    desc: "胶囊二级标题与清单强化，适合操作教程",
    category: "tech",
    defaultColor: "#7c3aed",
    build: buildTutorial,
  },
  {
    id: "magazine-cover",
    name: "杂志封面",
    desc: "大号居中标题、金句大引号、衬线气质",
    category: "style",
    defaultColor: "#b45309",
    build: buildMagazine,
  },
  {
    id: "brutal-impact",
    name: "粗野冲击",
    desc: "粗黑边框与硬投影的强视觉结构",
    category: "style",
    defaultColor: "#ff6f9f",
    build: buildBrutal,
  },
  {
    id: "festive-pop",
    name: "节庆强调",
    desc: "高对比标题色块与星标列表",
    category: "style",
    defaultColor: "#dc2626",
    build: buildFestive,
  },
  {
    id: "academic-prose",
    name: "学术严谨",
    desc: "居中主标题、脚注式引用、正文首行缩进",
    category: "style",
    defaultColor: "#1e3a5f",
    build: buildAcademic,
  },
  {
    id: "media-ft-warm",
    name: "财经暖报",
    desc: "奶油纸底与酒红强调，适合财经长文",
    category: "media",
    defaultColor: "#990f3d",
    build: buildMediaFtWarm,
  },
  {
    id: "media-broadsheet",
    name: "大报正刊",
    desc: "大标题、细线分割、黑白克制",
    category: "media",
    defaultColor: "#111111",
    build: buildMediaBroadsheet,
  },
  {
    id: "media-late-red",
    name: "深度红讯",
    desc: "朱红色块二级标题，强加粗资讯风",
    category: "media",
    defaultColor: "#d32f2f",
    build: buildMediaLateRed,
  },
  {
    id: "media-claude-oat",
    name: "燕麦文档",
    desc: "燕麦底与赭石强调，柔和阅读",
    category: "media",
    defaultColor: "#C15F3C",
    build: buildMediaClaudeOat,
  },
  {
    id: "media-tech-cyan",
    name: "极客青",
    desc: "青左边线标题与深色代码块",
    category: "media",
    defaultColor: "#0891b2",
    build: buildMediaTechCyan,
  },
  {
    id: "media-apple-air",
    name: "轻盈系统",
    desc: "大留白、浅灰正文、细字重",
    category: "media",
    defaultColor: "#1d1d1f",
    build: buildMediaAppleAir,
  },
  {
    id: "media-ink-wash",
    name: "水墨疏朗",
    desc: "低对比灰、居中标题、疏行高",
    category: "media",
    defaultColor: "#333333",
    build: buildMediaInkWash,
  },
  {
    id: "media-guardian-navy",
    name: "卫报蓝调",
    desc: "海军蓝标题与点缀黄引用",
    category: "media",
    defaultColor: "#052962",
    build: buildMediaGuardianNavy,
  },
  {
    id: "media-dossier",
    name: "暖纸档案",
    desc: "暖纸纯色底与陶土色标题",
    category: "media",
    defaultColor: "#9a3412",
    build: buildMediaDossier,
  },
  {
    id: "media-mono-magazine",
    name: "杂志衬线",
    desc: "居中大标题、首行缩进、细规则线",
    category: "media",
    defaultColor: "#1a1a1a",
    build: buildMediaMonoMagazine,
  },
];

const categoriesList = [
  { id: "reading", name: "阅读" },
  { id: "business", name: "商务" },
  { id: "tech", name: "技术" },
  { id: "style", name: "风格" },
  { id: "media", name: "媒体" },
];

const skinBuilders: Record<string, SkinBuilder> = Object.fromEntries(
  skinDefs.map((s) => [s.id, s.build]),
);

function extractHeadingColor(h1Style: string, fallback: string): string {
  const match = h1Style.match(/color\s*:\s*([^;]+)/i);
  return match?.[1]?.trim() || fallback;
}

function buildTemplate(def: SkinDef, color?: string): TemplateConfig {
  const themeColor = color || def.defaultColor;
  const built = def.build(themeColor);
  const headingColor = extractHeadingColor(built.h1Style, themeColor);
  return {
    id: def.id,
    name: def.name,
    desc: def.desc,
    category: def.category,
    ...built,
    previewSwatches: [built.backgroundColor, headingColor, themeColor],
  };
}

export const TEMPLATE_SKIN_COUNT = skinDefs.length;

export const allTemplates: TemplateConfig[] = skinDefs.map((def) => buildTemplate(def));

export const groupedTemplates = categoriesList.map((cat) => ({
  ...cat,
  templates: allTemplates.filter((t) => t.category === cat.id),
}));

export function resolveTemplate(
  baseTemplate: TemplateConfig,
  themeColor?: string,
): TemplateConfig {
  if (!themeColor || themeColor === baseTemplate.themeColor) {
    return baseTemplate;
  }
  const builder = skinBuilders[baseTemplate.id];
  if (!builder) return baseTemplate;
  const def = skinDefs.find((s) => s.id === baseTemplate.id);
  if (!def) return baseTemplate;
  return buildTemplate(def, themeColor);
}

export function renderArticle(
  markdownText: string,
  baseTemplate: TemplateConfig,
  formatTweaks: FormatTweaks,
): string {
  const template = resolveTemplate(baseTemplate, formatTweaks.themeColor);

  const markedInstance = new Marked();
  const customRenderer = new Renderer();
  const defaultRenderer = new Renderer();

  const tuneBlockStyle = (
    style: string,
    options: {
      lineHeight?: boolean;
      paragraphSpacing?: boolean;
      firstLineIndent?: boolean;
      letterSpacing?: boolean;
    } = {},
  ) => {
    let nextStyle = style;

    if (options.lineHeight) {
      nextStyle = ensureStyleValue(nextStyle, "line-height", String(formatTweaks.lineHeight));
    }

    if (options.paragraphSpacing) {
      nextStyle = ensureStyleValue(nextStyle, "margin", `0 0 ${formatTweaks.paragraphSpacing}px 0`);
    }

    if (options.firstLineIndent) {
      nextStyle = ensureStyleValue(
        nextStyle,
        "text-indent",
        formatTweaks.firstLineIndent ? "2em" : "0",
      );
    }

    if (options.letterSpacing) {
      nextStyle = ensureStyleValue(nextStyle, "letter-spacing", `${formatTweaks.letterSpacing}px`);
    }

    return nextStyle;
  };

  const paragraphStyle = tuneBlockStyle(template.pStyle, {
    lineHeight: true,
    paragraphSpacing: true,
    firstLineIndent: true,
    letterSpacing: true,
  });

  const blockquoteStyle = tuneBlockStyle(template.blockquoteStyle, {
    lineHeight: true,
    letterSpacing: true,
  });

  const imageStyle = ensureStyleValue(
    template.imgStyle,
    "border-radius",
    `${formatTweaks.imageRadius}px`,
  );

  // Adds background-color to a style string only when it doesn't already have one.
  // This distributes the article background across individual block elements so that
  // even if WeChat's paste handler strips the outer section background, each content
  // block still shows the correct color. Crucially, it also removes the need for a
  // monolithic <table> wrapper, which was blocking WeChat's smart-ad system from
  // finding paragraph break points inside the article.
  const bgFallback = (style: string): string => {
    if (/background-color\s*:/i.test(style)) return style;
    const trimmed = style.trimEnd();
    return `${trimmed}${trimmed.endsWith(";") ? " " : "; "}background-color: ${template.backgroundColor};`;
  };

  customRenderer.heading = function (token: Tokens.Heading) {
    const depth = token.depth;
    const textHtml = this.parser.parseInline(token.tokens);

    let baseStyle = "";
    if (depth === 1) baseStyle = template.h1Style;
    else if (depth === 2) baseStyle = template.h2Style;
    else baseStyle = template.h3Style;

    const s = bgFallback(baseStyle);

    // Extract margin and align
    const marginMatch = s.match(/margin\s*:\s*([^;]+)/i);
    const margin = marginMatch ? marginMatch[1] : depth === 1 ? "32px 0" : "24px 0";
    let cleanStyle = s.replace(/margin\s*:\s*[^;]+;?/gi, "margin: 0;");

    const textAlignMatch = cleanStyle.match(/text-align\s*:\s*([^;]+)/i);
    let textAlign = textAlignMatch ? textAlignMatch[1] : depth === 1 ? "center" : "left";

    // Apply h1Layout for level 1 headings
    if (depth === 1 && formatTweaks.h1Layout) {
      if (formatTweaks.h1Layout === "left") {
        textAlign = "left";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: left;");
      } else if (formatTweaks.h1Layout === "right") {
        textAlign = "right";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: right;");
      } else {
        textAlign = "center";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: center;");
      }
    }

    // Apply h2Layout for level 2 headings
    if (depth === 2 && formatTweaks.h2Layout) {
      if (formatTweaks.h2Layout === "left") {
        textAlign = "left";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: left;");
      } else if (formatTweaks.h2Layout === "right") {
        textAlign = "right";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: right;");
      } else {
        textAlign = "center";
        cleanStyle = cleanStyle.replace(/text-align\s*:\s*[^;]+;?/gi, "text-align: center;");
      }
    }

    const isInline = cleanStyle.includes("display: inline-block");

    // Use robust nested section structure for WeChat to avoid text displacement
    if (isInline) {
      return `<section style="margin: ${margin}; text-align: ${textAlign};">
        <section style="${cleanStyle} display: inline-block; text-align: left;">
          <section style="margin: 0; padding: 0; font-size: 1em; font-weight: inherit; line-height: 1.4; background: none; border: none; color: inherit;">
            ${textHtml}
          </section>
        </section>
      </section>`;
    }

    return `<section style="margin: ${margin}; text-align: ${textAlign};">
      <section style="${cleanStyle}">
        <section style="margin: 0; padding: 0; font-size: 1em; font-weight: inherit; line-height: 1.4; background: none; border: none; color: inherit;">
          ${textHtml}
        </section>
      </section>
    </section>`;
  };

  customRenderer.paragraph = function (token: Tokens.Paragraph) {
    const html = defaultRenderer.paragraph.call(this, token);

    // Check for multi-image row (only contains images and optional whitespaces/breaks)
    const pContent = html
      .trim()
      .replace(/^<p[^>]*>/i, "")
      .replace(/<\/p>$/i, "");
    const textWithoutImg = pContent
      .replace(/<img[^>]*>/gi, "")
      .replace(/<br\s*\/?>/gi, "")
      .trim();

    if (textWithoutImg === "") {
      const imagesMatch = pContent.match(/<img[^>]*>/gi);
      if (imagesMatch && imagesMatch.length > 1) {
        // Multi-image layout using inline-block (Highly compatible, avoids table and flex)
        const gapWidth = 4;
        const imgCount = imagesMatch.length;
        const widthPercent = 100 / imgCount - 1.5;

        const flexItems = imagesMatch
          .map((imgHtml: string) => {
            const styledImg = imgHtml.replace(
              /style="[^"]*"/i,
              `style="width: 100%; height: auto; object-fit: cover; border-radius: ${formatTweaks.imageRadius}px; display: block; vertical-align: middle;"`,
            );
            return `<section style="display: inline-block; width: ${widthPercent}%; padding: 0 ${gapWidth}px; box-sizing: border-box; vertical-align: top;">${styledImg}</section>`;
          })
          .join("");

        return `<section style="text-align: center; margin: 0 0 16px 0; line-height: 0;">${flexItems}</section>`;
      }
    }

    return html.replace(/^<p[^>]*>/i, `<p style="${bgFallback(paragraphStyle)}">`);
  };

  customRenderer.blockquote = function (token: Tokens.Blockquote) {
    let html = defaultRenderer.blockquote.call(this, token);
    html = html.replace(
      /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/i,
      (m: string, inner: string) => {
        inner = inner.replace(/<p[^>]*>/gi, "").replace(/<\/p>/gi, "<br>");
        inner = inner.replace(/(<br>)+$/i, "");
        return (
          `<blockquote style="${blockquoteStyle}">` +
          template.blockquoteInnerBefore +
          inner +
          template.blockquoteInnerAfter +
          `</blockquote>`
        );
      },
    );
    return html;
  };

  // 列表最外层
  customRenderer.list = function (token: Tokens.List) {
    const ordered = token.ordered;
    const start = token.start || 1;

    const itemsHtml = token.items
      .map((item, index) => {
        // Use block parser for list item content
        let inner = this.parser.parse(item.tokens);
        // Clean up paragraph margins for the first element
        inner = inner.replace(/^<p style="([^"]*)"/i, (m: string, s: string) => {
          const cleanS = s.replace(/margin\s*:\s*[^;]+;?/gi, "margin: 0;");
          return `<p style="${cleanS}"`;
        });
        // Remove checkbox spans rendered by customRenderer.checkbox to avoid double checkboxes
        inner = inner.replace(
          /<span style="[^"]*width: 12px; height: 12px;[^"]*">.*?<\/span>/gi,
          "",
        );

        let icon = "";
        if (item.task) {
          icon = item.checked
            ? `<section style="display: inline-block; width: 14px; height: 14px; line-height: 14px; text-align: center; border: 2px solid #000000; background-color: #10b981; color: #000000; font-size: 10px; font-weight: bold; margin-top: 4px; box-sizing: border-box;">√</section>`
            : `<section style="display: inline-block; width: 14px; height: 14px; border: 2px solid #000000; background-color: #ffffff; margin-top: 4px; box-sizing: border-box; overflow: hidden;"><br/></section>`;
        } else if (ordered) {
          const num = start + index;
          if (template.listNumberStyle === "badge") {
            icon = `<section style="display: inline-block; min-width: 20px; height: 20px; line-height: 20px; text-align: center; padding: 0 4px; background-color: ${template.themeColor}; color: #ffffff; border-radius: 4px; font-size: 12px; font-weight: 700; box-sizing: border-box;">${num}</section>`;
          } else if (template.listNumberStyle === "brutal") {
            icon = `<section style="display: inline-block; width: 20px; height: 20px; line-height: 20px; text-align: center; background-color: ${template.themeColor}; color: #000000; border: 2px solid #000000; font-size: 12px; font-weight: 900; box-shadow: 2px 2px 0px #000000; box-sizing: border-box; overflow: hidden;">${num}</section>`;
          } else {
            icon = `<section style="display: inline-block; color: ${template.themeColor}; font-weight: bold; font-family: sans-serif;">${num}.</section>`;
          }
        } else {
          icon = template.listIcon;
        }

        const iconWidth = template.listNumberStyle === "brutal" || template.listNumberStyle === "badge" ? 32 : 24;

        // Extremely robust float layout for WeChat Official Accounts
        return `<section style="display: block; clear: both; margin-bottom: 12px;">
        <section style="float: left; width: ${iconWidth}px; box-sizing: border-box;">
          <section style="text-align: left;">${icon}</section>
        </section>
        <section style="margin-left: ${iconWidth}px; box-sizing: border-box; overflow: hidden;">
          <section style="display: block; overflow: hidden;">
            ${inner}
          </section>
        </section>
        <section style="display: block; clear: both; height: 0; line-height: 0; font-size: 0; overflow: hidden;"></section>
      </section>`;
      })
      .join("");

    return `<section style="${bgFallback(template.listStyle)} padding: 0; margin: 20px 0 16px 0;">${itemsHtml}</section>`;
  };

  customRenderer.strong = function (token: Tokens.Strong) {
    const html = defaultRenderer.strong.call(this, token);
    return html.replace(/^<strong[^>]*>/i, `<strong style="${template.strongStyle}">`);
  };

  customRenderer.em = function (token: Tokens.Em) {
    const html = defaultRenderer.em.call(this, token);
    return html.replace(/^<em[^>]*>/i, `<em style="${template.emStyle}">`);
  };

  customRenderer.codespan = function (token: Tokens.Codespan) {
    const html = defaultRenderer.codespan.call(this, token);
    const inlineCodeStyle = `background-color: #f1f5f9; color: ${template.themeColor}; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.9em; margin: 0 2px;`;
    return html.replace(/^<code[^>]*>/i, `<code style="${inlineCodeStyle}">`);
  };

  customRenderer.code = function (token: Tokens.Code) {
    const rawCode = token.text;
    const lang = token.lang || undefined;
    // 预览用 class 高亮；复制/同步前由 inlineHighlightHtml 转内联色
    const highlightedCode = highlightCode(rawCode, lang);
    const langLabel = lang
      ? `<span style="float: right; font-size: 11px; color: #94a3b8; font-family: ui-sans-serif, system-ui, sans-serif; line-height: 12px;">${lang.replace(/[<>&"]/g, "")}</span>`
      : "";

    const macHeader = `<span data-preview-only="1" style="display: inline-block; vertical-align: middle;"><svg width="42" height="12" viewBox="0 0 42 12" xmlns="http://www.w3.org/2000/svg"><circle cx="6" cy="6" r="6" fill="#ff5f56"/><circle cx="21" cy="6" r="6" fill="#ffbd2e"/><circle cx="36" cy="6" r="6" fill="#27c93f"/></svg></span>${langLabel}`;
    const headerBg =
      template.codeHeaderStyle.match(/background-color:\s*([^;]+)/i)?.[1] || "#e2e8f0";
    const headerPadding = template.codeHeaderStyle.match(/padding:\s*([^;]+)/i)?.[1] || "8px 12px";
    const headerBorder = template.codeHeaderStyle.match(/border-bottom:\s*([^;]+)/i)?.[1] || "";
    const headerBorderStyle = headerBorder ? `border-bottom: ${headerBorder};` : "";
    return `<section style="${template.codeContainerStyle}"><section style="background-color: ${headerBg}; padding: ${headerPadding}; ${headerBorderStyle}">${macHeader}</section><section style="padding: 0; margin: 0;"><pre style="${template.codeBlockStyle}"><code class="hljs">${highlightedCode}</code></pre></section></section>`;
  };

  customRenderer.image = function (token: Tokens.Image) {
    const html = defaultRenderer.image.call(this, token);
    return html.replace(/^<img([^>]*)>/i, `<img$1 style="${imageStyle}" />`);
  };

  customRenderer.hr = function () {
    return `<hr style="${template.hrStyle}" />`;
  };

  customRenderer.link = function (token: Tokens.Link) {
    const html = defaultRenderer.link.call(this, token);
    return html.replace(/^<a([^>]*)>/i, `<a$1 style="${template.linkStyle}">`);
  };

  customRenderer.table = function (token: Tokens.Table) {
    const html = defaultRenderer.table.call(this, token);
    const tableStyle = ensureStyleValue(
      template.tableStyle,
      "background-color",
      template.backgroundColor,
    );
    return html.replace(
      /^<table[^>]*>/i,
      `<table cellpadding="0" cellspacing="0" border="0" style="${tableStyle}">`,
    );
  };

  customRenderer.tablerow = function (token: Tokens.TableRow) {
    return defaultRenderer.tablerow.call(this, token);
  };

  customRenderer.tablecell = function (token: Tokens.TableCell) {
    const html = defaultRenderer.tablecell.call(this, token);
    const isHeader = token.header;
    let style = isHeader ? template.thStyle : template.tdStyle;
    const fallbackCellBackground = isHeader
      ? getStyleValue(template.thStyle, "background-color") || template.backgroundColor
      : getStyleValue(template.tdStyle, "background-color") || template.backgroundColor;

    style = ensureStyleValue(style, "background-color", fallbackCellBackground);

    if (token.align) {
      style = style.trim().endsWith(";")
        ? `${style} text-align: ${token.align};`
        : `${style}; text-align: ${token.align};`;
    }

    const tag = isHeader ? "th" : "td";
    const bgColor = getStyleValue(style, "background-color") || template.backgroundColor;

    return html.replace(
      new RegExp(`^<${tag}[^>]*>`, "i"),
      `<${tag} bgcolor="${bgColor}" style="${style}">`,
    );
  };

  customRenderer.del = function (token: Tokens.Del) {
    const html = defaultRenderer.del.call(this, token);
    return html.replace(/^<del[^>]*>/i, `<del style="${template.delStyle}">`);
  };

  customRenderer.checkbox = function (token: Tokens.Checkbox) {
    return token.checked
      ? '<span style="display: inline-block; width: 12px; height: 12px; line-height: 12px; text-align: center; border: 1px solid #10b981; color: #10b981; font-size: 10px; font-weight: bold; margin-right: 4px;">x</span>'
      : '<span style="display: inline-block; width: 12px; height: 12px; border: 1px solid #9ca3af; margin-right: 4px;"></span>';
  };

  markedInstance.use({
    extensions: [
      {
        name: "highlight",
        level: "inline",
        start(src: string) {
          return src.indexOf("==");
        },
        tokenizer(src: string) {
          const match = /^==([^=]+)==/.exec(src);
          if (match) {
            const token = {
              type: "highlight",
              raw: match[0],
              text: match[1],
              tokens: [] as Tokens.Generic[],
            };
            this.lexer.inlineTokens(token.text, token.tokens);
            return token;
          }
        },
        renderer(token: Tokens.Generic) {
          return `<mark style="background-color: ${hexToRgba(template.themeColor, 0.5)}; color: inherit; padding: 0 2px;">${this.parser.parseInline(token.tokens!)}</mark>`;
        },
      },
      {
        name: "superscript",
        level: "inline",
        start(src: string) {
          return src.indexOf("^");
        },
        tokenizer(src: string) {
          const match = /^\^([^^]+)\^/.exec(src);
          if (match) {
            const token = {
              type: "superscript",
              raw: match[0],
              text: match[1],
              tokens: [] as Tokens.Generic[],
            };
            this.lexer.inlineTokens(token.text, token.tokens);
            return token;
          }
        },
        renderer(token: Tokens.Generic) {
          return `<sup>${this.parser.parseInline(token.tokens!)}</sup>`;
        },
      },
      {
        name: "subscript",
        level: "inline",
        start(src: string) {
          return src.indexOf("~");
        },
        tokenizer(src: string) {
          // Avoid conflict with strikethrough (~~)
          const match = /^~([^~\s][^~]*[^~\s])~/.exec(src);
          if (match) {
            const token = {
              type: "subscript",
              raw: match[0],
              text: match[1],
              tokens: [] as Tokens.Generic[],
            };
            this.lexer.inlineTokens(token.text, token.tokens);
            return token;
          }
        },
        renderer(token: Tokens.Generic) {
          return `<sub>${this.parser.parseInline(token.tokens!)}</sub>`;
        },
      },
    ],
  });

  const parseInnerMarkdown = (md: string) => {
    if (!md.trim()) return "";
    return markedInstance.parse(md, {
      renderer: customRenderer,
      breaks: true,
      gfm: true,
    }) as string;
  };

  // 趣味模块（信封/轮播/拉开/猜谜）先展开为 HTML，再进入正文渲染
  const expandedMarkdown = expandFunBlocks(
    markdownText,
    template.themeColor,
    parseInnerMarkdown,
  );

  const innerHtml = markedInstance.parse(expandedMarkdown, {
    renderer: customRenderer,
    breaks: true,
    gfm: true,
  }) as string;
  const articleContainerStyle = ensureStyleValue(
    ensureStyleValue(
      `${template.containerStyle} font-size: ${formatTweaks.fontSize}px; line-height: ${formatTweaks.lineHeight}; letter-spacing: ${formatTweaks.letterSpacing}px; color: ${template.baseStyle.color}; font-family: ${template.baseStyle.fontFamily}; word-wrap: break-word; word-break: break-all; box-sizing: border-box;`,
      "padding",
      `${formatTweaks.pagePaddingTop}px ${formatTweaks.pagePaddingRight}px ${formatTweaks.pagePaddingBottom}px ${formatTweaks.pagePaddingLeft}px`,
    ),
    "background-color",
    template.backgroundColor,
  );

  return `<section style="width: 100%; max-width: 100%; box-sizing: border-box; background-color: ${template.backgroundColor};"><section style="${articleContainerStyle}">${innerHtml}</section></section>`;
}
