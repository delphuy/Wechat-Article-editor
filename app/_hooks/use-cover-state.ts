"use client";

import { useCallback, useEffect, useState } from "react";
import { applyPresetToConfig } from "../_lib/cover/presets";
import {
  type CoverConfig,
  type CoverDeco,
  type CoverRatio,
  createDefaultCoverConfig,
} from "../_lib/cover/types";
import { uiStorageKeys } from "../_lib/formatter-constants";

function isCoverConfig(value: unknown): value is CoverConfig {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<CoverConfig>;
  return (
    v.version === 1 &&
    typeof v.schemeId === "string" &&
    typeof v.ratio === "string" &&
    typeof v.deco === "string" &&
    v.content != null &&
    v.visibility != null &&
    v.typography != null
  );
}

function loadCoverConfig(): CoverConfig {
  if (typeof window === "undefined") return createDefaultCoverConfig();
  try {
    const raw = localStorage.getItem(uiStorageKeys.coverConfig);
    if (!raw) return createDefaultCoverConfig();
    const parsed = JSON.parse(raw) as unknown;
    if (!isCoverConfig(parsed)) return createDefaultCoverConfig();
    return {
      ...createDefaultCoverConfig(),
      ...parsed,
      content: { ...createDefaultCoverConfig().content, ...parsed.content },
      visibility: {
        ...createDefaultCoverConfig().visibility,
        ...parsed.visibility,
      },
      typography: {
        ...createDefaultCoverConfig().typography,
        ...parsed.typography,
      },
    };
  } catch {
    return createDefaultCoverConfig();
  }
}

function persistCoverConfig(config: CoverConfig) {
  try {
    localStorage.setItem(uiStorageKeys.coverConfig, JSON.stringify(config));
  } catch {
    // quota / private mode — ignore
  }
}

export function useCoverState() {
  const [config, setConfigState] = useState<CoverConfig>(createDefaultCoverConfig);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setConfigState(loadCoverConfig());
    setHydrated(true);
  }, []);

  const setConfig = useCallback((value: CoverConfig | ((prev: CoverConfig) => CoverConfig)) => {
    setConfigState((prev) => {
      const next =
        typeof value === "function"
          ? value(prev)
          : { ...value, updatedAt: Date.now() };
      const stamped = { ...next, updatedAt: Date.now() };
      persistCoverConfig(stamped);
      return stamped;
    });
  }, []);

  const setField = useCallback(
    <K extends keyof CoverConfig>(key: K, value: CoverConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }));
    },
    [setConfig],
  );

  const setContentField = useCallback(
    (key: keyof CoverConfig["content"], value: string) => {
      setConfig((prev) => ({
        ...prev,
        content: { ...prev.content, [key]: value },
      }));
    },
    [setConfig],
  );

  const setVisibilityField = useCallback(
    (key: keyof CoverConfig["visibility"], value: boolean) => {
      setConfig((prev) => ({
        ...prev,
        visibility: { ...prev.visibility, [key]: value },
      }));
    },
    [setConfig],
  );

  const setTypographyField = useCallback(
    (key: keyof CoverConfig["typography"], value: number) => {
      setConfig((prev) => ({
        ...prev,
        typography: { ...prev.typography, [key]: value },
      }));
    },
    [setConfig],
  );

  const setRatio = useCallback(
    (ratio: CoverRatio) => setField("ratio", ratio),
    [setField],
  );

  const setDeco = useCallback(
    (deco: CoverDeco) => setField("deco", deco),
    [setField],
  );

  const setSchemeId = useCallback(
    (schemeId: string) => setField("schemeId", schemeId),
    [setField],
  );

  const setFontKey = useCallback(
    (fontKey: CoverConfig["fontKey"]) => setField("fontKey", fontKey),
    [setField],
  );

  const setBackgroundImage = useCallback(
    (backgroundImage: string | undefined) => setField("backgroundImage", backgroundImage),
    [setField],
  );

  const setCustomBg = useCallback(
    (customBg: string | undefined) => setField("customBg", customBg),
    [setField],
  );

  const applyPreset = useCallback(
    (presetId: string, options?: { keepContent?: boolean }) => {
      setConfig((prev) => applyPresetToConfig(prev, presetId, options ?? { keepContent: true }));
    },
    [setConfig],
  );

  const setLastExport = useCallback(
    (dataUrl: string | undefined) => {
      setConfig((prev) => ({ ...prev, lastExportDataUrl: dataUrl }));
    },
    [setConfig],
  );

  const reset = useCallback(() => {
    const next = createDefaultCoverConfig();
    setConfigState(next);
    persistCoverConfig(next);
  }, []);

  /** 进入封面工作台时：标题为空则用文章标题预填 */
  const ensureTitleFromArticle = useCallback(
    (articleTitle: string) => {
      if (!articleTitle.trim()) return;
      setConfig((prev) => {
        if (prev.content.title.trim() && prev.content.title !== "封面标题") {
          return prev;
        }
        return {
          ...prev,
          content: { ...prev.content, title: articleTitle.trim() },
        };
      });
    },
    [setConfig],
  );

  return {
    config,
    hydrated,
    setConfig,
    setField,
    setContentField,
    setVisibilityField,
    setTypographyField,
    setRatio,
    setDeco,
    setSchemeId,
    setFontKey,
    setBackgroundImage,
    setCustomBg,
    applyPreset,
    setLastExport,
    reset,
    ensureTitleFromArticle,
  };
}

export type CoverState = ReturnType<typeof useCoverState>;
