import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { openRouterConfig } from "../../_lib/formatter-constants";
import type { AiProviderType } from "../../_types/formatter";

export function normalizeBaseUrl(raw: string): string {
  let url = raw.trim().replace(/\/+$/, "");
  url = url.replace(/\/chat\/completions$/i, "");
  return url;
}

export function resolveProvider(providerType?: string): AiProviderType {
  if (providerType === "anthropic" || providerType === "openai") {
    return providerType;
  }
  return "openrouter";
}

export function createLanguageModel(params: {
  providerType: AiProviderType;
  baseUrl: string;
  apiKey: string;
  model: string;
}) {
  const baseURL = normalizeBaseUrl(params.baseUrl || openRouterConfig.baseUrl);
  const apiKey = params.apiKey.trim();
  const model = params.model.trim();

  if (params.providerType === "anthropic") {
    return createAnthropic({ apiKey, baseURL })(model);
  }

  // OpenRouter / OpenAI / 兼容网关统一走 Chat Completions
  return createOpenAI({ apiKey, baseURL }).chat(model);
}

export function mapProviderError(err: unknown): {
  status: number;
  error: string;
  details?: string;
} {
  const message = err instanceof Error ? err.message : String(err);
  const details = message.slice(0, 300) || undefined;

  if (/auth|api key|unauthorized|401|invalid.*key/i.test(message)) {
    return { status: 401, error: "API Key 无效或无权限，请检查后重试", details };
  }
  if (/model|not found|404/i.test(message)) {
    return { status: 400, error: "模型不可用，请检查模型名称或 API 地址", details };
  }
  if (/quota|credit|billing|insufficient|payment|429|rate limit/i.test(message)) {
    return { status: 429, error: "额度不足或请求过于频繁", details };
  }
  if (/fetch failed|ECONNREFUSED|ENOTFOUND|network|timeout|ECONNRESET/i.test(message)) {
    return { status: 502, error: "无法连接模型服务，请检查 API 地址与网络", details };
  }
  return { status: 500, error: "AI 服务异常，请稍后重试", details };
}
