import TurndownService from "turndown";

/**
 * 将剪贴板/外部 HTML 转为 Markdown。
 * 先剥离 script/style 与 on* 事件属性，再经 Turndown 转换。
 */
export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return "";

  const cleaned = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, "");

  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
  });

  return td.turndown(cleaned).trim();
}
