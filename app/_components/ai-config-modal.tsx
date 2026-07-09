import { Check, ExternalLink, Loader2, PlugZap, Search } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { openRouterConfig } from "../_lib/formatter-constants";
import { useBackdropCloser } from "../_lib/modal-backdrop";
import type { AiProviderType, OpenRouterModel } from "../_types/formatter";

let cachedModels: OpenRouterModel[] | null = null;
let pendingModelsRequest: Promise<OpenRouterModel[]> | null = null;

const loadOpenRouterModels = async () => {
  if (cachedModels) return cachedModels;

  pendingModelsRequest ??= fetch("/api/openrouter-models").then(async (res) => {
    const data = (await res.json().catch(() => null)) as {
      models?: OpenRouterModel[];
      error?: string;
    } | null;

    if (!res.ok) {
      throw new Error(data?.error || "模型列表加载失败");
    }

    cachedModels = data?.models || [];
    return cachedModels;
  });

  try {
    return await pendingModelsRequest;
  } finally {
    pendingModelsRequest = null;
  }
};

const formatContextLength = (contextLength: number) => {
  if (!contextLength) return "未知";
  if (contextLength >= 1000000) return `${(contextLength / 1000000).toFixed(1)}M`;
  if (contextLength >= 1000) return `${Math.round(contextLength / 1000)}K`;

  return `${contextLength}`;
};

const formatModelPrice = (model: OpenRouterModel) => {
  if (model.isFree) return "免费";

  const promptPrice = Number(model.promptPrice) * 1000000;
  const completionPrice = Number(model.completionPrice) * 1000000;
  if (
    !Number.isFinite(promptPrice) ||
    !Number.isFinite(completionPrice) ||
    promptPrice <= 0 ||
    completionPrice <= 0
  ) {
    return "价格见 OpenRouter";
  }

  return `$${promptPrice.toFixed(3)} / $${completionPrice.toFixed(3)} 每 1M tokens`;
};

type ProviderDraft = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

const emptyDraft: ProviderDraft = {
  baseUrl: "",
  apiKey: "",
  model: "",
};

const providerBaseUrlPlaceholders: Record<AiProviderType, string> = {
  openrouter: openRouterConfig.baseUrl,
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
};

const createEmptyProviderDrafts = (): Record<AiProviderType, ProviderDraft> => ({
  openrouter: {
    ...emptyDraft,
    baseUrl: openRouterConfig.baseUrl,
  },
  openai: { ...emptyDraft },
  anthropic: { ...emptyDraft },
});

type AiConfigModalProps = {
  open: boolean;
  aiProviderType: AiProviderType;
  setAiProviderType: React.Dispatch<React.SetStateAction<AiProviderType>>;
  aiBaseUrl: string;
  setAiBaseUrl: React.Dispatch<React.SetStateAction<string>>;
  aiApiKey: string;
  setAiApiKey: React.Dispatch<React.SetStateAction<string>>;
  aiModel: string;
  setAiModel: React.Dispatch<React.SetStateAction<string>>;
  onClose: () => void;
  onSave: () => boolean | undefined;
  onClear: () => void;
};

export function AiConfigModal({
  open,
  aiProviderType,
  setAiProviderType,
  aiBaseUrl,
  setAiBaseUrl,
  aiApiKey,
  setAiApiKey,
  aiModel,
  setAiModel,
  onClose,
  onSave,
  onClear,
}: AiConfigModalProps) {
  const [models, setModels] = useState<OpenRouterModel[]>(cachedModels || []);
  const [modelQuery, setModelQuery] = useState("");
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const isOpenRouter = aiProviderType === "openrouter";
  const [providerDrafts, setProviderDrafts] = useState<Record<AiProviderType, ProviderDraft>>(() =>
    createEmptyProviderDrafts(),
  );

  useEffect(() => {
    if (!open) return;

    setTestStatus(null);
    setProviderDrafts((prev) => ({
      ...prev,
      [aiProviderType]: {
        baseUrl: aiBaseUrl,
        apiKey: aiApiKey,
        model: aiModel,
      },
    }));
  }, [open, aiProviderType, aiBaseUrl, aiApiKey, aiModel]);

  useEffect(() => {
    if (!open || !isOpenRouter || cachedModels) return;

    let cancelled = false;
    setIsLoadingModels(true);
    setModelsError("");

    loadOpenRouterModels()
      .then((loadedModels) => {
        if (!cancelled) setModels(loadedModels);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setModelsError(err instanceof Error ? err.message : "模型列表加载失败");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingModels(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, isOpenRouter]);

  const filteredModels = useMemo(() => {
    const query = modelQuery.trim().toLowerCase();
    if (!query) return models.slice(0, 80);

    return models
      .filter((model) => {
        return model.name.toLowerCase().includes(query) || model.id.toLowerCase().includes(query);
      })
      .slice(0, 80);
  }, [models, modelQuery]);

  const handleClear = () => {
    setModelQuery("");
    setTestStatus(null);
    setProviderDrafts(createEmptyProviderDrafts());
    onClear();
  };

  const syncCurrentDraft = (patch: Partial<ProviderDraft>) => {
    setProviderDrafts((prev) => ({
      ...prev,
      [aiProviderType]: {
        ...prev[aiProviderType],
        ...patch,
      },
    }));
  };

  const handleBaseUrlChange = (value: string) => {
    setAiBaseUrl(value);
    syncCurrentDraft({ baseUrl: value });
    setTestStatus(null);
  };

  const handleApiKeyChange = (value: string) => {
    setAiApiKey(value);
    syncCurrentDraft({ apiKey: value });
    setTestStatus(null);
  };

  const handleModelChange = (value: string) => {
    setAiModel(value);
    syncCurrentDraft({ model: value });
    setTestStatus(null);
  };

  const handleProviderChange = (provider: AiProviderType) => {
    if (provider === aiProviderType) return;

    const nextDrafts = {
      ...providerDrafts,
      [aiProviderType]: {
        baseUrl: aiBaseUrl,
        apiKey: aiApiKey,
        model: aiModel,
      },
    };
    const targetDraft = nextDrafts[provider];
    const targetBaseUrl =
      provider === "openrouter"
        ? targetDraft.baseUrl || openRouterConfig.baseUrl
        : targetDraft.baseUrl;

    setProviderDrafts(nextDrafts);
    setAiProviderType(provider);
    setAiBaseUrl(targetBaseUrl);
    setAiApiKey(targetDraft.apiKey);
    setAiModel(targetDraft.model);
    setTestStatus(null);
  };

  const handleTest = async () => {
    const trimmedBaseUrl = aiBaseUrl.trim();
    const trimmedApiKey = aiApiKey.trim();
    const trimmedModel = aiModel.trim();

    if (!trimmedApiKey || !trimmedModel || (!isOpenRouter && !trimmedBaseUrl)) {
      setTestStatus({ type: "error", message: "请先填写 API 地址、API Key 和模型名称" });
      return;
    }

    setIsTesting(true);
    setTestStatus(null);
    try {
      const res = await fetch("/api/ai-format/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerType: aiProviderType,
          baseUrl: trimmedBaseUrl || openRouterConfig.baseUrl,
          apiKey: trimmedApiKey,
          model: trimmedModel,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
        details?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        const msg = data?.error || "连接测试失败";
        setTestStatus({
          type: "error",
          message: data?.details ? `${msg}（${data.details}）` : msg,
        });
        return;
      }

      setTestStatus({ type: "success", message: data.message || "连接成功" });
    } catch {
      setTestStatus({ type: "error", message: "网络错误，无法完成连接测试" });
    } finally {
      setIsTesting(false);
    }
  };

  const backdrop = useBackdropCloser(onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center neo-modal-backdrop"
      onMouseDown={backdrop.onMouseDown}
      onClick={backdrop.onClick}
    >
      <div
        className="neo-modal flex flex-col max-w-2xl w-full mx-4 transform transition-all max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center px-5 py-4 shrink-0 border-b border-(--neo-line)">
          <h3 className="text-lg font-semibold text-(--neo-ink)">AI 服务配置</h3>
          <p className="text-sm neo-text-muted mt-1">
            支持 OpenRouter、OpenAI / Anthropic 兼容 API
          </p>
        </div>

        <div className="flex-1 overflow-y-auto neo-scrollbar p-5 py-4 space-y-3.5">
          <div>
            <label className="block text-sm font-medium text-(--neo-ink) mb-1.5">API 类型</label>
            <div className="grid grid-cols-3 gap-1.5 bg-(--neo-section-header) border border-(--neo-line) rounded-lg p-1.5">
              <button
                type="button"
                onClick={() => handleProviderChange("openrouter")}
                className={`py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-md ${
                  isOpenRouter ? "neo-tab neo-tab-active" : "neo-tab"
                }`}
              >
                OpenRouter
              </button>
              <button
                type="button"
                onClick={() => handleProviderChange("openai")}
                className={`py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-md ${
                  aiProviderType === "openai" ? "neo-tab neo-tab-active" : "neo-tab"
                }`}
              >
                OpenAI
              </button>
              <button
                type="button"
                onClick={() => handleProviderChange("anthropic")}
                className={`py-2 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-md ${
                  aiProviderType === "anthropic" ? "neo-tab neo-tab-active" : "neo-tab"
                }`}
              >
                Anthropic
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-1">
              <label className="block text-sm font-medium text-(--neo-ink)">API 地址</label>
              {isOpenRouter && (
                <button
                  type="button"
                  onClick={() => handleBaseUrlChange(openRouterConfig.baseUrl)}
                  className="text-xs font-medium text-(--neo-accent) hover:underline"
                >
                  恢复默认
                </button>
              )}
            </div>
            <input
              type="text"
              value={aiBaseUrl}
              readOnly={isOpenRouter}
              onChange={(e) => handleBaseUrlChange(e.target.value)}
              className={`neo-input w-full px-3 py-2 text-sm ${isOpenRouter ? "bg-(--neo-section-header)" : ""}`}
              placeholder={providerBaseUrlPlaceholders[aiProviderType]}
              autoComplete="off"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-1">
              <label className="block text-sm font-medium text-(--neo-ink)">API Key</label>
              {isOpenRouter && (
                <a
                  href={openRouterConfig.apiKeyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-(--neo-accent) hover:underline inline-flex items-center gap-1"
                >
                  获取 OpenRouter API Key
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="password"
              value={aiApiKey}
              onChange={(e) => handleApiKeyChange(e.target.value)}
              className="neo-input w-full px-3 py-2 text-sm"
              placeholder="粘贴你的 API Key"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-(--neo-ink) mb-1">
              {isOpenRouter ? "已选模型" : "模型名称"}
            </label>
            <input
              type="text"
              value={aiModel}
              onChange={(e) => handleModelChange(e.target.value)}
              className="neo-input w-full px-3 py-2 text-sm"
              placeholder={
                isOpenRouter
                  ? "选择下方模型，或手动输入模型 ID"
                  : aiProviderType === "anthropic"
                    ? "claude-sonnet-4-5"
                    : "gpt-4o 或自定义模型名称"
              }
              autoComplete="off"
            />
          </div>

          {isOpenRouter && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label className="block text-sm font-medium text-(--neo-ink)">搜索模型</label>
                <a
                  href={openRouterConfig.modelsPageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-(--neo-accent) hover:underline inline-flex items-center gap-1"
                >
                  浏览模型库
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--neo-muted)" />
                <input
                  type="text"
                  value={modelQuery}
                  onChange={(e) => setModelQuery(e.target.value)}
                  className="neo-input w-full pl-9 pr-3 py-2 text-sm"
                  placeholder="输入模型名称或 ID，例如 qwen、gemini、:free"
                  autoComplete="off"
                />
              </div>

              <div className="border border-(--neo-line) rounded-lg bg-(--neo-surface) max-h-52 overflow-y-auto custom-scrollbar">
                {isLoadingModels && (
                  <div className="p-3 text-sm text-(--neo-ink) flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    正在加载模型列表
                  </div>
                )}

                {!isLoadingModels && modelsError && (
                  <div className="p-3 space-y-1">
                    <p className="text-sm text-(--neo-ink)">{modelsError}</p>
                    <p className="text-xs neo-text-muted">仍可在上方手动输入模型 ID。</p>
                  </div>
                )}

                {!isLoadingModels && !modelsError && filteredModels.length === 0 && (
                  <div className="p-3 text-sm text-(--neo-ink)">没有匹配的模型，可手动输入。</div>
                )}

                {!isLoadingModels &&
                  !modelsError &&
                  filteredModels.map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => handleModelChange(model.id)}
                      className={`w-full text-left p-2.5 border-b border-(--neo-line) last:border-b-0 hover:bg-(--neo-section-header) ${
                        aiModel === model.id ? "bg-(--neo-accent-soft)" : ""
                      }`}
                      title={model.description}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-(--neo-ink) truncate">
                              {model.name}
                            </span>
                            {aiModel === model.id && (
                              <Check className="w-4 h-4 shrink-0 text-(--neo-accent)" />
                            )}
                          </div>
                          <p className="text-xs neo-text-muted break-all">{model.id}</p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium border border-(--neo-line) ${
                              model.isFree
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-(--neo-section-header) text-(--neo-ink)"
                            }`}
                          >
                            {model.isFree ? "免费" : "付费"}
                          </span>
                          <p className="text-[10px] neo-text-muted">
                            {formatContextLength(model.contextLength)} ctx
                          </p>
                        </div>
                      </div>
                      <p className="text-[10px] neo-text-muted mt-1">{formatModelPrice(model)}</p>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {testStatus && (
            <div
              className={`rounded-lg border px-3 py-2 text-sm ${
                testStatus.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  : "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
              }`}
            >
              {testStatus.message}
            </div>
          )}

          <p className="text-xs leading-relaxed neo-text-muted">
            配置只保存在当前浏览器本地，排版时会临时发送到服务端调用模型服务。
            {isOpenRouter && " 模型列表来自 OpenRouter，免费模型优先展示。"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 p-4 pt-3 shrink-0 border-t border-(--neo-line)">
          <button
            type="button"
            onClick={handleTest}
            disabled={isTesting}
            className="neo-button neo-button-ghost px-3 py-2 text-sm inline-flex items-center gap-1.5"
          >
            {isTesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlugZap className="w-4 h-4" />
            )}
            {isTesting ? "测试中…" : "测试连接"}
          </button>
          <button
            type="button"
            onClick={() => onSave()}
            className="neo-button neo-button-primary flex-1 min-w-[7rem] py-2 text-sm"
          >
            保存配置
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="neo-button neo-button-secondary px-3 py-2 text-sm"
          >
            清空
          </button>
          <button
            type="button"
            onClick={onClose}
            className="neo-button neo-button-ghost px-3 py-2 text-sm"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
