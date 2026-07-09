import { Copy, Moon, Save, Send, Sun } from "lucide-react";
import Link from "next/link";
import type React from "react";
import type { ActiveTab, WordCount, WorkspaceMode } from "../_types/formatter";

type AppHeaderProps = {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onShowWeChatSync: () => void;
  onCopy: () => void;
  onSave?: () => void;
  canSave?: boolean;
  isSaving?: boolean;
  hasContent: boolean;
  activeTab: ActiveTab;
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTab>>;
  dirty?: boolean;
  articleTitle?: string;
  wordCount?: WordCount;
  onCopyTitle?: () => void;
  workspaceMode?: WorkspaceMode;
  onWorkspaceModeChange?: (m: WorkspaceMode) => void;
};

export function AppHeader({
  isDarkMode,
  toggleDarkMode,
  onShowWeChatSync,
  onCopy,
  onSave,
  canSave,
  isSaving,
  hasContent,
  activeTab,
  setActiveTab,
  dirty,
  articleTitle,
  wordCount,
  onCopyTitle,
  workspaceMode = "compose",
  onWorkspaceModeChange,
}: AppHeaderProps) {
  const displayTitle = articleTitle?.trim() ? articleTitle.trim() : "未命名";
  const truncatedTitle =
    displayTitle.length > 24 ? `${displayTitle.slice(0, 24)}…` : displayTitle;
  const isCover = workspaceMode === "cover";

  return (
    <header className="bg-(--neo-app-header) border-b border-(--neo-line) sticky top-0 z-20">
      <div className="w-full mx-auto px-2.5 sm:px-3 h-12 flex items-center justify-between gap-2">
        <Link
          href="/editor"
          className="flex items-center gap-2 hover:opacity-80 transition-opacity shrink-0"
        >
          <img
            src="/logo.png"
            alt="Wechat Article editor"
            width={28}
            height={28}
            className="w-7 h-7 rounded-md border border-(--neo-line) bg-white object-contain p-0.5"
          />
          <h1 className="text-sm sm:text-base font-semibold tracking-tight text-(--neo-on-header)">
            Wechat Article editor
            <span className="hidden lg:inline neo-text-muted font-medium"> · 公众号排版</span>
          </h1>
        </Link>

        {onWorkspaceModeChange && (
          <div className="flex items-center shrink-0 rounded-md border border-(--neo-line) p-0.5 bg-(--neo-surface)/40">
            <button
              type="button"
              onClick={() => onWorkspaceModeChange("compose")}
              className={`px-2 sm:px-2.5 h-7 text-[11px] sm:text-xs font-semibold rounded ${
                workspaceMode === "compose"
                  ? "bg-(--neo-accent) text-white"
                  : "text-(--neo-on-header) hover:bg-(--neo-accent-soft)"
              }`}
            >
              编辑
            </button>
            <button
              type="button"
              onClick={() => onWorkspaceModeChange("cover")}
              className={`px-2 sm:px-2.5 h-7 text-[11px] sm:text-xs font-semibold rounded ${
                workspaceMode === "cover"
                  ? "bg-(--neo-accent) text-white"
                  : "text-(--neo-on-header) hover:bg-(--neo-accent-soft)"
              }`}
            >
              封面
            </button>
          </div>
        )}

        <div className="hidden md:flex min-w-0 flex-1 items-center justify-center gap-2 px-2">
          <div className="flex min-w-0 max-w-[min(100%,28rem)] items-center gap-1.5">
            <span
              className="truncate text-xs font-medium text-(--neo-on-header)"
              title={displayTitle}
            >
              {truncatedTitle}
            </span>
            {onCopyTitle && (
              <button
                type="button"
                onClick={onCopyTitle}
                className="neo-button neo-button-ghost p-1 h-7 w-7 flex items-center justify-center shrink-0"
                title="复制标题"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {wordCount && (
            <span className="shrink-0 text-[11px] tabular-nums text-(--neo-muted)">
              {wordCount.chars} 字 · {wordCount.readTime} 分钟
            </span>
          )}
        </div>

        <div className="min-w-0 overflow-x-auto scrollbar-hide">
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="neo-button neo-button-ghost p-1.5 h-8 w-8 hidden sm:flex items-center justify-center shrink-0"
              title={isDarkMode ? "切换到亮色模式" : "切换到暗黑模式"}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {onSave && (
              <button
                type="button"
                onClick={onSave}
                className="neo-button neo-button-secondary px-2.5 h-8 flex items-center gap-1.5 text-xs shrink-0"
                disabled={!canSave || isSaving}
                title="保存到文件夹（同时写入时间版本）"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isSaving ? "保存中…" : dirty ? "保存*" : "保存"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onShowWeChatSync}
              className="neo-button neo-button-secondary px-2.5 h-8 flex items-center gap-1.5 text-xs shrink-0"
              disabled={!hasContent}
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">同步</span>
            </button>
            <button
              type="button"
              onClick={onCopy}
              className="neo-button neo-button-primary px-2.5 sm:px-3 h-8 flex items-center gap-1.5 text-xs shrink-0"
              disabled={!hasContent || isCover}
              title={isCover ? "请在编辑模式复制正文" : undefined}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>复制</span>
            </button>
          </div>
        </div>
      </div>

      {!isCover && (
        <div className="flex gap-1.5 bg-(--neo-sub-header) border-t border-(--neo-line) p-1.5 md:hidden">
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            className={`flex-1 py-1.5 text-xs font-semibold text-center ${activeTab === "files" ? "neo-tab neo-tab-active" : "neo-tab"}`}
          >
            文件
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("input")}
            className={`flex-1 py-1.5 text-xs font-semibold text-center ${activeTab === "input" ? "neo-tab neo-tab-active" : "neo-tab"}`}
          >
            编辑
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex-1 py-1.5 text-xs font-semibold text-center ${activeTab === "preview" ? "neo-tab neo-tab-active" : "neo-tab"}`}
          >
            预览
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex-1 py-1.5 text-xs font-semibold text-center ${activeTab === "settings" ? "neo-tab neo-tab-active" : "neo-tab"}`}
          >
            样式
          </button>
        </div>
      )}
    </header>
  );
}
