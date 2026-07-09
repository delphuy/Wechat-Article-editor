import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";

const MAX_HIGHLIGHT_LINES = 200;

/** 复制/同步用 token 颜色（One Dark 风格，适配微信内联） */
const TOKEN_COLORS: Record<string, string> = {
  keyword: "#c678dd",
  string: "#98c379",
  number: "#d19a66",
  comment: "#7f848e",
  title: "#61afef",
  built_in: "#e6c07b",
  literal: "#56b6c2",
  type: "#e5c07b",
  attr: "#d19a66",
  name: "#e06c75",
  params: "#abb2bf",
  meta: "#61afef",
  section: "#e06c75",
  tag: "#e06c75",
  attribute: "#d19a66",
  variable: "#e06c75",
  "template-variable": "#e06c75",
  "template-tag": "#c678dd",
  selector: "#e06c75",
  addition: "#98c379",
  deletion: "#e06c75",
  symbol: "#56b6c2",
  bullet: "#61afef",
  link: "#61afef",
  emphasis: "#c678dd",
  strong: "#e5c07b",
  quote: "#7f848e",
  code: "#98c379",
  formula: "#c678dd",
  regexp: "#56b6c2",
  operator: "#56b6c2",
  punctuation: "#abb2bf",
  property: "#e06c75",
  subst: "#abb2bf",
};

let registered = false;

function ensureHljs() {
  if (registered) return;

  const langs: Array<[string, typeof javascript]> = [
    ["javascript", javascript],
    ["typescript", typescript],
    ["python", python],
    ["xml", xml],
    ["html", xml],
    ["json", json],
    ["bash", bash],
    ["shell", bash],
    ["css", css],
    ["go", go],
    ["java", java],
    ["markdown", markdown],
  ];

  for (const [name, lang] of langs) {
    hljs.registerLanguage(name, lang);
  }

  registered = true;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** 常见别名 → hljs 语言 id */
function normalizeLang(lang?: string): string | undefined {
  if (!lang) return undefined;
  const key = lang.trim().toLowerCase();
  const aliases: Record<string, string> = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    py: "python",
    sh: "bash",
    zsh: "bash",
    shell: "bash",
    yml: "yaml",
    md: "markdown",
    htm: "html",
  };
  return aliases[key] || key;
}

/**
 * 预览用：返回带 `hljs-*` class 的 HTML（内容已转义）。
 * 超过 200 行只做 escape，避免 span 膨胀。
 */
export function highlightCode(code: string, lang?: string): string {
  ensureHljs();

  const lineCount = code === "" ? 0 : code.split("\n").length;
  if (lineCount > MAX_HIGHLIGHT_LINES) {
    return escapeHtml(code);
  }

  try {
    const normalized = normalizeLang(lang);
    if (normalized && hljs.getLanguage(normalized)) {
      return hljs.highlight(code, { language: normalized, ignoreIllegals: true }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

/**
 * 复制/同步前：把 `class="hljs-token"` 转成内联 `style="color:..."`.
 * 兼容 `class="hljs-title function_"` 等多 class 写法。
 */
export function inlineHighlightHtml(html: string): string {
  return html.replace(/<span\s+class="([^"]*)"/gi, (full, classList: string) => {
    const tokens = classList
      .split(/\s+/)
      .map((c) => c.trim())
      .filter((c) => c.startsWith("hljs-"))
      .map((c) => c.slice("hljs-".length));

    if (tokens.length === 0) return full;

    const color =
      tokens.map((t) => TOKEN_COLORS[t]).find(Boolean) || TOKEN_COLORS[tokens[0]] || "#abb2bf";

    return `<span style="color: ${color}"`;
  });
}
