"use client";

import { Check, Star } from "lucide-react";
import { useMemo } from "react";
import type { TemplateConfig } from "../template-engine";

export type TemplateGroup = {
  id: string;
  name: string;
  templates: TemplateConfig[];
};

export type StylePickerProps = {
  groupedTemplates: TemplateGroup[];
  currentTemplateId: string;
  currentCategory: string;
  onSelectCategory: (id: string) => void;
  onSelectTemplate: (id: string) => void;
  favorites: string[];
  recent: string[];
  onToggleFavorite: (id: string) => void;
};

const SPECIAL_CHIPS = [
  { id: "all", name: "全部" },
  { id: "favorites", name: "收藏" },
  { id: "recent", name: "最近" },
] as const;

function swatchesFor(template: TemplateConfig): [string, string, string] {
  if (template.previewSwatches) return template.previewSwatches;
  return [template.backgroundColor || "#ffffff", template.themeColor, template.themeColor];
}

export function StylePicker({
  groupedTemplates,
  currentTemplateId,
  currentCategory,
  onSelectCategory,
  onSelectTemplate,
  favorites,
  recent,
  onToggleFavorite,
}: StylePickerProps) {
  const allTemplates = useMemo(
    () => groupedTemplates.flatMap((group) => group.templates),
    [groupedTemplates],
  );

  const templateById = useMemo(() => {
    const map = new Map<string, TemplateConfig>();
    for (const template of allTemplates) {
      map.set(template.id, template);
    }
    return map;
  }, [allTemplates]);

  const chips = useMemo(
    () => [...SPECIAL_CHIPS, ...groupedTemplates.map((g) => ({ id: g.id, name: g.name }))],
    [groupedTemplates],
  );

  const visibleTemplates = useMemo(() => {
    if (currentCategory === "all") {
      return allTemplates;
    }
    if (currentCategory === "favorites") {
      return favorites
        .map((id) => templateById.get(id))
        .filter((t): t is TemplateConfig => Boolean(t));
    }
    if (currentCategory === "recent") {
      return recent
        .map((id) => templateById.get(id))
        .filter((t): t is TemplateConfig => Boolean(t));
    }
    return groupedTemplates.find((group) => group.id === currentCategory)?.templates ?? [];
  }, [allTemplates, currentCategory, favorites, recent, groupedTemplates, templateById]);

  const emptyMessage =
    currentCategory === "favorites"
      ? "还没有收藏皮肤，点卡片星标即可收藏"
      : currentCategory === "recent"
        ? "最近使用的皮肤会显示在这里"
        : "该分类暂无皮肤";

  return (
    <div className="flex flex-col gap-2 min-h-0 flex-1">
      <div className="flex gap-1 overflow-x-auto px-0.5 py-0.5 scrollbar-hide">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onSelectCategory(chip.id)}
            className={`whitespace-nowrap px-2 py-1 text-[11px] shrink-0 ${
              currentCategory === chip.id ? "neo-tab neo-tab-active" : "neo-tab"
            }`}
          >
            {chip.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 content-start">
        {visibleTemplates.length === 0 ? (
          <p className="col-span-2 text-[11px] neo-text-muted text-center py-6 px-2">
            {emptyMessage}
          </p>
        ) : (
          visibleTemplates.map((template) => {
            const swatches = swatchesFor(template);
            const selected = currentTemplateId === template.id;
            const favorited = favorites.includes(template.id);

            return (
              <div
                key={template.id}
                className={`relative p-1.5 border rounded-md text-left transition-colors flex flex-col gap-1 ${
                  selected
                    ? "border-(--neo-accent) bg-(--neo-accent-soft)"
                    : "border-(--neo-line) bg-(--neo-surface) hover:bg-(--neo-section-header)"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTemplate(template.id)}
                  className="flex flex-col gap-1 text-left w-full"
                >
                  <div className="flex h-2.5 w-full overflow-hidden rounded-sm border border-(--neo-line)">
                    {(["bg", "heading", "accent"] as const).map((slot, i) => (
                      <span
                        key={`${template.id}-${slot}`}
                        className="flex-1"
                        style={{ backgroundColor: swatches[i] }}
                      />
                    ))}
                  </div>

                  <div className="flex items-start justify-between gap-1 w-full pr-5">
                    <span className="font-medium text-[11px] text-(--neo-ink) truncate leading-tight">
                      {template.name}
                    </span>
                  </div>

                  <p className="text-[10px] neo-text-muted line-clamp-2 leading-snug">
                    {template.desc}
                  </p>
                </button>

                <button
                  type="button"
                  title={favorited ? "取消收藏" : "收藏"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(template.id);
                  }}
                  className="absolute top-1 right-1 shrink-0 p-0.5 rounded hover:bg-(--neo-accent-soft)"
                >
                  <Star
                    className={`w-3 h-3 ${
                      favorited ? "fill-(--neo-accent) text-(--neo-accent)" : "text-(--neo-muted)"
                    }`}
                  />
                </button>

                {selected && (
                  <div className="absolute -top-1.5 -left-1.5 bg-(--neo-accent) text-white rounded-full p-0.5">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
