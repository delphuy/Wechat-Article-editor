"use client";

import { useCallback, useEffect, useState } from "react";
import { uiStorageKeys } from "../_lib/formatter-constants";

const MAX_RECENT = 8;

function parseIdList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function useStyleFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setFavorites(parseIdList(localStorage.getItem(uiStorageKeys.styleFavorites)));
    setRecent(parseIdList(localStorage.getItem(uiStorageKeys.styleRecent)));
    setHydrated(true);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(uiStorageKeys.styleFavorites, JSON.stringify(next));
      return next;
    });
  }, []);

  const pushRecent = useCallback((id: string) => {
    setRecent((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, MAX_RECENT);
      localStorage.setItem(uiStorageKeys.styleRecent, JSON.stringify(next));
      return next;
    });
  }, []);

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  return {
    favorites,
    recent,
    toggleFavorite,
    pushRecent,
    isFavorite,
    hydrated,
  };
}
