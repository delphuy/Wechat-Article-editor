"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef } from "react";
import type { CoverState } from "../../_hooks/use-cover-state";
import { COLOR_SCHEMES } from "../../_lib/cover/presets";
import type { CoverDeco, CoverRatio } from "../../_lib/cover/types";

type CoverStylePanelProps = {
  cover: CoverState;
};

const RATIOS: { id: CoverRatio; label: string }[] = [
  { id: "2.35:1", label: "2.35:1" },
  { id: "16:9", label: "16:9" },
  { id: "1:1", label: "1:1" },
];

const DECOS: { id: CoverDeco; label: string }[] = [
  { id: "classic", label: "经典网格" },
  { id: "cyberpunk", label: "赛博" },
  { id: "sphere", label: "球体" },
  { id: "minimal", label: "居中极简" },
];

const FONTS: { id: CoverState["config"]["fontKey"]; label: string }[] = [
  { id: "system", label: "系统无衬线" },
  { id: "serif", label: "衬线" },
];

export function CoverStylePanel({ cover }: CoverStylePanelProps) {
  const {
    config,
    setSchemeId,
    setDeco,
    setFontKey,
    setRatio,
    setTypographyField,
    setBackgroundImage,
    setCustomBg,
  } = cover;
  const fileRef = useRef<HTMLInputElement>(null);

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBackgroundImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-full min-h-0 neo-panel overflow-hidden">
      <div className="px-3 py-2 border-b border-(--neo-line) shrink-0">
        <h3 className="text-xs font-semibold text-(--neo-ink)">样式</h3>
        <p className="text-[10px] neo-text-muted mt-0.5">配色 · 装饰 · 比例 · 背景</p>
      </div>

      <div className="flex-1 overflow-y-auto neo-scrollbar p-3 space-y-4 min-h-0">
        <section>
          <p className="text-xs font-medium text-(--neo-ink) mb-1.5">配色方案</p>
          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_SCHEMES.map((scheme) => {
              const active = config.schemeId === scheme.id && !config.customBg;
              return (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => {
                    setCustomBg(undefined);
                    setSchemeId(scheme.id);
                  }}
                  className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors ${
                    active
                      ? "border-(--neo-accent) bg-(--neo-accent-soft)"
                      : "border-(--neo-line) hover:border-(--neo-accent)/50"
                  }`}
                  title={scheme.name}
                >
                  <span
                    className="w-6 h-6 rounded shrink-0 border border-black/10"
                    style={{ background: scheme.bg }}
                  />
                  <span className="text-[11px] font-medium text-(--neo-ink) truncate">
                    {scheme.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <p className="text-xs font-medium text-(--neo-ink) mb-1.5">装饰</p>
          <div className="grid grid-cols-2 gap-1.5">
            {DECOS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeco(d.id)}
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                  config.deco === d.id
                    ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                    : "border-(--neo-line) text-(--neo-ink) hover:border-(--neo-accent)/50"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="text-xs font-medium text-(--neo-ink) mb-1.5">字体</p>
          <div className="flex gap-1.5">
            {FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontKey(f.id)}
                className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                  config.fontKey === f.id
                    ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                    : "border-(--neo-line) text-(--neo-ink)"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="text-xs font-medium text-(--neo-ink) mb-1.5">比例</p>
          <div className="flex gap-1.5">
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRatio(r.id)}
                className={`flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium tabular-nums ${
                  config.ratio === r.id
                    ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                    : "border-(--neo-line) text-(--neo-ink)"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-(--neo-ink)">内容宽度</label>
            <span className="text-[10px] tabular-nums neo-text-muted">
              {config.typography.contentWidth}%
            </span>
          </div>
          <input
            type="range"
            min={60}
            max={96}
            step={1}
            value={config.typography.contentWidth}
            onChange={(e) => setTypographyField("contentWidth", Number(e.target.value))}
            className="w-full accent-(--neo-accent)"
          />
        </section>

        <section>
          <p className="text-xs font-medium text-(--neo-ink) mb-1.5">背景图</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="neo-button neo-button-secondary px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              上传背景
            </button>
            {config.backgroundImage && (
              <button
                type="button"
                onClick={() => setBackgroundImage(undefined)}
                className="neo-button neo-button-ghost px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                清除
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBgUpload}
            />
          </div>
          {config.backgroundImage && (
            <div className="mt-2 rounded-md overflow-hidden border border-(--neo-line) aspect-[2.35/1]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.backgroundImage}
                alt="背景预览"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <p className="text-[10px] neo-text-muted mt-1.5">
            上传后会叠加暗色遮罩以保证文字可读
          </p>
        </section>
      </div>
    </div>
  );
}
