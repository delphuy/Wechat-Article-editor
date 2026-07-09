import { describe, expect, it } from "vitest";
import { escapeHtml, highlightCode, inlineHighlightHtml } from "./code-highlight";

describe("highlightCode", () => {
  it("highlights javascript keywords with hljs classes", () => {
    const out = highlightCode("const x = 1;", "javascript");
    expect(out).toContain("hljs-");
    expect(out).toMatch(/const|hljs-keyword/);
    expect(out).not.toContain("<script");
  });

  it("escapes only when over 200 lines", () => {
    const lines = Array.from({ length: 201 }, (_, i) => `const a${i} = ${i} < 9;`).join("\n");
    const out = highlightCode(lines, "javascript");
    // 超长只 escape，不应含 hljs class
    expect(out).not.toContain("hljs-");
    expect(out).toContain("&lt;");
    expect(out).toContain("const a0");
  });

  it("escapes HTML special chars when highlighting fails path via escapeHtml", () => {
    expect(escapeHtml("<a>&")).toBe("&lt;a&gt;&amp;");
  });
});

describe("inlineHighlightHtml", () => {
  it("converts hljs class spans to inline color styles", () => {
    const html =
      '<pre><code><span class="hljs-keyword">const</span> <span class="hljs-string">"hi"</span></code></pre>';
    const out = inlineHighlightHtml(html);
    expect(out).toContain('style="color:');
    expect(out).toContain("const");
    expect(out).not.toContain("hljs-keyword");
    expect(out).not.toContain("hljs-string");
  });

  it("handles multi-class hljs tokens", () => {
    const html = '<span class="hljs-title function_">foo</span>';
    const out = inlineHighlightHtml(html);
    expect(out).toMatch(/style="color:\s*#[0-9a-fA-F]{3,8}"/);
    expect(out).toContain("foo");
    expect(out).not.toContain("hljs-title");
  });
});
