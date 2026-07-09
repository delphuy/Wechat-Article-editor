"use client";

import { useCallback } from "react";
import type React from "react";
import { htmlToMarkdown } from "../_lib/paste/html-to-markdown";
import type { ShowToast } from "./use-toast";

export type UseSmartPasteParams = {
  enabled: boolean;
  /** 入库并返回 markdown 片段，如 `![图片](#img-...)` */
  ingestImageFile: (file: File, alt?: string) => Promise<string>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  showToast: ShowToast;
};

function insertAtSelection(
  textarea: HTMLTextAreaElement | null,
  setInputText: React.Dispatch<React.SetStateAction<string>>,
  snippet: string,
) {
  const scrollTop = textarea?.scrollTop ?? 0;
  const start = textarea?.selectionStart ?? 0;
  const end = textarea?.selectionEnd ?? start;

  setInputText((prev) => prev.substring(0, start) + snippet + prev.substring(end));

  setTimeout(() => {
    const el = textarea;
    if (!el) return;
    el.focus();
    el.scrollTop = scrollTop;
    el.setSelectionRange(start + snippet.length, start + snippet.length);
  }, 0);
}

/** ClipboardEvent 类型无 shiftKey；浏览器在 paste 时通常仍会带上修饰键状态 */
function isShiftHeld(e: React.ClipboardEvent): boolean {
  const ne = e.nativeEvent as ClipboardEvent & {
    shiftKey?: boolean;
    getModifierState?: (key: string) => boolean;
  };
  if (typeof ne.shiftKey === "boolean") return ne.shiftKey;
  if (typeof ne.getModifierState === "function") return ne.getModifierState("Shift");
  return false;
}

/**
 * 智能粘贴：
 * 1. 剪贴板含图片 → 入库并插入短链
 * 2. 关闭 / Shift → 不拦截（走浏览器默认）
 * 3. 富 HTML → 转 Markdown 后插入
 */
export function useSmartPaste({
  enabled,
  ingestImageFile,
  inputRef,
  setInputText,
  showToast,
}: UseSmartPasteParams) {
  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const { clipboardData } = e;
      if (!clipboardData) return;

      // 1) 图片优先（无论智能粘贴开关）
      const imageItems = Array.from(clipboardData.items).filter((item) =>
        item.type.startsWith("image/"),
      );
      if (imageItems.length > 0) {
        e.preventDefault();
        const parts: string[] = [];
        for (const item of imageItems) {
          const file = item.getAsFile();
          if (!file) continue;
          try {
            const md = await ingestImageFile(file, "图片");
            parts.push(md.trim());
          } catch {
            // ingestImageFile 调用方已 toast
          }
        }
        if (parts.length === 0) return;
        const joined = parts.join("\n");
        const snippet = joined.includes("\n") ? `\n${joined}\n` : `\n${joined}\n`;
        insertAtSelection(inputRef.current, setInputText, snippet);
        showToast(`已插入 ${parts.length} 张图片`);
        return;
      }

      // 2) 关闭或 Shift → 默认粘贴
      if (!enabled || isShiftHeld(e)) return;

      // 3) 富 HTML → Markdown
      const html = clipboardData.getData("text/html");
      const plain = clipboardData.getData("text/plain");
      const looksRich =
        Boolean(html) &&
        /<[a-z][\s\S]*>/i.test(html) &&
        html.length > plain.length * 0.5;

      if (!looksRich) return;

      e.preventDefault();
      const md = htmlToMarkdown(html);
      if (!md) {
        // 转换结果为空时回退 plain
        if (plain) {
          insertAtSelection(inputRef.current, setInputText, plain);
        }
        return;
      }
      insertAtSelection(inputRef.current, setInputText, md);
      showToast("已从富文本转换为 Markdown");
    },
    [enabled, ingestImageFile, inputRef, setInputText, showToast],
  );

  return handlePaste;
}
