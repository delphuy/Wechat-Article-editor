import {
  CheckSquare,
  Code2,
  FileText,
  FileUp,
  Highlighter,
  Image as ImageIcon,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Settings,
  Sparkles,
  Subscript,
  Superscript,
  Table,
} from "lucide-react";
import type React from "react";
import type { ActiveTab, WordCount } from "../_types/formatter";

type MarkdownEditorPaneProps = {
  activeTab: ActiveTab;
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onInputScroll: (e: React.UIEvent<HTMLTextAreaElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  /** 桌面端固定像素宽（可拖拽调节） */
  paneWidth?: number;
  wordCount: WordCount;
  insertMarkdown: (prefix: string, suffix?: string, placeholder?: string) => void;
  insertHeading: (level: number) => void;
  insertList: (type: "ul" | "ol" | "tl") => void;
  insertTable: () => void;
  insertHighlight: () => void;
  insertSuperscript: () => void;
  insertSubscript: () => void;
  insertCodeBlock: () => void;
  insertLink: () => void;
  insertImage: () => void;
  onAiFormat: () => void;
  isAiFormatting: boolean;
  onOpenAiConfig: () => void;
  onRestoreSample: () => void;
  onImportMarkdown: () => void;
  onInsertModule?: (
    kind: "steps" | "timeline" | "tip" | "warning" | "success" | "chat" | "intro" | "stats",
  ) => void;
};

export function MarkdownEditorPane({
  activeTab,
  inputText,
  setInputText,
  inputRef,
  onInputScroll,
  onPaste,
  wordCount,
  insertMarkdown,
  insertHeading,
  insertList,
  insertTable,
  insertHighlight,
  insertSuperscript,
  insertSubscript,
  insertCodeBlock,
  insertLink,
  insertImage,
  onAiFormat,
  isAiFormatting,
  onOpenAiConfig,
  onRestoreSample,
  onImportMarkdown,
  onInsertModule,
  paneWidth,
}: MarkdownEditorPaneProps) {
  return (
    <div
      className={`min-w-0 flex-col neo-panel overflow-hidden max-md:w-full ${activeTab === "input" ? "flex" : "hidden md:flex"} ${
        paneWidth == null ? "flex-[1.2]" : "md:shrink-0"
      }`}
      style={
        paneWidth != null
          ? { width: paneWidth, flex: `0 0 ${paneWidth}px` }
          : undefined
      }
    >
      <div className="neo-strip px-2.5 py-1.5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between shrink-0 min-w-0">
        <span className="text-xs font-semibold text-(--neo-on-header) flex items-center gap-1.5 shrink-0 min-w-0">
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Markdown</span>
        </span>
        <div className="flex flex-wrap items-center gap-1 justify-end w-full sm:w-auto">
          <button
            type="button"
            onClick={onImportMarkdown}
            className="neo-button neo-button-ghost text-xs px-2 py-1 flex items-center gap-1 whitespace-nowrap shrink-0"
            title="导入 Markdown 文件"
          >
            <FileUp className="w-3.5 h-3.5 shrink-0" />
            导入
          </button>
          <button
            type="button"
            onClick={onAiFormat}
            className="neo-button neo-button-pink text-xs px-2 py-1 flex items-center gap-1 whitespace-nowrap shrink-0"
            disabled={!inputText.trim() || isAiFormatting}
            title="使用 AI 一键优化当前 Markdown 排版结构"
          >
            {isAiFormatting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
            )}
            {isAiFormatting ? "排版中…" : "AI 排版"}
          </button>
          <button
            type="button"
            onClick={onOpenAiConfig}
            className="neo-button neo-button-ghost p-1 shrink-0"
            title="配置 AI 服务"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRestoreSample}
            className="neo-button neo-button-secondary text-xs px-2 py-1 whitespace-nowrap shrink-0"
            title="恢复示例 Markdown"
          >
            示例
          </button>
        </div>
      </div>

      <div className="bg-(--neo-surface) px-2 py-1.5 border-b border-(--neo-line) flex flex-wrap items-center gap-x-1 gap-y-1 shrink-0 overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => insertHeading(1)}
            className="neo-toolbar-button p-1 text-xs"
            title="一级标题"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => insertHeading(2)}
            className="neo-toolbar-button p-1 text-xs"
            title="二级标题"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => insertHeading(3)}
            className="neo-toolbar-button p-1 text-xs"
            title="三级标题"
          >
            H3
          </button>
          <div className="w-px h-3.5 bg-(--neo-line) mx-0.5" />
          <button
            type="button"
            onClick={() => insertMarkdown("**", "**", "加粗")}
            className="neo-toolbar-button p-1 font-bold text-xs"
            title="加粗"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("*", "*", "斜体")}
            className="neo-toolbar-button p-1 italic font-serif text-xs"
            title="斜体"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("~~", "~~", "删除线")}
            className="neo-toolbar-button p-1 line-through text-xs"
            title="删除线"
          >
            S
          </button>
          <button
            type="button"
            onClick={insertHighlight}
            className="neo-toolbar-button p-1 text-amber-600"
            title="文本高亮"
          >
            <Highlighter className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-px h-4 bg-(--neo-line) mx-0.5 shrink-0" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => insertList("ul")}
            className="neo-toolbar-button p-1"
            title="无序列表"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertList("ol")}
            className="neo-toolbar-button p-1"
            title="有序列表"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertList("tl")}
            className="neo-toolbar-button p-1"
            title="任务列表"
          >
            <CheckSquare className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-px h-4 bg-(--neo-line) mx-0.5 shrink-0" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={insertLink}
            className="neo-toolbar-button p-1"
            title="插入链接"
          >
            <LinkIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={insertImage}
            className="neo-toolbar-button p-1"
            title="插入图片"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={insertTable}
            className="neo-toolbar-button p-1"
            title="插入表格"
          >
            <Table className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("---\n", "", "")}
            className="neo-toolbar-button p-1"
            title="分隔线"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-px h-4 bg-(--neo-line) mx-0.5 shrink-0" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => insertMarkdown("`", "`", "代码")}
            className="neo-toolbar-button p-1 font-mono text-xs"
            title="行内代码"
          >
            {"</>"}
          </button>
          <button
            type="button"
            onClick={insertCodeBlock}
            className="neo-toolbar-button p-1"
            title="代码块"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown("> ", "", "引用内容")}
            className="neo-toolbar-button p-1"
            title="引用块"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={insertSuperscript}
            className="neo-toolbar-button p-1"
            title="上标"
          >
            <Superscript className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={insertSubscript}
            className="neo-toolbar-button p-1"
            title="下标"
          >
            <Subscript className="w-3.5 h-3.5" />
          </button>
        </div>

        {onInsertModule && (
          <>
            <div className="w-px h-4 bg-(--neo-line) mx-0.5 shrink-0" />
            <div className="flex items-center gap-0.5 flex-wrap">
              {(
                [
                  ["steps", "步骤"],
                  ["timeline", "时间线"],
                  ["tip", "提示"],
                  ["warning", "注意"],
                  ["success", "成功"],
                  ["chat", "对话"],
                  ["intro", "导读"],
                  ["stats", "数据"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onInsertModule(key)}
                  className="neo-toolbar-button px-1.5 py-1 text-[10px]"
                  title={`插入${label}模块（复制可保留）`}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <textarea
        ref={inputRef}
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        onScroll={onInputScroll}
        onPaste={onPaste}
        className="flex-1 w-full p-3 resize-none focus:outline-none text-(--neo-ink) leading-relaxed font-mono text-[13px] bg-(--neo-surface) overflow-y-auto custom-scrollbar"
        placeholder="粘贴或导入 Markdown… 支持 # 标题、列表、引用、代码、图片"
      />

      <div className="bg-(--neo-section-header) px-2.5 py-1 border-t border-(--neo-line) flex items-center justify-between text-[11px] neo-text-muted shrink-0">
        <div className="flex items-center gap-3">
          <span>
            字符 <strong className="text-(--neo-ink)">{wordCount.chars}</strong>
          </span>
          <span>
            字数 <strong className="text-(--neo-ink)">{wordCount.words}</strong>
          </span>
          <span>
            约 <strong className="text-(--neo-ink)">{wordCount.readTime}</strong> 分钟
          </span>
        </div>
        <span className="hidden sm:inline">可粘贴图片</span>
      </div>
    </div>
  );
}
