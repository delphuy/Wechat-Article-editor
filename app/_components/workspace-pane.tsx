import { FolderOpen, FileText, FolderX, Loader2, Save } from "lucide-react";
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
  return (
    <div
      className={`w-full md:w-48 lg:w-[220px] flex-col neo-panel overflow-hidden shrink-0 ${
        activeTab === "files" ? "flex" : "hidden md:flex"
      }`}
    >
      <div className="neo-strip px-2.5 py-1.5 flex items-center justify-between gap-1 shrink-0">
        <span className="text-xs font-semibold text-(--neo-on-header) truncate">工作区</span>
        {rootName ? (
          <button
            type="button"
            onClick={onCloseFolder}
            className="neo-button neo-button-ghost p-1"
            title="关闭文件夹"
          >
            <FolderX className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>

      <div className="p-2 border-b border-(--neo-line) space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenFolder}
          disabled={isBusy}
          className="neo-button neo-button-primary w-full py-1.5 text-xs flex items-center justify-center gap-1.5"
        >
          {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderOpen className="w-3.5 h-3.5" />}
          {rootName ? "更换文件夹" : "打开文件夹"}
        </button>
        {rootName ? (
          <button
            type="button"
            onClick={onSave}
            disabled={!activePath || isBusy}
            className="neo-button neo-button-secondary w-full py-1.5 text-xs flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {dirty ? "保存* + 版本" : "保存 + 版本"}
          </button>
        ) : null}
        {!supported && (
          <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-snug">
            需 Chrome / Edge 才能打开本地文件夹。
          </p>
        )}
      </div>

      {rootName ? (
        <div className="px-2.5 py-1.5 border-b border-(--neo-line) shrink-0">
          <p className="text-[11px] font-medium text-(--neo-ink) truncate" title={rootName}>
            {rootName}
          </p>
          <p className="text-[10px] neo-text-muted">{files.length} 个 Markdown</p>
          {lastSavedAt && (
            <p className="text-[10px] neo-text-muted mt-0.5 truncate" title={lastVersionPath || ""}>
              已存 {lastSavedAt}
            </p>
          )}
        </div>
      ) : (
        <div className="p-3 text-[11px] neo-text-muted leading-relaxed">
          打开本地文件夹后，可在列表中切换 Markdown，编辑结果写回原文件，并按时间自动存入{" "}
          <code className="text-(--neo-ink)">.wechat-article-editor/versions/</code>。
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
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
                    className={`w-full text-left px-2.5 py-1.5 flex items-start gap-1.5 text-[11px] border-l-2 ${
                      active
                        ? "bg-(--neo-accent-soft) border-(--neo-accent) text-(--neo-accent)"
                        : "border-transparent hover:bg-(--neo-section-header) text-(--neo-ink)"
                    }`}
                    title={file.path}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-70" />
                    <span className="min-w-0">
                      <span className="block font-medium truncate">{file.name}</span>
                      {file.path !== file.name && (
                        <span className="block neo-text-muted truncate text-[10px]">{file.path}</span>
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
  );
}
