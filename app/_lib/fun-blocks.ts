/**
 * 公众号可复制保留的结构模块（纯内联 HTML，无 JS）
 *
 * :::steps
 * 第一步说明
 * 第二步说明
 * :::
 *
 * :::timeline
 * 2024-01 | 立项启动
 * 2024-06 | 内测上线
 * :::
 *
 * :::tip / :::warning / :::success
 * 提示正文
 * :::
 *
 * :::chat
 * 左|小明|你好呀
 * 右|客服|您好，请问需要什么帮助？
 * :::
 *
 * :::intro
 * 一句话导读…
 * :::
 *
 * :::stats
 * 完成度|85
 * 满意度|92
 * :::
 */

export type ModuleKind =
  | "steps"
  | "timeline"
  | "tip"
  | "warning"
  | "success"
  | "chat"
  | "intro"
  | "stats";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "").trim();
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return `rgba(37, 99, 235, ${alpha})`;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function linesOf(body: string): string[] {
  return body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^[-*+]\s+/, "").replace(/^\d+\.\s+/, ""));
}

function inlineMdLite(text: string): string {
  // 轻量：**加粗**、*斜体*、`代码`
  let s = escapeHtml(text);
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*(.+?)\*/g, "<em>$1</em>");
  s = s.replace(
    /`(.+?)`/g,
    '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em;">$1</code>',
  );
  return s;
}

function renderSteps(body: string, color: string): string {
  const items = linesOf(body);
  if (!items.length) return "";
  const rows = items
    .map((text, i) => {
      const n = i + 1;
      const isLast = i === items.length - 1;
      return `<section style="display:block;clear:both;margin:0;padding:0 0 ${isLast ? "0" : "14px"} 0;box-sizing:border-box;">
  <section style="float:left;width:28px;box-sizing:border-box;">
    <section style="width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background-color:${color};color:#ffffff;font-size:12px;font-weight:800;">${n}</section>
    ${isLast ? "" : `<section style="width:2px;height:100%;min-height:12px;margin:4px auto 0;background-color:${hexToRgba(color, 0.25)};"></section>`}
  </section>
  <section style="margin-left:36px;padding-top:2px;box-sizing:border-box;color:#1f2937;font-size:15px;line-height:1.7;">
    ${inlineMdLite(text)}
  </section>
  <section style="display:block;clear:both;height:0;overflow:hidden;"></section>
</section>`;
    })
    .join("");
  return `<section style="margin:20px 0;padding:14px 12px;background-color:${hexToRgba(color, 0.06)};border-radius:10px;border:1px solid ${hexToRgba(color, 0.18)};box-sizing:border-box;">
  <section style="font-size:12px;font-weight:800;color:${color};margin-bottom:12px;letter-spacing:0.04em;">步骤</section>
  ${rows}
</section>`;
}

function renderTimeline(body: string, color: string): string {
  const items = linesOf(body)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length >= 2) {
        return { time: parts[0], text: parts.slice(1).join("|") };
      }
      return { time: "", text: line };
    })
    .filter((x) => x.text);
  if (!items.length) return "";

  const rows = items
    .map((item, i) => {
      const isLast = i === items.length - 1;
      return `<section style="display:block;clear:both;margin:0;padding:0 0 ${isLast ? "0" : "16px"} 0;box-sizing:border-box;">
  <section style="float:left;width:16px;box-sizing:border-box;position:relative;">
    <section style="width:10px;height:10px;margin:5px 0 0 3px;border-radius:50%;background-color:${color};border:2px solid #ffffff;box-shadow:0 0 0 1px ${color};"></section>
    ${isLast ? "" : `<section style="width:2px;margin:2px auto 0;min-height:28px;background-color:${hexToRgba(color, 0.25)};"></section>`}
  </section>
  <section style="margin-left:22px;box-sizing:border-box;">
    ${item.time ? `<section style="font-size:12px;font-weight:700;color:${color};margin-bottom:2px;">${escapeHtml(item.time)}</section>` : ""}
    <section style="font-size:14px;line-height:1.65;color:#374151;">${inlineMdLite(item.text)}</section>
  </section>
  <section style="display:block;clear:both;height:0;overflow:hidden;"></section>
</section>`;
    })
    .join("");

  return `<section style="margin:20px 0;padding:14px 12px;border-left:3px solid ${color};background-color:#fafafa;box-sizing:border-box;">
  <section style="font-size:12px;font-weight:800;color:${color};margin-bottom:12px;">时间线</section>
  ${rows}
</section>`;
}

function renderCallout(
  kind: "tip" | "warning" | "success",
  body: string,
  themeColor: string,
): string {
  const map = {
    tip: {
      label: "提示",
      icon: "💡",
      bg: hexToRgba(themeColor, 0.08),
      border: themeColor,
      title: themeColor,
    },
    warning: {
      label: "注意",
      icon: "⚠️",
      bg: "#fffbeb",
      border: "#f59e0b",
      title: "#b45309",
    },
    success: {
      label: "成功",
      icon: "✅",
      bg: "#ecfdf5",
      border: "#10b981",
      title: "#047857",
    },
  } as const;
  const c = map[kind];
  const text = linesOf(body).map(inlineMdLite).join("<br/>") || inlineMdLite(body);
  return `<section style="margin:18px 0;padding:12px 14px;background-color:${c.bg};border-left:4px solid ${c.border};border-radius:0 8px 8px 0;box-sizing:border-box;">
  <section style="font-size:12px;font-weight:800;color:${c.title};margin-bottom:6px;">${c.icon} ${c.label}</section>
  <section style="font-size:14px;line-height:1.75;color:#374151;">${text}</section>
</section>`;
}

function renderChat(body: string, color: string): string {
  const items = linesOf(body)
    .map((line) => {
      // 左|昵称|内容  或  右|昵称|内容
      const m = line.match(/^(左|右|left|right)\s*[|｜]\s*([^|｜]*)\s*[|｜]\s*(.+)$/i);
      if (m) {
        const side = /^(右|right)$/i.test(m[1]) ? "right" : "left";
        return { side, name: m[2].trim() || (side === "left" ? "对方" : "我"), text: m[3].trim() };
      }
      return { side: "left" as const, name: "对方", text: line };
    })
    .filter((x) => x.text);
  if (!items.length) return "";

  const rows = items
    .map((item) => {
      const isRight = item.side === "right";
      const bubbleBg = isRight ? color : "#f3f4f6";
      const bubbleColor = isRight ? "#ffffff" : "#1f2937";
      const align = isRight ? "right" : "left";
      return `<section style="margin:0 0 12px 0;text-align:${align};box-sizing:border-box;">
  <section style="font-size:11px;color:#9ca3af;margin-bottom:4px;padding:0 4px;">${escapeHtml(item.name)}</section>
  <section style="display:inline-block;max-width:85%;text-align:left;padding:10px 12px;border-radius:12px;background-color:${bubbleBg};color:${bubbleColor};font-size:14px;line-height:1.65;box-sizing:border-box;">
    ${inlineMdLite(item.text)}
  </section>
</section>`;
    })
    .join("");

  return `<section style="margin:20px 0;padding:12px;background-color:#fafafa;border-radius:12px;border:1px solid #e5e7eb;box-sizing:border-box;">
  <section style="font-size:12px;font-weight:800;color:${color};margin-bottom:10px;">对话</section>
  ${rows}
</section>`;
}

function renderIntro(body: string, color: string): string {
  const text = linesOf(body).map(inlineMdLite).join("<br/>") || inlineMdLite(body.trim());
  return `<section style="margin:18px 0;padding:16px 14px;background:linear-gradient(135deg,${hexToRgba(color, 0.12)},${hexToRgba(color, 0.04)});border:1px solid ${hexToRgba(color, 0.25)};border-radius:12px;box-sizing:border-box;">
  <section style="font-size:11px;font-weight:800;color:${color};letter-spacing:0.12em;margin-bottom:8px;">导读</section>
  <section style="font-size:15px;line-height:1.8;color:#1f2937;font-weight:500;">${text}</section>
</section>`;
}

function renderStats(body: string, color: string): string {
  const items = linesOf(body)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length >= 2) {
        const label = parts[0];
        const num = Number.parseFloat(parts[1].replace("%", ""));
        const value = Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;
        return { label, value, raw: parts[1] };
      }
      return null;
    })
    .filter(Boolean) as { label: string; value: number; raw: string }[];

  if (!items.length) return "";

  const rows = items
    .map((item) => {
      return `<section style="margin:0 0 12px 0;box-sizing:border-box;">
  <section style="display:block;margin-bottom:4px;">
    <section style="display:inline-block;font-size:13px;color:#374151;font-weight:600;">${escapeHtml(item.label)}</section>
    <section style="display:inline-block;float:right;font-size:13px;color:${color};font-weight:800;">${escapeHtml(item.raw.includes("%") ? item.raw : `${item.value}%`)}</section>
  </section>
  <section style="display:block;clear:both;height:8px;background-color:#e5e7eb;border-radius:999px;overflow:hidden;">
    <section style="display:block;height:8px;width:${item.value}%;background-color:${color};border-radius:999px;"></section>
  </section>
</section>`;
    })
    .join("");

  return `<section style="margin:20px 0;padding:14px 12px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:10px;box-sizing:border-box;">
  <section style="font-size:12px;font-weight:800;color:${color};margin-bottom:12px;">数据</section>
  ${rows}
</section>`;
}

function normalizeType(type: string): ModuleKind | null {
  const t = type.toLowerCase();
  if (t === "steps" || t === "step" || t === "步骤") return "steps";
  if (t === "timeline" || t === "time" || t === "时间线") return "timeline";
  if (t === "tip" || t === "info" || t === "提示") return "tip";
  if (t === "warning" || t === "warn" || t === "注意" || t === "警告") return "warning";
  if (t === "success" || t === "ok" || t === "成功") return "success";
  if (t === "chat" || t === "dialog" || t === "对话" || t === "气泡") return "chat";
  if (t === "intro" || t === "lead" || t === "导读" || t === "摘要") return "intro";
  if (t === "stats" || t === "stat" || t === "数据" || t === "进度") return "stats";
  return null;
}

const BLOCK_RE = /^:::(\w+)([^\n]*)\n([\s\S]*?)^:::\s*$/gm;

/**
 * 展开结构模块为内联 HTML（预览 / 复制 / 同步共用，保证所见即所得）
 */
export function expandFunBlocks(
  markdown: string,
  themeColor: string,
  _parseMd: (md: string) => string,
): string {
  const color = themeColor || "#2563eb";
  const re = new RegExp(BLOCK_RE.source, BLOCK_RE.flags);

  return markdown.replace(re, (full, typeRaw: string, _meta: string, bodyRaw: string) => {
    const kind = normalizeType(typeRaw);
    const body = (bodyRaw || "").trim();
    if (!kind) return full;

    let html = "";
    if (kind === "steps") html = renderSteps(body, color);
    else if (kind === "timeline") html = renderTimeline(body, color);
    else if (kind === "tip" || kind === "warning" || kind === "success") {
      html = renderCallout(kind, body, color);
    } else if (kind === "chat") html = renderChat(body, color);
    else if (kind === "intro") html = renderIntro(body, color);
    else if (kind === "stats") html = renderStats(body, color);

    return html ? `\n\n${html}\n\n` : full;
  });
}

export const MODULE_SNIPPETS = {
  steps: `:::steps
明确目标和受众
列出大纲与要点
润色排版并检查预览
:::
`,
  timeline: `:::timeline
周一 | 选题与资料收集
周三 | 完成初稿
周五 | 排版并同步草稿箱
:::
`,
  tip: `:::tip
这里写一条实用提示，复制到公众号后样式会保留。
:::
`,
  warning: `:::warning
注意：敏感信息请脱敏后再发布。
:::
`,
  success: `:::success
检查完成，可以同步到草稿箱了。
:::
`,
  chat: `:::chat
左|读者|这个工具怎么用？
右|编辑|写好 Markdown，选皮肤，再点复制或同步草稿。
:::
`,
  intro: `:::intro
本文用 3 分钟讲清：如何用结构模块让公众号排版更清晰、更好读。
:::
`,
  stats: `:::stats
完成度|85
满意度|92
复用率|70
:::
`,
} as const;

export type ModuleSnippetKey = keyof typeof MODULE_SNIPPETS;

/** @deprecated 使用 MODULE_SNIPPETS */
export const FUN_BLOCK_SNIPPETS = MODULE_SNIPPETS;
