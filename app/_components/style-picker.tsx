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

  const chips = useMemo(() => {
    const special: { id: string; name: string }[] = SPECIAL_CHIPS.map((chip) => {
      if (chip.id === "favorites") {
        return {
          id: chip.id,
          name: `收藏${favorites.length ? ` (${favorites.length})` : ""}`,
        };
      }
      if (chip.id === "recent") {
        return {
          id: chip.id,
          name: `最近${recent.length ? ` (${recent.length})` : ""}`,
        };
      }
      return { id: chip.id, name: chip.name };
    });
    return special.concat(groupedTemplates.map((g) => ({ id: g.id, name: g.name })));
  }, [favorites.length, recent.length, groupedTemplates]);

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
      ? "还没有收藏皮肤，点卡片右上角 ★ 即可收藏"
      : currentCategory === "recent"
        ? "最近使用的皮肤会显示在这里"
        : "该分类暂无皮肤";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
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
                    className="flex w-full flex-col gap-1 pr-7 text-left"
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

                    <span className="truncate text-[12px] font-medium leading-tight text-(--neo-ink)">
                      {template.name}
                    </span>

                    <p className="line-clamp-2 text-[10px] leading-snug neo-text-muted">
                      {template.desc}
                    </p>
                  </button>

                  {/* 收藏：独立命中区 + 内联 fill，避免 Tailwind 任意属性 fill 不生效 */}
                  <button
                    type="button"
                    title={favorited ? "取消收藏" : "收藏此皮肤"}
                    aria-label={favorited ? "取消收藏" : "收藏此皮肤"}
                    aria-pressed={favorited}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleFavorite(template.id);
                    }}
                    onMouseDown={(e) => {
                      // 防止 mousedown 先触发父级选中/失焦逻辑
                      e.stopPropagation();
                    }}
                    className="absolute top-1 right-1 z-20 flex h-7 w-7 items-center justify-center rounded-md border border-(--neo-line) bg-(--neo-surface) shadow-sm hover:bg-(--neo-accent-soft)"
                  >
                    <Star
                      className="h-3.5 w-3.5"
                      strokeWidth={2}
                      style={
                        favorited
                          ? {
                              fill: "var(--neo-accent)",
                              color: "var(--neo-accent)",
                              stroke: "var(--neo-accent)",
                            }
                          : {
                              fill: "transparent",
                              color: "var(--neo-muted)",
                              stroke: "var(--neo-muted)",
                            }
                      }
                    />
                  </button>

                  {selected && (
                    <div className="pointer-events-none absolute -top-1.5 -left-1.5 z-10 rounded-full bg-(--neo-accent) p-0.5 text-white">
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
