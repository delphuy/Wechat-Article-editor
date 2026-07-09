import { useCallback, useEffect, useState } from "react";
import { uiStorageKeys } from "../_lib/formatter-constants";
import type { FormatTweaks } from "../_types/formatter";
import { allTemplates } from "../template-engine";

type TemplatePrefs = {
  templateId: string;
  category: string;
  formatTweaks: FormatTweaks;
};

function isValidTemplateId(id: string) {
  return allTemplates.some((t) => t.id === id);
}

function parseFormatTweaks(raw: string | null, defaults: FormatTweaks): FormatTweaks {
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw) as Partial<FormatTweaks>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function useTemplatePrefs(defaults: TemplatePrefs) {
  const [currentTemplateId, setCurrentTemplateIdState] = useState(defaults.templateId);
  const [currentCategory, setCurrentCategoryState] = useState(defaults.category);
  const [formatTweaks, setFormatTweaksState] = useState<FormatTweaks>(defaults.formatTweaks);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const savedId = localStorage.getItem(uiStorageKeys.templateId);
    const savedCategory = localStorage.getItem(uiStorageKeys.category);
    const savedTweaks = parseFormatTweaks(
      localStorage.getItem(uiStorageKeys.formatTweaks),
      defaults.formatTweaks,
    );

    if (savedId && isValidTemplateId(savedId)) {
      setCurrentTemplateIdState(savedId);
      const template = allTemplates.find((t) => t.id === savedId);
      if (template) {
        setCurrentCategoryState(template.category);
      } else if (savedCategory) {
        setCurrentCategoryState(savedCategory);
      }
    } else if (savedCategory) {
      setCurrentCategoryState(savedCategory);
    }

    setFormatTweaksState(savedTweaks);
    setHydrated(true);
    // 仅 mount 时 hydrate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCurrentTemplateId = useCallback((id: string | ((prev: string) => string)) => {
    setCurrentTemplateIdState((prev) => {
      const next = typeof id === "function" ? id(prev) : id;
      if (isValidTemplateId(next)) {
        localStorage.setItem(uiStorageKeys.templateId, next);
      }
      return next;
    });
  }, []);

  const setCurrentCategory = useCallback((category: string | ((prev: string) => string)) => {
    setCurrentCategoryState((prev) => {
      const next = typeof category === "function" ? category(prev) : category;
      localStorage.setItem(uiStorageKeys.category, next);
      return next;
    });
  }, []);

  const setFormatTweaks = useCallback(
    (value: FormatTweaks | ((prev: FormatTweaks) => FormatTweaks)) => {
      setFormatTweaksState((prev) => {
        const next = typeof value === "function" ? value(prev) : value;
        localStorage.setItem(uiStorageKeys.formatTweaks, JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  const resetFormatTweaks = useCallback(() => {
    setFormatTweaksState(defaults.formatTweaks);
    localStorage.setItem(uiStorageKeys.formatTweaks, JSON.stringify(defaults.formatTweaks));
  }, [defaults.formatTweaks]);

  return {
    currentTemplateId,
    setCurrentTemplateId,
    currentCategory,
    setCurrentCategory,
    formatTweaks,
    setFormatTweaks,
    resetFormatTweaks,
    hydrated,
  };
}
