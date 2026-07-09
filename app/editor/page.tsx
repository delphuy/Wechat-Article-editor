"use client";

import dynamic from "next/dynamic";
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppFooter } from "../_components/app-footer";
import { AppHeader } from "../_components/app-header";
import { MarkdownEditorPane } from "../_components/markdown-editor-pane";
import { PreviewPane } from "../_components/preview-pane";
import { ResizeHandle } from "../_components/resize-handle";
import { SettingsPane } from "../_components/settings-pane";
import { Toast } from "../_components/toast";
import { WorkspacePane } from "../_components/workspace-pane";

/** 弹窗按需加载，降低首屏编译与打包体积 */
const AiConfigModal = dynamic(
  () => import("../_components/ai-config-modal").then((m) => m.AiConfigModal),
  { ssr: false },
);
const ImageInsertModal = dynamic(
  () => import("../_components/image-insert-modal").then((m) => m.ImageInsertModal),
  { ssr: false },
);
const WeChatSyncModal = dynamic(
  () => import("../_components/wechat-sync-modal").then((m) => m.WeChatSyncModal),
  { ssr: false },
);
const CoverWorkspace = dynamic(
  () => import("../_components/cover/cover-workspace").then((m) => m.CoverWorkspace),
  { ssr: false },
);

import { useAiFormat } from "../_hooks/use-ai-format";
import { useAiSettings } from "../_hooks/use-ai-settings";
import { useClipboardCopy } from "../_hooks/use-clipboard-copy";
import { useCoverState } from "../_hooks/use-cover-state";
import { useImageLibrary } from "../_hooks/use-image-library";
import { useMarkdownTools } from "../_hooks/use-markdown-tools";
import { MIN_PANE_WIDTHS, usePaneWidths } from "../_hooks/use-pane-widths";
import { useScrollSync } from "../_hooks/use-scroll-sync";
import { useSmartPaste } from "../_hooks/use-smart-paste";
import { useStyleFavorites } from "../_hooks/use-style-favorites";
import { useTemplatePrefs } from "../_hooks/use-template-prefs";
import { useTheme } from "../_hooks/use-theme";
import { useToast } from "../_hooks/use-toast";
import { useWeChatSettings } from "../_hooks/use-wechat-settings";
import { useWordCount } from "../_hooks/use-word-count";
import { useWorkspace } from "../_hooks/use-workspace";
import { sampleText, uiStorageKeys } from "../_lib/formatter-constants";
import { MODULE_SNIPPETS, type ModuleSnippetKey } from "../_lib/fun-blocks";
import { inlineHighlightHtml } from "../_lib/highlight/code-highlight";
import { replaceImageRefs } from "../_lib/images/image-protocol";
import type { ActiveTab, FormatTweaks, PreviewMode, WorkspaceMode } from "../_types/formatter";
import { allTemplates, groupedTemplates, renderArticle } from "../template-engine";

const DEFAULT_FORMAT_TWEAKS: FormatTweaks = {
  fontSize: 16,
  lineHeight: 1.8,
  paragraphSpacing: 16,
  firstLineIndent: false,
  pagePaddingTop: 16,
  pagePaddingRight: 16,
  pagePaddingBottom: 16,
  pagePaddingLeft: 16,
  letterSpacing: 0,
  imageRadius: 8,
  themeColor: "#2563eb",
  h1Layout: "center",
  h2Layout: "left",
};

/** 兼容旧会话 imageMap（img-数字 base64）的二次替换 */
const LEGACY_IMAGE_REF_RE = /!\[(.*?)\]\(#(img-[\w-]+)\)/g;

export default function EditorPage() {
  const [inputText, setInputText] = useState(sampleText);
  const [activeTab, setActiveTab] = useState<ActiveTab>("input");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("phone");
  /** 智能粘贴默认开；localStorage "0" 为关 */
  const [smartPasteEnabled, setSmartPasteEnabled] = useState(true);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showWeChatModal, setShowWeChatModal] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("compose");
  /** 旧路径 fallback：未入库的会话内 base64 */
  const [imageMap, setImageMap] = useState<Map<string, string>>(new Map());
  const [imageUrl, setImageUrl] = useState("");
  const [imageDesc, setImageDesc] = useState("");
  /** 预览：id → objectURL */
  const [previewUrlMap, setPreviewUrlMap] = useState<Map<string, string>>(new Map());
  /** 同步弹窗用 dataURL 导出 HTML，避免 blob: */
  const [syncHtml, setSyncHtml] = useState("");
  /** 打开同步弹窗时优先使用的封面（封面工作台「用于同步」写入） */
  const [syncCoverImage, setSyncCoverImage] = useState<string | undefined>(undefined);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mdFileInputRef = useRef<HTMLInputElement>(null);
  const imageCounterRef = useRef(0);

  const { toast, showToast } = useToast();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const aiSettings = useAiSettings(showToast);
  const wechatSettings = useWeChatSettings();
  const wordCount = useWordCount(inputText);
  const copyToClipboard = useClipboardCopy(showToast);
  const imageLibrary = useImageLibrary();
  const cover = useCoverState();
  const { syncScroll, setSyncScroll, previewRef, handleInputScroll, handlePreviewScroll } =
    useScrollSync(inputRef);

  const {
    currentTemplateId,
    setCurrentTemplateId,
    currentCategory,
    setCurrentCategory,
    formatTweaks,
    setFormatTweaks,
    resetFormatTweaks,
  } = useTemplatePrefs({
    templateId: "minimal-read",
    category: "reading",
    formatTweaks: DEFAULT_FORMAT_TWEAKS,
  });

  const { favorites, recent, toggleFavorite, pushRecent } = useStyleFavorites();
  const {
    widths: paneWidths,
    hydrated: paneWidthsHydrated,
    resizeEditorPreview,
    resizePreviewSettings,
    resetWidths: resetPaneWidths,
  } = usePaneWidths();

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const wasFav = favorites.includes(id);
      toggleFavorite(id);
      const name = allTemplates.find((t) => t.id === id)?.name ?? "皮肤";
      showToast(wasFav ? `已取消收藏「${name}」` : `已收藏「${name}」`);
    },
    [favorites, showToast, toggleFavorite],
  );

  const handleSelectTemplate = useCallback(
    (id: string) => {
      const template = allTemplates.find((item) => item.id === id);
      setCurrentTemplateId(id);
      pushRecent(id);
      if (template) {
        setFormatTweaks((current) => ({
          ...current,
          themeColor: template.themeColor,
          h2Layout: template.defaultH2Layout,
        }));
      }
    },
    [pushRecent, setCurrentTemplateId, setFormatTweaks],
  );

  const workspace = useWorkspace({
    inputText,
    setInputText,
    showToast,
  });

  const articleTitle = useMemo(() => {
    const match = inputText.match(/^#\s+(.+)$/m);
    return match ? match[1].trim() : "";
  }, [inputText]);

  const handleWorkspaceModeChange = useCallback(
    (mode: WorkspaceMode) => {
      setWorkspaceMode(mode);
      if (mode === "cover") {
        cover.ensureTitleFromArticle(articleTitle);
      }
    },
    [articleTitle, cover.ensureTitleFromArticle],
  );

  useEffect(() => {
    const saved = localStorage.getItem(uiStorageKeys.previewMode);
    if (saved === "phone" || saved === "wide") {
      setPreviewMode(saved);
    }
    // "0" 为关，其余（含缺失）默认开
    if (localStorage.getItem(uiStorageKeys.smartPaste) === "0") {
      setSmartPasteEnabled(false);
    }
  }, []);

  const updatePreviewMode = useCallback((mode: PreviewMode) => {
    setPreviewMode(mode);
    localStorage.setItem(uiStorageKeys.previewMode, mode);
  }, []);

  const onSmartPasteEnabledChange = useCallback((value: boolean) => {
    setSmartPasteEnabled(value);
    localStorage.setItem(uiStorageKeys.smartPaste, value ? "1" : "0");
  }, []);

  const updateEditorText = useCallback(
    (value: string | ((prev: string) => string)) => {
      setInputText(value);
      if (workspace.activePath) {
        workspace.markDirty();
      }
    },
    [workspace.activePath, workspace.markDirty],
  );

  const ingestImageFile = useCallback(
    async (file: File, alt?: string) => {
      try {
        const { id } = await imageLibrary.ingestFile(file, alt);
        return `![${alt || "图片"}](#${id})`;
      } catch (e) {
        showToast(e instanceof Error ? e.message : "图片处理失败", "error");
        throw e;
      }
    },
    [imageLibrary.ingestFile, showToast],
  );

  const markdownTools = useMarkdownTools({
    inputText,
    setInputText: updateEditorText,
    inputRef,
    fileInputRef,
    imageCounterRef,
    setImageMap,
    imageUrl,
    imageDesc,
    setImageUrl,
    setImageDesc,
    setShowImageModal,
    ingestImageFile,
    showToast,
  });

  const handleSmartPaste = useSmartPaste({
    enabled: smartPasteEnabled,
    ingestImageFile,
    inputRef,
    setInputText: updateEditorText,
    showToast,
  });

  const { isAiFormatting, handleAiFormat } = useAiFormat({
    inputText,
    setInputText: updateEditorText,
    aiProviderType: aiSettings.aiProviderType,
    aiBaseUrl: aiSettings.aiBaseUrl,
    aiApiKey: aiSettings.aiApiKey,
    aiModel: aiSettings.aiModel,
    setShowAiConfigModal: aiSettings.setShowAiConfigModal,
    showToast,
  });

  const handleImportMarkdown = useCallback(() => {
    mdFileInputRef.current?.click();
  }, []);

  const handleInsertModule = useCallback(
    (kind: ModuleSnippetKey) => {
      const snippet = MODULE_SNIPPETS[kind];
      const textarea = inputRef.current;
      if (!textarea) {
        updateEditorText((prev) => `${prev.trimEnd()}\n\n${snippet}`);
        return;
      }
      const scrollTop = textarea.scrollTop;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const before = inputText.slice(0, start);
      const after = inputText.slice(end);
      const needsNl = before.length > 0 && !before.endsWith("\n");
      const insert = `${needsNl ? "\n" : ""}${snippet}${after.startsWith("\n") ? "" : "\n"}`;
      const next = before + insert + after;
      const cursor = before.length + insert.length;
      updateEditorText(next);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const el = inputRef.current;
          if (!el) return;
          el.focus({ preventScroll: true });
          el.scrollTop = scrollTop;
          el.setSelectionRange(cursor, cursor);
        });
      });
    },
    [inputText, updateEditorText],
  );

  const handleMarkdownFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;

      try {
        const text = await file.text();
        if (
          inputText.trim() &&
          inputText !== sampleText &&
          !window.confirm(`用「${file.name}」覆盖当前编辑内容？`)
        ) {
          return;
        }
        updateEditorText(text);
        showToast(`已导入 ${file.name}`);
      } catch {
        showToast("导入失败，请重试", "error");
      }
    },
    [inputText, showToast, updateEditorText],
  );

  const currentTemplate =
    allTemplates.find((template) => template.id === currentTemplateId) || allTemplates[0];

  // 预览：从 IDB / 缓存解析 objectURL
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const map = await imageLibrary.ensureResolved(inputText);
        // 合并旧 imageMap 中的 base64，供尚未入库的短链预览
        if (imageMap.size > 0) {
          for (const [id, url] of imageMap) {
            if (!map.has(id)) map.set(id, url);
          }
        }
        if (!cancelled) setPreviewUrlMap(map);
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [inputText, imageLibrary.version, imageLibrary.ensureResolved, imageMap]);

  const processedMarkdown = useMemo(
    () => replaceImageRefs(inputText, previewUrlMap),
    [inputText, previewUrlMap],
  );

  /** 预览用 HTML（可含 blob: objectURL） */
  const previewHtml = useMemo(() => {
    if (!processedMarkdown.trim()) return "";
    return renderArticle(processedMarkdown, currentTemplate, formatTweaks);
  }, [processedMarkdown, currentTemplate, formatTweaks]);

  /** 复制 / 同步：dataURL 版，禁止 blob:；代码高亮转内联色并去掉预览装饰 */
  const buildExportHtml = useCallback(async () => {
    if (!inputText.trim()) return "";

    const exportMap = await imageLibrary.resolveForExport(inputText);
    let md = replaceImageRefs(inputText, exportMap);

    // 兼容旧 imageMap（会话内 base64，未写入 IDB）
    if (imageMap.size > 0) {
      md = md.replace(LEGACY_IMAGE_REF_RE, (match, alt: string, id: string) => {
        const b64 = imageMap.get(id);
        return b64 ? `![${alt}](${b64})` : match;
      });
    }

    let html = renderArticle(md, currentTemplate, formatTweaks);
    html = inlineHighlightHtml(html);
    // 剥离预览专用装饰（如 macOS 三点）
    html = html.replace(/<span[^>]*data-preview-only="1"[^>]*>[\s\S]*?<\/span>/gi, "");
    return html;
  }, [inputText, imageLibrary.resolveForExport, imageMap, currentTemplate, formatTweaks]);

  const handleCopy = useCallback(async () => {
    try {
      const html = await buildExportHtml();
      await copyToClipboard(html);
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : "复制失败，请重试", "error");
    }
  }, [buildExportHtml, copyToClipboard, showToast]);

  const openWeChatSync = useCallback(async () => {
    try {
      const html = await buildExportHtml();
      setSyncHtml(html);
      setShowWeChatModal(true);
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : "准备同步内容失败", "error");
    }
  }, [buildExportHtml, showToast]);

  /** 封面「用于同步」：导出已由 CoverWorkspace 写入 lastExport，再切回编辑并打开同步弹窗 */
  const handleUseCoverForSync = useCallback(
    async (dataUrl: string) => {
      setSyncCoverImage(dataUrl);
      setWorkspaceMode("compose");
      try {
        const html = await buildExportHtml();
        setSyncHtml(html);
        setShowWeChatModal(true);
        showToast("封面已用于同步，请确认草稿信息");
      } catch (e) {
        console.error(e);
        showToast(e instanceof Error ? e.message : "准备同步内容失败", "error");
      }
    },
    [buildExportHtml, showToast],
  );

  const handleCopyTitle = useCallback(async () => {
    if (!articleTitle) {
      showToast("暂无标题（请用 # 一级标题）", "error");
      return;
    }
    try {
      await navigator.clipboard.writeText(articleTitle);
      showToast("标题已复制");
    } catch {
      showToast("复制标题失败", "error");
    }
  }, [articleTitle, showToast]);

  return (
    <main className="min-h-screen flex flex-col neo-app-bg font-sans relative overflow-x-hidden">
      <Toast toast={toast} />

      <ImageInsertModal
        open={showImageModal}
        imageDesc={imageDesc}
        setImageDesc={setImageDesc}
        imageUrl={imageUrl}
        setImageUrl={setImageUrl}
        onClose={() => setShowImageModal(false)}
        onLocalImage={markdownTools.handleLocalImage}
        onOnlineImage={markdownTools.handleOnlineImage}
      />

      <AiConfigModal
        open={aiSettings.showAiConfigModal}
        aiProviderType={aiSettings.aiProviderType}
        setAiProviderType={aiSettings.setAiProviderType}
        aiBaseUrl={aiSettings.aiBaseUrl}
        setAiBaseUrl={aiSettings.setAiBaseUrl}
        aiApiKey={aiSettings.aiApiKey}
        setAiApiKey={aiSettings.setAiApiKey}
        aiModel={aiSettings.aiModel}
        setAiModel={aiSettings.setAiModel}
        onClose={() => aiSettings.setShowAiConfigModal(false)}
        onSave={aiSettings.saveAiSettings}
        onClear={aiSettings.clearAiSettings}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={markdownTools.handleFileChange}
        className="hidden"
      />

      <input
        ref={mdFileInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        onChange={handleMarkdownFileChange}
        className="hidden"
      />

      <WeChatSyncModal
        open={showWeChatModal}
        onClose={() => setShowWeChatModal(false)}
        html={syncHtml}
        markdown={inputText}
        title={articleTitle}
        config={wechatSettings.wechatConfig}
        onSaveConfig={wechatSettings.updateConfig}
        showToast={showToast}
        initialCoverImage={syncCoverImage ?? cover.config.lastExportDataUrl}
      />

      <div className="h-screen flex flex-col overflow-hidden shrink-0">
        <AppHeader
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          onShowWeChatSync={openWeChatSync}
          onCopy={handleCopy}
          onSave={workspace.rootName ? workspace.saveCurrent : undefined}
          canSave={Boolean(workspace.activePath)}
          isSaving={workspace.isBusy}
          dirty={workspace.dirty}
          hasContent={Boolean(inputText.trim())}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          articleTitle={articleTitle}
          wordCount={wordCount}
          onCopyTitle={handleCopyTitle}
          workspaceMode={workspaceMode}
          onWorkspaceModeChange={handleWorkspaceModeChange}
        />

        <div className="flex-1 w-full mx-auto p-1.5 sm:p-2 overflow-hidden">
          {workspaceMode === "cover" ? (
            <CoverWorkspace
              cover={cover}
              articleTitle={articleTitle}
              onUseForSync={handleUseCoverForSync}
              showToast={showToast}
            />
          ) : (
            <div className="flex h-full min-h-0 w-full flex-col gap-1.5 sm:gap-2 md:flex-row md:gap-0">
              <WorkspacePane
                activeTab={activeTab}
                supported={workspace.supported}
                rootName={workspace.rootName}
                files={workspace.files}
                activePath={workspace.activePath}
                dirty={workspace.dirty}
                isBusy={workspace.isBusy}
                lastSavedAt={workspace.lastSavedAt}
                lastVersionPath={workspace.lastVersionPath}
                onOpenFolder={workspace.openFolder}
                onCloseFolder={workspace.closeFolder}
                onSelectFile={workspace.selectFile}
                onSave={workspace.saveCurrent}
              />

              <MarkdownEditorPane
                activeTab={activeTab}
                inputText={inputText}
                setInputText={updateEditorText}
                inputRef={inputRef}
                onInputScroll={handleInputScroll}
                onPaste={handleSmartPaste}
                wordCount={wordCount}
                paneWidth={paneWidthsHydrated ? paneWidths.editor : undefined}
                insertMarkdown={markdownTools.insertMarkdown}
                insertHeading={markdownTools.insertHeading}
                insertList={markdownTools.insertList}
                insertTable={markdownTools.insertTable}
                insertHighlight={markdownTools.insertHighlight}
                insertSuperscript={markdownTools.insertSuperscript}
                insertSubscript={markdownTools.insertSubscript}
                insertCodeBlock={markdownTools.insertCodeBlock}
                insertLink={markdownTools.insertLink}
                insertImage={markdownTools.insertImage}
                onAiFormat={handleAiFormat}
                isAiFormatting={isAiFormatting}
                onOpenAiConfig={() => aiSettings.setShowAiConfigModal(true)}
                onRestoreSample={() => updateEditorText(sampleText)}
                onImportMarkdown={handleImportMarkdown}
                onInsertModule={handleInsertModule}
              />

              <ResizeHandle
                label="拖拽调节编辑区与预览区宽度，双击恢复默认"
                onDrag={resizeEditorPreview}
                onReset={resetPaneWidths}
              />

              <PreviewPane
                activeTab={activeTab}
                previewRef={previewRef}
                onPreviewScroll={handlePreviewScroll}
                outputHtml={previewHtml}
                previewMode={previewMode}
                onPreviewModeChange={updatePreviewMode}
                paneWidth={paneWidthsHydrated ? paneWidths.preview : undefined}
                minPaneWidth={MIN_PANE_WIDTHS.preview}
              />

              <ResizeHandle
                label="拖拽调节预览区与设置区宽度，双击恢复默认"
                onDrag={resizePreviewSettings}
                onReset={resetPaneWidths}
              />

              <SettingsPane
                activeTab={activeTab}
                allTemplatesCount={allTemplates.length}
                groupedTemplates={groupedTemplates}
                currentCategory={currentCategory}
                setCurrentCategory={setCurrentCategory}
                currentTemplateId={currentTemplateId}
                setCurrentTemplateId={setCurrentTemplateId}
                formatTweaks={formatTweaks}
                setFormatTweaks={setFormatTweaks}
                onResetFormatTweaks={resetFormatTweaks}
                syncScroll={syncScroll}
                setSyncScroll={setSyncScroll}
                smartPasteEnabled={smartPasteEnabled}
                onSmartPasteEnabledChange={onSmartPasteEnabledChange}
                favorites={favorites}
                recent={recent}
                onToggleFavorite={handleToggleFavorite}
                onSelectTemplate={handleSelectTemplate}
                paneWidth={paneWidthsHydrated ? paneWidths.settings : undefined}
                onClearImageCache={async () => {
                  await imageLibrary.clearAll();
                  setPreviewUrlMap(new Map());
                  showToast("已清除本地图片缓存");
                }}
              />
            </div>
          )}
        </div>

        <AppFooter />
      </div>
    </main>
  );
}
