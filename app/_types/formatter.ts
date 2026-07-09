export type ActiveTab = "files" | "input" | "preview" | "settings";

export type AiProviderType = "openrouter" | "openai" | "anthropic";

export type H1LayoutType = "left" | "center" | "right";

export type FormatTweaks = {
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  firstLineIndent: boolean;
  pagePaddingTop: number;
  pagePaddingRight: number;
  pagePaddingBottom: number;
  pagePaddingLeft: number;
  letterSpacing: number;
  imageRadius: number;
  themeColor?: string;
  h1Layout: H1LayoutType;
  h2Layout: H1LayoutType;
};

export type OpenRouterModel = {
  id: string;
  name: string;
  description: string;
  contextLength: number;
  promptPrice: string;
  completionPrice: string;
  isFree: boolean;
};

export type ToastType = "success" | "error";

export type ToastState = {
  message: string;
  type: ToastType;
} | null;

export type WordCount = {
  chars: number;
  words: number;
  lines: number;
  readTime: number;
};

export type PreviewMode = "phone" | "wide";
export type WorkspaceMode = "compose" | "cover";

