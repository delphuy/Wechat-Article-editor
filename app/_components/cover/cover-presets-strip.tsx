"use client";

import { COVER_PRESETS, getScheme } from "../../_lib/cover/presets";

type CoverPresetsStripProps = {
  onApply: (presetId: string) => void;
};

export function CoverPresetsStrip({ onApply }: CoverPresetsStripProps) {
  return (
    <div className="neo-panel shrink-0 border-t-0 rounded-t-none">
      <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-(--neo-line)">
        <div>
          <h3 className="text-xs font-semibold text-(--neo-ink)">快速预设</h3>
          <p className="text-[10px] neo-text-muted">一键套用配色与装饰（保留当前文案）</p>
        </div>
      </div>
      <div className="p-2 overflow-x-auto neo-scrollbar">
        <div className="flex gap-2 min-w-min">
          {COVER_PRESETS.map((preset) => {
            const scheme = getScheme(preset.schemeId);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApply(preset.id)}
                className="group shrink-0 w-[7.5rem] rounded-md border border-(--neo-line) overflow-hidden hover:border-(--neo-accent) transition-colors text-left"
                title={preset.name}
              >
                <div
                  className="h-12 w-full relative"
                  style={{ background: scheme.bg }}
                >
                  <span
                    className="absolute left-2 bottom-1.5 text-[9px] font-bold truncate max-w-[90%]"
                    style={{ color: scheme.title }}
                  >
                    Aa
                  </span>
                  <span
                    className="absolute right-1.5 top-1.5 w-1.5 h-1.5 rounded-full"
                    style={{ background: scheme.accent }}
                  />
                </div>
                <div className="px-1.5 py-1 bg-(--neo-surface)">
                  <p className="text-[10px] font-medium text-(--neo-ink) truncate group-hover:text-(--neo-accent)">
                    {preset.name}
                  </p>
                  <p className="text-[9px] neo-text-muted tabular-nums">{preset.ratio}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
