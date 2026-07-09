import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import type React from "react";
import { useRef, useState } from "react";
import type { ActiveTab, FormatTweaks, H1LayoutType } from "../_types/formatter";
import type { TemplateConfig } from "../template-engine";

type TemplateGroup = {
  id: string;
  name: string;
  templates: TemplateConfig[];
};

type RangeControlProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
};

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  onChange,
  formatValue,
}: RangeControlProps) {
  const displayValue = formatValue ? formatValue(value) : `${value}${unit}`;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-medium text-(--neo-ink)">
        <span>{label}</span>
        <span className="rounded bg-(--neo-accent-soft) px-1.5 text-(--neo-accent) text-[11px] font-semibold">
          {displayValue}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer neo-range"
      />
    </div>
  );
}

type SettingsPaneProps = {
  activeTab: ActiveTab;
  allTemplatesCount: number;
  groupedTemplates: TemplateGroup[];
  currentCategory: string;
  setCurrentCategory: React.Dispatch<React.SetStateAction<string>>;
  currentTemplateId: string;
  setCurrentTemplateId: React.Dispatch<React.SetStateAction<string>>;
  formatTweaks: FormatTweaks;
  setFormatTweaks: React.Dispatch<React.SetStateAction<FormatTweaks>>;
  onResetFormatTweaks: () => void;
  syncScroll: boolean;
  setSyncScroll: React.Dispatch<React.SetStateAction<boolean>>;
  onClearImageCache?: () => void | Promise<void>;
};

export function SettingsPane({
  activeTab,
  allTemplatesCount,
  groupedTemplates,
  currentCategory,
  setCurrentCategory,
  currentTemplateId,
  setCurrentTemplateId,
  formatTweaks,
  setFormatTweaks,
  onResetFormatTweaks,
  syncScroll,
  setSyncScroll,
  onClearImageCache,
}: SettingsPaneProps) {
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(true);
  const [isTweaksOpen, setIsTweaksOpen] = useState(false);
  const [isAtStart, setIsAtStart] = useState(true);
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!categoryScrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - categoryScrollRef.current.offsetLeft);
    setScrollLeftState(categoryScrollRef.current.scrollLeft);
  };

  const handleMouseLeaveOrUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !categoryScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - categoryScrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    categoryScrollRef.current.scrollLeft = scrollLeftState - walk;
  };

  const updateFormatTweaks = <K extends keyof FormatTweaks>(key: K, value: FormatTweaks[K]) => {
    setFormatTweaks((current) => ({ ...current, [key]: value }));
  };

  const checkScrollPosition = () => {
    const el = categoryScrollRef.current;
    if (!el) return;
    setIsAtStart(el.scrollLeft < 10);
  };

  const toggleCategoryScroll = () => {
    const el = categoryScrollRef.current;
    if (!el) return;
    if (isAtStart) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    } else {
      el.scrollTo({ left: 0, behavior: "smooth" });
    }
    setTimeout(checkScrollPosition, 350);
  };

  const currentTemplate = groupedTemplates
    .flatMap((group) => group.templates)
    .find((t) => t.id === currentTemplateId);

  return (
    <div
      className={`w-full md:w-56 lg:w-[260px] flex-col gap-2 shrink-0 h-full overflow-hidden pb-4 md:pb-0 ${activeTab === "settings" ? "flex" : "hidden md:flex"}`}
    >
      <div
        className={`neo-panel overflow-hidden flex flex-col shrink-0 ${isTemplatesOpen ? "flex-1 min-h-0" : ""}`}
      >
        <button
          type="button"
          onClick={() => setIsTemplatesOpen((current) => !current)}
          className="px-2.5 py-2 bg-(--neo-template-header) border-b border-(--neo-line) shrink-0 flex items-center justify-between text-left"
        >
          <h2 className="text-xs font-semibold text-(--neo-on-header) flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            排版皮肤 ({allTemplatesCount})
          </h2>
          <ChevronDown
            className={`w-3.5 h-3.5 text-(--neo-muted) transition-transform ${
              isTemplatesOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isTemplatesOpen && (
          <>
            <div className="relative shrink-0 bg-(--neo-sub-header) border-b border-(--neo-line)">
              <div
                ref={categoryScrollRef}
                onScroll={checkScrollPosition}
                onMouseDown={handleMouseDown}
                onMouseLeave={handleMouseLeaveOrUp}
                onMouseUp={handleMouseLeaveOrUp}
                onMouseMove={handleMouseMove}
                className="flex gap-1 overflow-x-auto px-1.5 py-1.5 pr-10 scrollbar-hide cursor-grab active:cursor-grabbing select-none"
              >
                {groupedTemplates.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCurrentCategory(cat.id)}
                    className={`whitespace-nowrap px-2 py-1 text-[11px] ${currentCategory === cat.id ? "neo-tab neo-tab-active" : "neo-tab"}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-linear-to-l from-(--neo-sub-header) via-(--neo-sub-header) to-transparent pl-4 pr-1.5">
                <button
                  onClick={toggleCategoryScroll}
                  className="pointer-events-auto flex items-center justify-center rounded-md border border-(--neo-line) bg-(--neo-surface) p-1 text-(--neo-ink) hover:bg-(--neo-accent-soft)"
                  title={isAtStart ? "查看后面的分类" : "查看前面的分类"}
                  type="button"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="p-2 overflow-y-auto flex-1 content-start bg-(--neo-surface) custom-scrollbar space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                {groupedTemplates
                  .find((group) => group.id === currentCategory)
                  ?.templates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => {
                        setCurrentTemplateId(template.id);
                        updateFormatTweaks("themeColor", template.themeColor);
                        updateFormatTweaks("h2Layout", template.defaultH2Layout);
                      }}
                      className={`relative p-1.5 border rounded-md text-center transition-colors flex flex-col gap-0.5 items-center justify-center ${
                        currentTemplateId === template.id
                          ? "border-(--neo-accent) bg-(--neo-accent-soft)"
                          : "border-(--neo-line) bg-(--neo-surface) hover:bg-(--neo-section-header)"
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1 w-full">
                        <span
                          className="w-2 h-2 rounded-full shrink-0 border border-(--neo-line)"
                          style={{ backgroundColor: template.themeColor }}
                        />
                        <span className="font-medium text-[11px] text-(--neo-ink) truncate">
                          {template.name}
                        </span>
                      </div>

                      {currentTemplateId === template.id && (
                        <div className="absolute -top-1.5 -right-1.5 bg-(--neo-accent) text-white rounded-full p-0.5">
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  ))}
              </div>

              <div className="border border-(--neo-line) rounded-md bg-(--neo-section-header) p-2">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-(--neo-ink)">
                    <Palette className="w-3 h-3" />
                    主题色
                  </div>
                  {formatTweaks.themeColor !== currentTemplate?.themeColor && (
                    <button
                      type="button"
                      onClick={() => updateFormatTweaks("themeColor", currentTemplate?.themeColor)}
                      className="text-[10px] text-(--neo-accent) hover:underline"
                    >
                      重置
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <div className="relative w-8 h-8 shrink-0 border border-(--neo-line) rounded-md overflow-hidden cursor-pointer">
                    <input
                      type="color"
                      id="theme-color-input"
                      value={formatTweaks.themeColor || currentTemplate?.themeColor || "#2563eb"}
                      onChange={(e) => updateFormatTweaks("themeColor", e.target.value)}
                      className="absolute -inset-1 w-[150%] h-[150%] cursor-pointer border-none p-0 m-0"
                    />
                  </div>
                  <input
                    type="text"
                    value={formatTweaks.themeColor || ""}
                    placeholder={currentTemplate?.themeColor || "Hex"}
                    onChange={(e) => updateFormatTweaks("themeColor", e.target.value)}
                    className="neo-input flex-1 h-8 px-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div
        className={`neo-panel overflow-hidden flex flex-col shrink-0 ${isTweaksOpen ? "flex-1 min-h-0" : ""}`}
      >
        <div className="relative shrink-0 border-b border-(--neo-line) bg-(--neo-surface)">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left"
            onClick={() => setIsTweaksOpen((current) => !current)}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-(--neo-ink)" />
              <span className="text-xs font-semibold text-(--neo-ink)">细节微调</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-(--neo-muted) transition-transform ${
                isTweaksOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {isTweaksOpen && (
            <button
              type="button"
              onClick={onResetFormatTweaks}
              className="neo-toolbar-button absolute top-1/2 right-8 -translate-y-1/2 p-1"
              title="重置微调"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        {isTweaksOpen && (
          <div className="p-2.5 overflow-y-auto flex-1 custom-scrollbar">
            <div className="space-y-3">
              <RangeControl
                label="正文字号"
                value={formatTweaks.fontSize}
                min={14}
                max={20}
                step={1}
                unit="px"
                onChange={(value) => updateFormatTweaks("fontSize", value)}
              />

              <RangeControl
                label="行高间距"
                value={formatTweaks.lineHeight}
                min={1.5}
                max={2.2}
                step={0.1}
                onChange={(value) => updateFormatTweaks("lineHeight", value)}
              />

              <RangeControl
                label="段落间距"
                value={formatTweaks.paragraphSpacing}
                min={8}
                max={28}
                step={1}
                unit="px"
                onChange={(value) => updateFormatTweaks("paragraphSpacing", value)}
              />

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-(--neo-ink)">首行缩进</div>
                  <p className="text-[11px] neo-text-muted">正文段落缩进 2em</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateFormatTweaks("firstLineIndent", !formatTweaks.firstLineIndent)
                  }
                  className={`relative inline-flex h-6 w-10 items-center rounded-full border border-(--neo-line) transition-colors ${
                    formatTweaks.firstLineIndent ? "bg-(--neo-accent)" : "bg-(--neo-section-header)"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      formatTweaks.firstLineIndent ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-(--neo-ink)">一级标题</div>
                <div className="flex gap-1">
                  {(
                    [
                      { value: "left" as H1LayoutType, label: "左" },
                      { value: "center" as H1LayoutType, label: "中" },
                      { value: "right" as H1LayoutType, label: "右" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => updateFormatTweaks("h1Layout", option.value)}
                      className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
                        formatTweaks.h1Layout === option.value
                          ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                          : "border-(--neo-line) bg-(--neo-surface) hover:bg-(--neo-section-header)"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-(--neo-ink)">二级标题</div>
                <div className="flex gap-1">
                  {(
                    [
                      { value: "left" as H1LayoutType, label: "左" },
                      { value: "center" as H1LayoutType, label: "中" },
                      { value: "right" as H1LayoutType, label: "右" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => updateFormatTweaks("h2Layout", option.value)}
                      className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
                        formatTweaks.h2Layout === option.value
                          ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                          : "border-(--neo-line) bg-(--neo-surface) hover:bg-(--neo-section-header)"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-(--neo-line) rounded-md bg-(--neo-section-header) p-2 space-y-2">
                <div className="text-xs font-medium text-(--neo-ink)">页面留白</div>
                <RangeControl
                  label="上"
                  value={formatTweaks.pagePaddingTop}
                  min={0}
                  max={48}
                  step={1}
                  unit="px"
                  onChange={(value) => updateFormatTweaks("pagePaddingTop", value)}
                />
                <RangeControl
                  label="右"
                  value={formatTweaks.pagePaddingRight}
                  min={0}
                  max={48}
                  step={1}
                  unit="px"
                  onChange={(value) => updateFormatTweaks("pagePaddingRight", value)}
                />
                <RangeControl
                  label="下"
                  value={formatTweaks.pagePaddingBottom}
                  min={0}
                  max={48}
                  step={1}
                  unit="px"
                  onChange={(value) => updateFormatTweaks("pagePaddingBottom", value)}
                />
                <RangeControl
                  label="左"
                  value={formatTweaks.pagePaddingLeft}
                  min={0}
                  max={48}
                  step={1}
                  unit="px"
                  onChange={(value) => updateFormatTweaks("pagePaddingLeft", value)}
                />
              </div>

              <RangeControl
                label="字间距"
                value={formatTweaks.letterSpacing}
                min={0}
                max={2}
                step={0.1}
                unit="px"
                onChange={(value) => updateFormatTweaks("letterSpacing", value)}
                formatValue={(value) => `${value.toFixed(1)}px`}
              />

              <RangeControl
                label="图片圆角"
                value={formatTweaks.imageRadius}
                min={0}
                max={20}
                step={1}
                unit="px"
                onChange={(value) => updateFormatTweaks("imageRadius", value)}
              />

              {onClearImageCache && (
                <div className="border border-(--neo-line) rounded-md bg-(--neo-section-header) p-2 space-y-1.5">
                  <div className="text-xs font-medium text-(--neo-ink)">存储</div>
                  <p className="text-[11px] neo-text-muted leading-relaxed">
                    图片存在本机浏览器，清除后短链将无法预览。
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "确定清除本地图片缓存？清除后文章中的本地图片短链将无法预览。",
                        )
                      ) {
                        return;
                      }
                      await onClearImageCache();
                    }}
                    className="neo-button w-full flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium"
                  >
                    <Trash2 className="w-3 h-3" />
                    清除本地图片缓存
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="hidden md:block neo-panel px-2.5 py-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ArrowLeftRight className="w-3.5 h-3.5 text-(--neo-ink)" />
            <span className="text-xs font-semibold text-(--neo-ink)">滚动同步</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncScroll(!syncScroll)}
            className={`relative inline-flex h-6 w-10 items-center rounded-full border border-(--neo-line) transition-colors ${
              syncScroll ? "bg-(--neo-accent)" : "bg-(--neo-section-header)"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                syncScroll ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
        <p className="text-[11px] neo-text-muted mt-1">编辑区与预览区同步滚动</p>
      </div>
    </div>
  );
}
