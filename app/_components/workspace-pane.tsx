"use client";

import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  FolderX,
  Loader2,
  Save,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ActiveTab } from "../_types/formatter";
import type { WorkspaceMdFile } from "../_lib/fs-access";

type WorkspacePaneProps = {
  activeTab: ActiveTab;
  supported: boolean;
  rootName: string;
  files: WorkspaceMdFile[];
  activePath: string | null;
  dirty: boolean;
  isBusy: boolean;
  lastSavedAt: string | null;
  lastVersionPath: string | null;
  onOpenFolder: () => void;
  onCloseFolder: () => void;
  onSelectFile: (path: string) => void;
  onSave: () => void;
};

const LEAVE_COLLAPSE_MS = 280;

/**
 * 桌面端：默认窄轨；悬停/点击展开；鼠标离开或点击外侧自动收起。
 * 移动端「文件」Tab：始终全宽展开。
 */
export function WorkspacePane({
  activeTab,
  supported,
  rootName,
  files,
  activePath,
  dirty,
  isBusy,
  lastSavedAt,
  lastVersionPath,
  onOpenFolder,
  onCloseFolder,
  onSelectFile,
  onSave,
}: WorkspacePaneProps) {
  const [expanded, setExpanded] = useState(false);
  const paneRef = useRef<HTMLDivElement>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLeaveTimer = useCallback(() => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const collapse = useCallback(() => {
    clearLeaveTimer();
    setExpanded(false);
  }, [clearLeaveTimer]);

  const expand = useCallback(() => {
    clearLeaveTimer();
    setExpanded(true);
  }, [clearLeaveTimer]);

  const scheduleCollapse = useCallback(() => {
    clearLeaveTimer();
    leaveTimerRef.current = setTimeout(() => {
      setExpanded(false);
      leaveTimerRef.current = null;
    }, LEAVE_COLLAPSE_MS);
  }, [clearLeaveTimer]);

  useEffect(() => () => clearLeaveTimer(), [clearLeaveTimer]);

  // 点击面板外 → 收起（不依赖 focus，比 blur 更可靠）
  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (event: PointerEvent) => {
      const root = paneRef.current;
      if (!root) return;
      if (event.target instanceof Node && root.contains(event.target)) return;
      collapse();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [expanded, collapse]);

  const forceExpanded = activeTab === "files";
  const isOpen = forceExpanded || expanded;

  return (
    <div
      ref={paneRef}
      onMouseEnter={() => {
        if (forceExpanded) return;
        expand();
      }}
      onMouseLeave={() => {
        if (forceExpanded) return;
        scheduleCollapse();
      }}
      className={`flex-col neo-panel overflow-hidden shrink-0 transition-[width] duration-200 ease-out ${
        activeTab === "files" ? "flex w-full" : "hidden md:flex"
      } ${activeTab === "files" ? "" : isOpen ? "md:w-52 lg:w-[240px]" : "md:w-11"}`}
      title={isOpen ? undefined : "悬停或点击展开工作区"}
    >
      {/* 收缩轨 */}
      {!forceExpanded && !isOpen && (
        <div className="hidden h-full flex-col items-center gap-2 py-2 md:flex">
          <button
            type="button"
            onClick={expand}
            className="neo-button neo-button-ghost flex h-8 w-8 items-center justify-center p-0"
            title="展开工作区"
            aria-label="展开工作区"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              expand();
              onOpenFolder();
            }}
            disabled={isBusy}
            className="neo-button neo-button-primary flex h-8 w-8 items-center justify-center p-0"
            title={rootName ? "更换文件夹" : "打开文件夹"}
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderOpen className="h-3.5 w-3.5" />
            )}
          </button>
          {rootName ? (
            <button
              type="button"
              onClick={() => {
                expand();
                onSave();
              }}
              disabled={!activePath || isBusy}
              className="neo-button neo-button-secondary flex h-8 w-8 items-center justify-center p-0"
              title={dirty ? "保存* + 版本" : "保存 + 版本"}
            >
              <Save className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <span
            className="mt-1 select-none text-[10px] font-semibold tracking-widest neo-text-muted"
            style={{ writingMode: "vertical-rl" }}
          >
            工作区
          </span>
        </div>
      )}

      {/* 展开内容 */}
      <div className={`min-h-0 flex-1 flex-col ${isOpen ? "flex" : "hidden"}`}>
        <div className="neo-strip flex shrink-0 items-center justify-between gap-1 px-2.5 py-1.5">
          <span className="truncate text-xs font-semibold text-(--neo-on-header)">工作区</span>
          <div className="flex items-center gap-0.5">
            {rootName ? (
              <button
                type="button"
                onClick={onCloseFolder}
                className="neo-button neo-button-ghost p-1"
                title="关闭文件夹"
              >
                <FolderX className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {!forceExpanded && (
              <button
                type="button"
                onClick={collapse}
                className="neo-button neo-button-ghost hidden p-1 md:flex"
                title="收起工作区"
                aria-label="收起工作区"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 shrink-0 border-b border-(--neo-line) p-2">
          <button
            type="button"
            onClick={onOpenFolder}
            disabled={isBusy}
            className="neo-button neo-button-primary flex w-full items-center justify-center gap-1.5 py-1.5 text-xs"
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderOpen className="h-3.5 w-3.5" />
            )}
            {rootName ? "更换文件夹" : "打开文件夹"}
          </button>
          {rootName ? (
            <button
              type="button"
              onClick={onSave}
              disabled={!activePath || isBusy}
              className="neo-button neo-button-secondary flex w-full items-center justify-center gap-1.5 py-1.5 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              {dirty ? "保存* + 版本" : "保存 + 版本"}
            </button>
          ) : null}
          {!supported && (
            <p className="text-[10px] leading-snug text-amber-700 dark:text-amber-300">
              需 Chrome / Edge 才能打开本地文件夹。
            </p>
          )}
        </div>

        {rootName ? (
          <div className="shrink-0 border-b border-(--neo-line) px-2.5 py-1.5">
            <p className="truncate text-[11px] font-medium text-(--neo-ink)" title={rootName}>
              {rootName}
            </p>
            <p className="text-[10px] neo-text-muted">{files.length} 个 Markdown</p>
            {lastSavedAt && (
              <p
                className="mt-0.5 truncate text-[10px] neo-text-muted"
                title={lastVersionPath || ""}
              >
                已存 {lastSavedAt}
              </p>
            )}
          </div>
        ) : (
          <div className="p-3 text-[11px] leading-relaxed neo-text-muted">
            打开本地文件夹后，可在列表中切换 Markdown，编辑结果写回原文件，并按时间自动存入{" "}
            <code className="text-(--neo-ink)">.wechat-article-editor/versions/</code>。
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
          {files.length === 0 && rootName ? (
            <p className="p-3 text-[11px] neo-text-muted">未找到 .md 文件</p>
          ) : (
            <ul className="py-1">
              {files.map((file) => {
                const active = file.path === activePath;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => onSelectFile(file.path)}
                      className={`flex w-full items-start gap-1.5 border-l-2 px-2.5 py-1.5 text-left text-[11px] ${
                        active
                          ? "border-(--neo-accent) bg-(--neo-accent-soft) text-(--neo-accent)"
                          : "border-transparent text-(--neo-ink) hover:bg-(--neo-section-header)"
                      }`}
                      title={file.path}
                    >
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{file.name}</span>
                        {file.path !== file.name && (
                          <span className="block truncate text-[10px] neo-text-muted">
                            {file.path}
                          </span>
                        )}
                        {active && dirty && (
                          <span className="text-[10px] text-amber-600">未保存</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
