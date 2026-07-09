"use client";

import type { CoverState } from "../../_hooks/use-cover-state";

type CoverContentPanelProps = {
  cover: CoverState;
};

const FIELDS: {
  key: keyof CoverState["config"]["content"];
  label: string;
  multiline?: boolean;
  placeholder: string;
}[] = [
  { key: "label", label: "标签", placeholder: "FEATURE / 专栏名" },
  { key: "title", label: "标题", multiline: true, placeholder: "封面主标题" },
  { key: "subtitle", label: "副标题", multiline: true, placeholder: "一句话导读" },
  { key: "author", label: "作者", placeholder: "作者名" },
];

export function CoverContentPanel({ cover }: CoverContentPanelProps) {
  const { config, setContentField, setVisibilityField, setTypographyField } = cover;

  return (
    <div className="flex flex-col h-full min-h-0 neo-panel overflow-hidden">
      <div className="px-3 py-2 border-b border-(--neo-line) shrink-0">
        <h3 className="text-xs font-semibold text-(--neo-ink)">文案与排版</h3>
        <p className="text-[10px] neo-text-muted mt-0.5">编辑文字、显隐与字号</p>
      </div>

      <div className="flex-1 overflow-y-auto neo-scrollbar p-3 space-y-3 min-h-0">
        {FIELDS.map((field) => (
          <div key={field.key} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-(--neo-ink)">{field.label}</label>
              <label className="flex items-center gap-1.5 text-[10px] neo-text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="rounded border-(--neo-line)"
                  checked={config.visibility[field.key]}
                  onChange={(e) => setVisibilityField(field.key, e.target.checked)}
                />
                显示
              </label>
            </div>
            {field.multiline ? (
              <textarea
                value={config.content[field.key]}
                onChange={(e) => setContentField(field.key, e.target.value)}
                rows={field.key === "title" ? 3 : 2}
                placeholder={field.placeholder}
                className="neo-input w-full px-2.5 py-1.5 text-sm resize-y min-h-[2.5rem]"
              />
            ) : (
              <input
                type="text"
                value={config.content[field.key]}
                onChange={(e) => setContentField(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="neo-input w-full px-2.5 py-1.5 text-sm"
              />
            )}
          </div>
        ))}

        <div className="pt-1 border-t border-(--neo-line) space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-(--neo-ink)">标题字号</label>
              <span className="text-[10px] tabular-nums neo-text-muted">
                {config.typography.titleSize}px
              </span>
            </div>
            <input
              type="range"
              min={24}
              max={72}
              step={1}
              value={config.typography.titleSize}
              onChange={(e) => setTypographyField("titleSize", Number(e.target.value))}
              className="w-full accent-(--neo-accent)"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
