import { generateText } from "ai";
import { openRouterConfig } from "../../../_lib/formatter-constants";
import type { AiProviderType } from "../../../_types/formatter";
import {
  createLanguageModel,
  mapProviderError,
  normalizeBaseUrl,
  resolveProvider,
} from "../_shared";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const providerType = resolveProvider(body.providerType as AiProviderType | undefined);
    const apiKey = String(body.apiKey || "").trim();
    const model = String(body.model || "").trim();
    const rawBaseUrl = String(body.baseUrl || "").trim();
    const baseUrl = normalizeBaseUrl(rawBaseUrl || openRouterConfig.baseUrl);

    if (!apiKey || !model) {
      return Response.json({ ok: false, error: "请填写 API Key 和模型名称" }, { status: 400 });
    }

    if (providerType !== "openrouter" && !rawBaseUrl) {
      return Response.json({ ok: false, error: "请填写 API 地址" }, { status: 400 });
    }

    const languageModel = createLanguageModel({
      providerType,
      baseUrl,
      apiKey,
      model,
    });

    const result = await generateText({
      model: languageModel,
      prompt: "只回复一个字：ok",
      maxOutputTokens: 16,
      temperature: 0,
    });

    const text = (result.text || "").trim();
    return Response.json({
      ok: true,
      message: text ? `连接成功：${text.slice(0, 40)}` : "连接成功",
    });
  } catch (err: unknown) {
    console.error("AI test error:", err);
    const mapped = mapProviderError(err);
    return Response.json(
      { ok: false, error: mapped.error, details: mapped.details },
      { status: mapped.status },
    );
  }
}
