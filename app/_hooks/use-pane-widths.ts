"use client";

import { useCallback, useEffect, useState } from "react";
import { uiStorageKeys } from "../_lib/formatter-constants";

export type PaneWidths = {
  editor: number;
  preview: number;
  settings: number;
};

export const DEFAULT_PANE_WIDTHS: PaneWidths = {
  editor: 420,
  preview: 440,
  settings: 320,
};

export const MIN_PANE_WIDTHS: PaneWidths = {
  editor: 280,
  preview: 280,
  settings: 260,
};

export const MAX_PANE_WIDTHS: PaneWidths = {
  editor: 960,
  preview: 960,
  settings: 520,
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(n)));
}

function parseWidths(raw: string | null): PaneWidths | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PaneWidths>;
    if (
      typeof parsed.editor !== "number" ||
      typeof parsed.preview !== "number" ||
      typeof parsed.settings !== "number"
    ) {
      return null;
    }
    return {
      editor: clamp(parsed.editor, MIN_PANE_WIDTHS.editor, MAX_PANE_WIDTHS.editor),
      preview: clamp(parsed.preview, MIN_PANE_WIDTHS.preview, MAX_PANE_WIDTHS.preview),
      settings: clamp(parsed.settings, MIN_PANE_WIDTHS.settings, MAX_PANE_WIDTHS.settings),
    };
  } catch {
    return null;
  }
}

function persist(widths: PaneWidths) {
  try {
    localStorage.setItem(uiStorageKeys.paneWidths, JSON.stringify(widths));
  } catch {
    // quota / private mode
  }
}

/**
 * 桌面端三栏（编辑 / 预览 / 设置）像素宽度，拖拽后写入 localStorage。
 */
export function usePaneWidths() {
  const [widths, setWidths] = useState<PaneWidths>(DEFAULT_PANE_WIDTHS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = parseWidths(localStorage.getItem(uiStorageKeys.paneWidths));
    if (saved) setWidths(saved);
    setHydrated(true);
  }, []);

  const commit = useCallback((next: PaneWidths) => {
    setWidths(next);
    persist(next);
  }, []);

  /** 编辑区与预览区之间：dx>0 编辑变宽、预览变窄 */
  const resizeEditorPreview = useCallback(
    (dx: number) => {
      if (dx === 0) return;
      setWidths((prev) => {
        let editor = prev.editor + dx;
        let preview = prev.preview - dx;

        if (editor < MIN_PANE_WIDTHS.editor) {
          const overflow = MIN_PANE_WIDTHS.editor - editor;
          editor = MIN_PANE_WIDTHS.editor;
          preview -= overflow;
        }
        if (preview < MIN_PANE_WIDTHS.preview) {
          const overflow = MIN_PANE_WIDTHS.preview - preview;
          preview = MIN_PANE_WIDTHS.preview;
          editor -= overflow;
        }
        editor = clamp(editor, MIN_PANE_WIDTHS.editor, MAX_PANE_WIDTHS.editor);
        preview = clamp(preview, MIN_PANE_WIDTHS.preview, MAX_PANE_WIDTHS.preview);

        const next = { ...prev, editor, preview };
        persist(next);
        return next;
      });
    },
    [],
  );

  /** 预览区与设置区之间：dx>0 预览变宽、设置变窄 */
  const resizePreviewSettings = useCallback((dx: number) => {
    if (dx === 0) return;
    setWidths((prev) => {
      let preview = prev.preview + dx;
      let settings = prev.settings - dx;

      if (preview < MIN_PANE_WIDTHS.preview) {
        const overflow = MIN_PANE_WIDTHS.preview - preview;
        preview = MIN_PANE_WIDTHS.preview;
        settings -= overflow;
      }
      if (settings < MIN_PANE_WIDTHS.settings) {
        const overflow = MIN_PANE_WIDTHS.settings - settings;
        settings = MIN_PANE_WIDTHS.settings;
        preview -= overflow;
      }
      preview = clamp(preview, MIN_PANE_WIDTHS.preview, MAX_PANE_WIDTHS.preview);
      settings = clamp(settings, MIN_PANE_WIDTHS.settings, MAX_PANE_WIDTHS.settings);

      const next = { ...prev, preview, settings };
      persist(next);
      return next;
    });
  }, []);

  const resetWidths = useCallback(() => {
    commit(DEFAULT_PANE_WIDTHS);
  }, [commit]);

  return {
    widths,
    hydrated,
    resizeEditorPreview,
    resizePreviewSettings,
    resetWidths,
  };
}
