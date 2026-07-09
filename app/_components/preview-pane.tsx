"use client";

import { PanelLeft, Smartphone } from "lucide-react";
import type React from "react";
import type { ActiveTab, PreviewMode } from "../_types/formatter";

type PreviewPaneProps = {
  activeTab: ActiveTab;
  previewRef: React.RefObject<HTMLDivElement | null>;
  onPreviewScroll: (e: React.UIEvent<HTMLDivElement>) => void;
  outputHtml: string;
  previewMode: PreviewMode;
  onPreviewModeChange: (mode: PreviewMode) => void;
  /**
   * 桌面端基准宽度（可拖拽调节）。
   * 预览栏使用 flex-grow 吃掉工作区收起后的剩余空间，避免右侧留白。
   */
  paneWidth?: number;
  /** 预览栏最小宽度（与拖拽下限一致） */
  minPaneWidth?: number;
};

const emptyPreviewHtml = '<div class="neo-preview-empty">左侧输入内容后在此预览</div>';

export function PreviewPane({
  activeTab,
  previewRef,
  onPreviewScroll,
  outputHtml,
  previewMode,
  onPreviewModeChange,
  paneWidth,
  minPaneWidth = 280,
}: PreviewPaneProps) {
  const content = (
    <div
      className="w-full prose-img:max-w-full"
      dangerouslySetInnerHTML={{
        __html: outputHtml || emptyPreviewHtml,
      }}
    />
  );

  return (
    <div
      className={`min-w-0 flex-col overflow-hidden max-md:w-full ${activeTab === "preview" ? "flex" : "hidden md:flex"} ${
        paneWidth == null ? "flex-[1.2]" : "md:min-w-0"
      }`}
      style={
        paneWidth != null
          ? {
              // 可增长：工作区收起后填满右侧空隙，设置区保持贴右边
              flex: `1 1 ${paneWidth}px`,
              minWidth: minPaneWidth,
            }
          : undefined
      }
    >
      <div className="sticky top-0 z-10 shrink-0 flex items-center justify-between gap-2 px-2 py-1.5 border-b border-(--neo-line) bg-(--neo-panel)">
        <span className="text-[11px] font-semibold text-(--neo-muted)">预览</span>
        <div className="flex items-center gap-0.5 p-0.5 rounded-md border border-(--neo-line) bg-(--neo-app-header)">
          <button
            type="button"
            onClick={() => onPreviewModeChange("phone")}
            className={`h-7 w-7 flex items-center justify-center rounded ${
              previewMode === "phone"
                ? "bg-(--neo-ink) text-(--neo-panel)"
                : "text-(--neo-muted) hover:text-(--neo-ink)"
            }`}
            title="手机预览"
            aria-pressed={previewMode === "phone"}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onPreviewModeChange("wide")}
            className={`h-7 w-7 flex items-center justify-center rounded ${
              previewMode === "wide"
                ? "bg-(--neo-ink) text-(--neo-panel)"
                : "text-(--neo-muted) hover:text-(--neo-ink)"
            }`}
            title="宽屏预览"
            aria-pressed={previewMode === "wide"}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={previewRef}
        onScroll={onPreviewScroll}
        className="flex-1 overflow-y-auto custom-scrollbar"
      >
        <div className="flex-1 neo-panel-strong flex justify-center py-3 px-2 md:py-4 min-h-full">
          {previewMode === "phone" ? (
            <div className="neo-phone-shell h-fit min-h-[600px] w-full max-w-[360px] shrink-0 relative p-1.5">
              <div className="absolute top-0 inset-x-0 h-6 flex justify-between items-center px-5 z-10 pointer-events-none">
                <div className="text-[10px] font-medium text-(--neo-muted)">9:41</div>
                <div className="neo-phone-notch w-20 h-4 rounded-b-xl absolute left-1/2 -translate-x-1/2" />
                <div className="flex gap-1">
                  <div className="neo-phone-notch w-2.5 h-1.5 rounded-sm" />
                  <div className="neo-phone-notch w-2.5 h-1.5 rounded-sm" />
                </div>
              </div>
              <div className="neo-phone-status-strip pt-8 pb-1.5 px-3 text-center rounded-t-[1.6rem]">
                <div className="text-xs font-semibold text-(--neo-ink) truncate">文章预览</div>
              </div>
              <div className="neo-phone-screen-area w-full rounded-b-[1.6rem] overflow-hidden flex flex-col pt-1.5 pb-4">
                <div className="flex-1 overflow-visible">{content}</div>
              </div>
            </div>
          ) : (
            <div
              className="w-full max-w-[740px] h-fit min-h-[600px] rounded-xl border border-(--neo-line) p-4 sm:p-6 shadow-sm"
              style={{ backgroundColor: "var(--neo-phone-screen)" }}
            >
              {content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
