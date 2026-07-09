import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "./html-to-markdown";

describe("htmlToMarkdown", () => {
  it("converts headings and paragraphs", () => {
    const html = "<h1>标题</h1><p>你好 <strong>世界</strong></p>";
    const md = htmlToMarkdown(html);
    expect(md).toContain("# 标题");
    expect(md).toContain("**世界**");
  });

  it("converts lists and links", () => {
    const html = '<ul><li>a</li><li><a href="https://x.com">x</a></li></ul>';
    const md = htmlToMarkdown(html);
    expect(md).toMatch(/-\s+a/);
    expect(md).toContain("[x](https://x.com)");
  });

  it("strips scripts", () => {
    const html = "<p>ok</p><script>alert(1)</script>";
    const md = htmlToMarkdown(html);
    expect(md).toContain("ok");
    expect(md).not.toContain("alert");
  });
});
