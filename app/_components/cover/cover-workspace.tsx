"use client";

import { Copy, Download, ImageIcon, RotateCcw, Send } from "lucide-react";
import { useCallback, useState } from "react";
import type { CoverState } from "../../_hooks/use-cover-state";
import type { ShowToast } from "../../_hooks/use-toast";
import { dataUrlToBlob, exportCoverPng } from "../../_lib/cover/export-cover";
import { CoverCanvas } from "./cover-canvas";
import { CoverContentPanel } from "./cover-content-panel";
import { CoverPresetsStrip } from "./cover-presets-strip";
import { CoverStylePanel } from "./cover-style-panel";

type CoverWorkspaceProps = {
  cover: CoverState;
  articleTitle: string;
  /** 导出 PNG 后回调，dataUrl 保证已写入 lastExport */
  onUseForSync: (dataUrl: string) => void | Promise<void>;
  showToast: ShowToast;
};

export function CoverWorkspace({
  cover,
  articleTitle: _articleTitle,
  onUseForSync,
  showToast,
}: CoverWorkspaceProps) {
  const [exporting, setExporting] = useState(false);

  const getExportNode = useCallback(() => {
    return document.getElementById("cover-export-root") as HTMLElement | null;
  }, []);

  const runExport = useCallback(async () => {
    const node = getExportNode();
    if (!node) throw new Error("未找到封面画布");
    return exportCoverPng(node, 2);
  }, [getExportNode]);

  const handleDownload = useCallback(async () => {
    setExporting(true);
    try {
      const dataUrl = await runExport();
      cover.setLastExport(dataUrl);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `cover-${Date.now()}.png`;
      a.click();
      showToast("封面 PNG 已下载");
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : "导出失败", "error");
    } finally {
      setExporting(false);
    }
  }, [cover, runExport, showToast]);

  const handleCopyImage = useCallback(async () => {
    setExporting(true);
    try {
      const dataUrl = await runExport();
      cover.setLastExport(dataUrl);
      const blob = await dataUrlToBlob(dataUrl);
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type || "image/png"]: blob }),
        ]);
        showToast("封面图片已复制");
      } else {
        showToast("当前环境不支持复制图片，请改用下载", "error");
      }
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : "复制图片失败", "error");
    } finally {
      setExporting(false);
    }
  }, [cover, runExport, showToast]);

  const handleUseForSync = useCallback(async () => {
    setExporting(true);
    try {
      const dataUrl = await runExport();
      cover.setLastExport(dataUrl);
      await onUseForSync(dataUrl);
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : "导出封面失败", "error");
    } finally {
      setExporting(false);
    }
  }, [cover, onUseForSync, runExport, showToast]);

  const handleReset = useCallback(() => {
    if (!window.confirm("重置封面为默认配置？（文案与样式都会恢复）")) return;
    cover.reset();
    showToast("封面已重置");
  }, [cover, showToast]);

  return (
    <div className="flex flex-col h-full min-h-0 gap-1.5 sm:gap-2">
      {/* toolbar */}
      <div className="neo-panel shrink-0 px-2.5 sm:px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-md bg-(--neo-accent-soft) text-(--neo-accent) shrink-0">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-(--neo-ink) truncate">封面工作台</h2>
            <p className="text-[10px] neo-text-muted truncate">
              设计公众号封面 · 导出 PNG 或用于草稿同步
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleReset}
            className="neo-button neo-button-ghost px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
            disabled={exporting}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">重置</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="neo-button neo-button-secondary px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
            disabled={exporting}
          >
            <Download className="w-3.5 h-3.5" />
            <span>下载 PNG</span>
          </button>
          <button
            type="button"
            onClick={handleCopyImage}
            className="neo-button neo-button-secondary px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
            disabled={exporting}
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">复制图片</span>
            <span className="sm:hidden">复制</span>
          </button>
          <button
            type="button"
            onClick={handleUseForSync}
            className="neo-button neo-button-primary px-2.5 h-8 text-xs inline-flex items-center gap-1.5"
            disabled={exporting}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{exporting ? "处理中…" : "用于同步"}</span>
          </button>
        </div>
      </div>

      {/* three-column / stacked body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-1.5 sm:gap-2">
        <div className="w-full lg:w-56 xl:w-64 shrink-0 min-h-0 max-h-[40vh] lg:max-h-none">
          <CoverContentPanel cover={cover} />
        </div>

        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2">
          <div className="flex-1 min-h-0 neo-panel-strong rounded-lg p-2 sm:p-3 overflow-auto neo-scrollbar flex items-center justify-center">
            <div className="w-full max-w-3xl shadow-lg border border-(--neo-line) rounded-sm overflow-hidden">
              <CoverCanvas config={cover.config} />
            </div>
          </div>
          <CoverPresetsStrip onApply={(id) => cover.applyPreset(id, { keepContent: true })} />
        </div>

        <div className="w-full lg:w-56 xl:w-64 shrink-0 min-h-0 max-h-[40vh] lg:max-h-none">
          <CoverStylePanel cover={cover} />
        </div>
      </div>
    </div>
  );
}
