import { useCallback } from "react";
import type React from "react";

type ToastType = "success" | "error";

type UseMarkdownToolsParams = {
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  /** 旧路径：会话内 base64 计数；有 ingestImageFile 时可不依赖 */
  imageCounterRef: React.MutableRefObject<number>;
  setImageMap: React.Dispatch<React.SetStateAction<Map<string, string>>>;
  imageUrl: string;
  imageDesc: string;
  setImageUrl: React.Dispatch<React.SetStateAction<string>>;
  setImageDesc: React.Dispatch<React.SetStateAction<string>>;
  setShowImageModal: React.Dispatch<React.SetStateAction<boolean>>;
  /**
   * 新路径：入库并返回 markdown 短链片段，如 `![alt](#img-...)`
   * 或带换行的片段；失败时应 throw（调用方可 toast）
   */
  ingestImageFile?: (file: File, alt?: string) => Promise<string>;
  showToast?: (msg: string, type?: ToastType) => void;
};

function insertAtSelection(
  textarea: HTMLTextAreaElement | null,
  setInputText: React.Dispatch<React.SetStateAction<string>>,
  start: number,
  end: number,
  scrollTop: number,
  snippet: string,
) {
  setInputText((prev) => prev.substring(0, start) + snippet + prev.substring(end));

  setTimeout(() => {
    const el = textarea ?? null;
    if (!el) return;
    el.focus();
    el.scrollTop = scrollTop;
    el.setSelectionRange(start + snippet.length, start + snippet.length);
  }, 0);
}

export function useMarkdownTools({
  inputText,
  setInputText,
  inputRef,
  fileInputRef,
  imageCounterRef,
  setImageMap,
  imageUrl,
  imageDesc,
  setImageUrl,
  setImageDesc,
  setShowImageModal,
  ingestImageFile,
  showToast,
}: UseMarkdownToolsParams) {
  const insertMarkdown = useCallback(
    (prefix: string, suffix: string = prefix, placeholder: string = "") => {
      const textarea = inputRef.current;
      if (!textarea) return;

      const scrollTop = textarea.scrollTop;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = inputText.substring(start, end);
      const textToInsert = selectedText || placeholder;
      const newText =
        inputText.substring(0, start) + prefix + textToInsert + suffix + inputText.substring(end);

      setInputText(newText);

      setTimeout(() => {
        textarea.focus();
        textarea.scrollTop = scrollTop;
        const newCursorPos = start + prefix.length + textToInsert.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    },
    [inputRef, inputText, setInputText],
  );

  const insertHeading = useCallback(
    (level: number) => {
      const textarea = inputRef.current;
      if (!textarea) return;

      const scrollTop = textarea.scrollTop;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = inputText.substring(start, end);
      const prefix = "#".repeat(level) + " ";
      const textToInsert = selectedText || "标题";
      const newText =
        inputText.substring(0, start) + prefix + textToInsert + inputText.substring(end);

      setInputText(newText);

      setTimeout(() => {
        textarea.focus();
        textarea.scrollTop = scrollTop;
        textarea.setSelectionRange(
          start + prefix.length,
          start + prefix.length + textToInsert.length,
        );
      }, 0);
    },
    [inputRef, inputText, setInputText],
  );

  const insertList = useCallback(
    (type: "ul" | "ol" | "tl") => {
      const textarea = inputRef.current;
      if (!textarea) return;

      const scrollTop = textarea.scrollTop;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = inputText.substring(start, end);
      let prefix = "";
      if (type === "ul") prefix = "- ";
      else if (type === "ol") prefix = "1. ";
      else if (type === "tl") prefix = "- [ ] ";

      const textToInsert = selectedText || "列表项";
      const newText =
        inputText.substring(0, start) + prefix + textToInsert + inputText.substring(end);

      setInputText(newText);

      setTimeout(() => {
        textarea.focus();
        textarea.scrollTop = scrollTop;
        textarea.setSelectionRange(
          start + prefix.length,
          start + prefix.length + textToInsert.length,
        );
      }, 0);
    },
    [inputRef, inputText, setInputText],
  );

  const insertTable = useCallback(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    const scrollTop = textarea.scrollTop;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const tableTemplate = "\n| 标题 | 标题 |\n| --- | --- |\n| 内容 | 内容 |\n";
    const newText = inputText.substring(0, start) + tableTemplate + inputText.substring(end);
    setInputText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.scrollTop = scrollTop;
      // Select the first "标题"
      textarea.setSelectionRange(start + 3, start + 5);
    }, 0);
  }, [inputRef, inputText, setInputText]);

  const insertHighlight = useCallback(() => {
    insertMarkdown("==", "==", "高亮文字");
  }, [insertMarkdown]);

  const insertSuperscript = useCallback(() => {
    insertMarkdown("^", "^", "上标");
  }, [insertMarkdown]);

  const insertSubscript = useCallback(() => {
    insertMarkdown("~", "~", "下标");
  }, [insertMarkdown]);

  const insertCodeBlock = useCallback(() => {
    const textarea = inputRef.current;
    if (!textarea) return;

    const scrollTop = textarea.scrollTop;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = inputText.substring(start, end);
    const codeBlock = "```javascript\n" + (selectedText || "代码") + "\n```";
    const newText = inputText.substring(0, start) + codeBlock + inputText.substring(end);

    setInputText(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.scrollTop = scrollTop;
      const newCursorPos = start + 14 + (selectedText || "代码").length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  }, [inputRef, inputText, setInputText]);

  const insertLink = useCallback(() => {
    const textarea = inputRef.current;
    if (!textarea) return;

    const scrollTop = textarea.scrollTop;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = inputText.substring(start, end);
    const linkText = selectedText || "链接文字";
    const linkMarkdown = `[${linkText}](url)`;
    const newText = inputText.substring(0, start) + linkMarkdown + inputText.substring(end);

    setInputText(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.scrollTop = scrollTop;
      const urlStart = start + linkText.length + 3;
      textarea.setSelectionRange(urlStart, urlStart + 3);
    }, 0);
  }, [inputRef, inputText, setInputText]);

  const insertImage = useCallback(() => {
    setImageUrl("");
    setImageDesc("");
    setShowImageModal(true);
  }, [setImageDesc, setImageUrl, setShowImageModal]);

  const handleLocalImage = useCallback(() => {
    fileInputRef.current?.click();
  }, [fileInputRef]);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;

      const textarea = inputRef.current;
      const scrollTop = textarea?.scrollTop ?? 0;
      const start = textarea?.selectionStart ?? 0;
      const end = textarea?.selectionEnd ?? start;
      const desc = imageDesc || "图片";

      if (ingestImageFile) {
        try {
          const imageMarkdown = await ingestImageFile(file, desc);
          insertAtSelection(inputRef.current, setInputText, start, end, scrollTop, imageMarkdown);
          setShowImageModal(false);
        } catch {
          // 调用方（page.ingestImageFile）已负责 toast
        }
        return;
      }

      // 旧路径：FileReader → base64 imageMap
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        const imageId = `img-${++imageCounterRef.current}`;

        setImageMap((prev) => {
          const newMap = new Map(prev);
          newMap.set(imageId, base64);
          return newMap;
        });

        const imageMarkdown = `![${desc}](#${imageId})`;
        insertAtSelection(inputRef.current, setInputText, start, end, scrollTop, imageMarkdown);
        setShowImageModal(false);
      };
      reader.onerror = () => {
        showToast?.("图片读取失败", "error");
      };
      reader.readAsDataURL(file);
    },
    [
      imageCounterRef,
      imageDesc,
      ingestImageFile,
      inputRef,
      setImageMap,
      setInputText,
      setShowImageModal,
      showToast,
    ],
  );

  const handleOnlineImage = useCallback(() => {
    if (!imageUrl.trim()) return;

    const textarea = inputRef.current;
    if (!textarea) return;

    const scrollTop = textarea.scrollTop;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const desc = imageDesc || "图片";
    const imageMarkdown = `![${desc}](${imageUrl.trim()})`;
    const newText = inputText.substring(0, start) + imageMarkdown + inputText.substring(end);

    setInputText(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.scrollTop = scrollTop;
      textarea.setSelectionRange(start + imageMarkdown.length, start + imageMarkdown.length);
    }, 0);

    setShowImageModal(false);
  }, [imageDesc, imageUrl, inputRef, inputText, setInputText, setShowImageModal]);

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf("image") === -1) continue;

        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;

        const textarea = inputRef.current;
        const scrollTop = textarea?.scrollTop ?? 0;
        const start = textarea?.selectionStart ?? 0;
        const end = textarea?.selectionEnd ?? start;

        if (ingestImageFile) {
          try {
            const snippet = await ingestImageFile(file, "图片");
            const imageMarkdown = snippet.includes("\n") ? snippet : `\n${snippet}\n`;
            insertAtSelection(inputRef.current, setInputText, start, end, scrollTop, imageMarkdown);
          } catch {
            // 调用方（page.ingestImageFile）已负责 toast
          }
          break;
        }

        // 旧路径：FileReader → base64 imageMap
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          const imageId = `img-${++imageCounterRef.current}`;

          setImageMap((prev) => {
            const newMap = new Map(prev);
            newMap.set(imageId, base64);
            return newMap;
          });

          const imageMarkdown = `\n![图片](#${imageId})\n`;
          insertAtSelection(inputRef.current, setInputText, start, end, scrollTop, imageMarkdown);
        };
        reader.onerror = () => {
          showToast?.("图片读取失败", "error");
        };
        reader.readAsDataURL(file);
        break;
      }
    },
    [imageCounterRef, ingestImageFile, inputRef, setImageMap, setInputText, showToast],
  );

  return {
    insertMarkdown,
    insertHeading,
    insertList,
    insertTable,
    insertHighlight,
    insertSuperscript,
    insertSubscript,
    insertCodeBlock,
    insertLink,
    insertImage,
    handleLocalImage,
    handleFileChange,
    handleOnlineImage,
    handlePaste,
  };
}
