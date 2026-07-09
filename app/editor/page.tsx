"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef, useState, type ChangeEvent } from "react";
import { AppFooter } from "../_components/app-footer";
import { AppHeader } from "../_components/app-header";
import { MarkdownEditorPane } from "../_components/markdown-editor-pane";
import { PreviewPane } from "../_components/preview-pane";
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
import { useAiFormat } from "../_hooks/use-ai-format";
import { useAiSettings } from "../_hooks/use-ai-settings";
import { useClipboardCopy } from "../_hooks/use-clipboard-copy";
import { useMarkdownTools } from "../_hooks/use-markdown-tools";
import { useScrollSync } from "../_hooks/use-scroll-sync";
import { useTemplatePrefs } from "../_hooks/use-template-prefs";
import { useTheme } from "../_hooks/use-theme";
import { useToast } from "../_hooks/use-toast";
import { useWeChatSettings } from "../_hooks/use-wechat-settings";
import { useWordCount } from "../_hooks/use-word-count";
import { useWorkspace } from "../_hooks/use-workspace";
import { MODULE_SNIPPETS, type ModuleSnippetKey } from "../_lib/fun-blocks";
import { sampleText } from "../_lib/formatter-constants";
import type { ActiveTab, FormatTweaks } from "../_types/formatter";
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

export default function EditorPage() {
  const [inputText, setInputText] = useState(sampleText);
  const [activeTab, setActiveTab] = useState<ActiveTab>("input");
  const [showImageModal, setShowImageModal] = useState(false);
  const [showWeChatModal, setShowWeChatModal] = useState(false);
  const [imageMap, setImageMap] = useState<Map<string, string>>(new Map());
  const [imageUrl, setImageUrl] = useState("");
  const [imageDesc, setImageDesc] = useState("");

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

  const workspace = useWorkspace({
    inputText,
    setInputText,
    showToast,
  });

  const articleTitle = useMemo(() => {
    const match = inputText.match(/^#\s+(.+)$/m);
    return match ? match[1].trim() : "";
  }, [inputText]);

  const updateEditorText = useCallback(
    (value: string | ((prev: string) => string)) => {
      setInputText(value);
      if (workspace.activePath) {
        workspace.markDirty();
      }
    },
    [workspace.activePath, workspace.markDirty],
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

  const processedMarkdown = useMemo(() => {
    return inputText.replace(/!\[(.*?)\]\(#(img-\d+)\)/g, (match, alt, imageId) => {
      const base64 = imageMap.get(imageId);
      return base64 ? `![${alt}](${base64})` : match;
    });
  }, [inputText, imageMap]);

  /** 复制 / 同步用完整 HTML（趣味块导出为可横滑 / details 结构） */
  const outputHtml = useMemo(() => {
    if (!processedMarkdown.trim()) return "";
    return renderArticle(processedMarkdown, currentTemplate, formatTweaks);
  }, [processedMarkdown, currentTemplate, formatTweaks]);

  const handleCopy = () => {
    copyToClipboard(outputHtml);
  };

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
        html={outputHtml}
        markdown={inputText}
        title={articleTitle}
        config={wechatSettings.wechatConfig}
        onSaveConfig={wechatSettings.updateConfig}
        showToast={showToast}
      />

      <div className="h-screen flex flex-col overflow-hidden shrink-0">
        <AppHeader
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          onShowWeChatSync={() => {
            setShowWeChatModal(true);
          }}
          onCopy={handleCopy}
          onSave={workspace.rootName ? workspace.saveCurrent : undefined}
          canSave={Boolean(workspace.activePath)}
          isSaving={workspace.isBusy}
          dirty={workspace.dirty}
          hasContent={Boolean(inputText.trim())}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <div className="flex-1 w-full mx-auto p-1.5 sm:p-2 overflow-hidden">
          <div className="flex flex-col md:flex-row gap-1.5 sm:gap-2 h-full">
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
              onPaste={markdownTools.handlePaste}
              wordCount={wordCount}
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

            <PreviewPane
              activeTab={activeTab}
              previewRef={previewRef}
              onPreviewScroll={handlePreviewScroll}
              outputHtml={outputHtml}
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
            />
          </div>
        </div>

        <AppFooter />
      </div>
    </main>
  );
}
