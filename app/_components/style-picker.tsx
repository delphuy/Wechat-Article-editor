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
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* 分类条：独立横向滚动，保留可见滚动条便于桌面拖动 */}
      <div
        className="shrink-0 overflow-x-auto overscroll-x-contain custom-scrollbar pb-0.5"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex w-max min-w-full gap-1 px-0.5">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onSelectCategory(chip.id)}
              className={`whitespace-nowrap px-2.5 py-1 text-[11px] shrink-0 ${
                currentCategory === chip.id ? "neo-tab neo-tab-active" : "neo-tab"
              }`}
            >
              {chip.name}
            </button>
          ))}
        </div>
      </div>

      {/* 卡片列表：独立纵向滚动，避免与外层嵌套抢滚轮 */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain custom-scrollbar pr-0.5"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {visibleTemplates.length === 0 ? (
          <p className="px-2 py-6 text-center text-[11px] neo-text-muted">{emptyMessage}</p>
        ) : (
          <div className="grid grid-cols-1 gap-1.5 content-start sm:grid-cols-2">
            {visibleTemplates.map((template) => {
              const swatches = swatchesFor(template);
              const selected = currentTemplateId === template.id;
              const favorited = favorites.includes(template.id);

              return (
                <div
                  key={template.id}
                  className={`relative flex flex-col gap-1 rounded-md border p-2 text-left transition-colors ${
                    selected
                      ? "border-(--neo-accent) bg-(--neo-accent-soft)"
                      : "border-(--neo-line) bg-(--neo-surface) hover:bg-(--neo-section-header)"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(template.id)}
                    className="flex w-full flex-col gap-1 text-left"
                  >
                    <div className="flex h-3 w-full overflow-hidden rounded-sm border border-(--neo-line)">
                      {(["bg", "heading", "accent"] as const).map((slot, i) => (
                        <span
                          key={`${template.id}-${slot}`}
                          className="flex-1"
                          style={{ backgroundColor: swatches[i] }}
                        />
                      ))}
                    </div>

                    <div className="flex w-full items-start justify-between gap-1 pr-5">
                      <span className="truncate text-[12px] font-medium leading-tight text-(--neo-ink)">
                        {template.name}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-[10px] leading-snug neo-text-muted">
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
                    className="absolute top-1.5 right-1.5 shrink-0 rounded p-0.5 hover:bg-(--neo-accent-soft)"
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        favorited
                          ? "fill-(--neo-accent) text-(--neo-accent)"
                          : "text-(--neo-muted)"
                      }`}
                    />
                  </button>

                  {selected && (
                    <div className="absolute -top-1.5 -left-1.5 rounded-full bg-(--neo-accent) p-0.5 text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
