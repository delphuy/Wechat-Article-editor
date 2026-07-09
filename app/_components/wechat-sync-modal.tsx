import {
  ExternalLink,
  HelpCircle,
  ImageIcon,
  Loader2,
  Send,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBackdropCloser } from "../_lib/modal-backdrop";
import type {
  WeChatAccountConfig,
  WeChatIpDiagnosticResponse,
  WeChatIpDiagnosticStatus,
  WeChatSyncRequest,
  WeChatSyncResponse,
  WeChatSyncStatus,
} from "../_types/wechat";

type WeChatSyncModalProps = {
  open: boolean;
  onClose: () => void;
  html: string;
  markdown: string;
  title: string;
  config: WeChatAccountConfig;
  onSaveConfig: (config: WeChatAccountConfig) => void;
  showToast: (message: string, type: "success" | "error") => void;
  /** 封面工作台导出的 PNG data URL；有值时优先作为同步封面 */
  initialCoverImage?: string;
};

export function WeChatSyncModal({
  open,
  onClose,
  html,
  markdown,
  title,
  config,
  onSaveConfig,
  showToast,
  initialCoverImage,
}: WeChatSyncModalProps) {
  const [activeTab, setActiveTab] = useState<"sync" | "config">("sync");
  const [draftConfig, setDraftConfig] = useState<WeChatAccountConfig>(config);
  const [editTitle, setEditTitle] = useState<string>(title);
  const [status, setStatus] = useState<WeChatSyncStatus>("idle");
  const [errorDetails, setErrorDetails] = useState<string>("");
  const [serverIp, setServerIp] = useState<string>("");
  const [coverImage, setCoverImage] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [ipDiagnosticStatus, setIpDiagnosticStatus] = useState<WeChatIpDiagnosticStatus>("idle");
  const [ipDiagnosticMessage, setIpDiagnosticMessage] = useState<string>("");

  useEffect(() => {
    if (open) {
      setDraftConfig(config);
      setEditTitle(title);
      setErrorDetails("");
      setStatus("idle");
      setIpDiagnosticStatus("idle");
      setIpDiagnosticMessage("");

      if (initialCoverImage) {
        setCoverImage(initialCoverImage);
      } else {
        const imgMatch = html.match(/<img[^>]+src="([^">]+)"/i);
        if (imgMatch) {
          setCoverImage(imgMatch[1]);
        } else {
          setCoverImage("");
        }
      }
    }
  }, [open, config, html, title, initialCoverImage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCoverImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSync = async () => {
    if (!draftConfig.appId || !draftConfig.appSecret) {
      setActiveTab("config");
      showToast("请先完成公众号配置", "error");
      return;
    }

    if (!editTitle.trim()) {
      showToast("请填写文章标题", "error");
      return;
    }

    setStatus("authorizing");
    setErrorDetails("");

    try {
      const timer1 = setTimeout(() => setStatus("uploading_images"), 1500);
      const timer2 = setTimeout(() => setStatus("creating_draft"), 4000);

      // 仅调用 draft/add → 草稿箱，不会直接发布
      const requestData: WeChatSyncRequest = {
        html,
        markdown,
        title: editTitle.trim() || "未命名文章",
        config: draftConfig,
        coverImage: coverImage,
      };

      const response = await fetch("/api/wechat/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      clearTimeout(timer1);
      clearTimeout(timer2);

      let data: WeChatSyncResponse;
      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          response.ok
            ? "服务器响应格式错误"
            : `服务器错误 (${response.status}): ${text.slice(0, 100)}`,
        );
      }

      if (data.success) {
        setStatus("success");
        showToast("已同步到公众号草稿箱", "success");
      } else {
        setStatus("error");
        setErrorDetails(data.details || data.error || "未知错误");
        if (data.detectedIp) {
          setServerIp(data.detectedIp);
        }
      }
    } catch (err: unknown) {
      setStatus("error");
      setErrorDetails(err instanceof Error ? err.message : "请求失败");
    }
  };

  const isSyncing =
    status === "authorizing" || status === "uploading_images" || status === "creating_draft";

  const handleDetectIp = async () => {
    if (!draftConfig.appId || !draftConfig.appSecret) {
      setActiveTab("config");
      showToast("请先完成公众号配置", "error");
      return;
    }

    setIpDiagnosticStatus("checking");
    setIpDiagnosticMessage("");

    try {
      const response = await fetch("/api/wechat/ip-diagnostic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          config: { appId: draftConfig.appId, appSecret: draftConfig.appSecret },
        }),
      });

      let data: WeChatIpDiagnosticResponse;
      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          response.ok
            ? "服务器响应格式错误"
            : `服务器错误 (${response.status}): ${text.slice(0, 100)}`,
        );
      }

      setIpDiagnosticMessage(data.message);

      if (data.status === "authorized") {
        setIpDiagnosticStatus("authorized");
      } else if (data.status === "invalid_ip" && data.detectedIp) {
        setIpDiagnosticStatus("captured");
        setServerIp(data.detectedIp);
      } else {
        setIpDiagnosticStatus("error");
      }
    } catch (err: unknown) {
      setIpDiagnosticStatus("error");
      setIpDiagnosticMessage(err instanceof Error ? err.message : "诊断请求失败");
    }
  };

  const handleSaveConfig = () => {
    onSaveConfig(draftConfig);
    showToast("配置已保存到本地", "success");
  };

  const copyIp = async () => {
    if (!serverIp) return;
    try {
      await navigator.clipboard.writeText(serverIp);
      showToast("IP 已复制", "success");
    } catch {
      showToast("复制失败，请手动选择", "error");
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
        className="neo-modal flex flex-col w-full max-w-4xl mx-3 sm:mx-4 max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 shrink-0 border-b border-(--neo-line)">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-md bg-(--neo-accent-soft) text-(--neo-accent)">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-(--neo-ink)">同步到草稿箱</h3>
              <p className="text-[11px] neo-text-muted">
                仅创建草稿，不会直接发布 · 使用当前排版预览
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neo-button neo-button-ghost p-1.5 h-8 w-8 flex items-center justify-center"
            title="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-(--neo-line) bg-(--neo-section-header) shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("sync")}
            className={`flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${
              activeTab === "sync"
                ? "text-(--neo-accent) border-b-2 border-(--neo-accent) bg-(--neo-surface)"
                : "text-(--neo-muted) hover:text-(--neo-ink)"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            内容与预览
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("config")}
            className={`flex-1 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${
              activeTab === "config"
                ? "text-(--neo-accent) border-b-2 border-(--neo-accent) bg-(--neo-surface)"
                : "text-(--neo-muted) hover:text-(--neo-ink)"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            账号配置
          </button>
        </div>

        <div className="flex-1 overflow-y-auto neo-scrollbar min-h-0">
          {activeTab === "sync" ? (
            <div className="p-3 sm:p-4">
              {status === "success" ? (
                <div className="py-6 text-center space-y-4 max-w-md mx-auto">
                  <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center">
                    <ShieldCheck className="w-8 h-8 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-(--neo-ink)">已写入草稿箱</h4>
                    <p className="text-sm neo-text-muted mt-1">未发布，需在公众平台手动发布</p>
                  </div>
                  <div className="rounded-lg border border-(--neo-line) bg-(--neo-section-header) p-3 text-left text-xs leading-relaxed text-(--neo-ink)">
                    <p className="font-medium flex items-center gap-1 mb-1">
                      <HelpCircle className="w-3.5 h-3.5" />
                      下一步
                    </p>
                    登录微信公众平台 → 草稿箱 → 预览 → 发布。本工具只调用草稿接口，不会群发。
                  </div>
                  <div className="flex flex-col gap-2">
                    <a
                      href="https://mp.weixin.qq.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="neo-button neo-button-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      打开公众平台
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={onClose}
                      className="neo-button neo-button-ghost w-full py-2 text-sm"
                    >
                      关闭
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                  <div className="space-y-3 min-w-0">
                    <div>
                      <label className="block text-xs font-medium text-(--neo-ink) mb-1">
                        文章标题
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="neo-input w-full px-3 py-2 text-sm"
                        placeholder="同步到草稿的标题"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-(--neo-ink) mb-1">
                        封面图
                      </label>
                      <div
                        className="relative border border-dashed border-(--neo-line) rounded-lg overflow-hidden bg-(--neo-section-header) aspect-[2.35/1] flex flex-col items-center justify-center cursor-pointer hover:border-(--neo-accent) transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coverImage}
                            alt="封面预览"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-3">
                            <ImageIcon className="w-6 h-6 mx-auto neo-text-muted mb-1" />
                            <p className="text-xs font-medium text-(--neo-ink)">点击上传封面</p>
                            <p className="text-[10px] neo-text-muted mt-0.5">
                              未上传时将尝试使用正文首图
                            </p>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </div>
                      {coverImage && (
                        <button
                          type="button"
                          className="mt-1 text-[11px] text-(--neo-accent) hover:underline"
                          onClick={() => setCoverImage("")}
                        >
                          清除封面
                        </button>
                      )}
                    </div>

                    <div className="rounded-lg border border-(--neo-line) bg-(--neo-section-header) px-3 py-2 text-[11px] neo-text-muted leading-relaxed">
                      同步接口：<code className="text-(--neo-ink)">draft/add</code>
                      （草稿箱）。正文 HTML 为当前皮肤渲染结果，与主预览一致。
                    </div>

                    {status === "error" && (
                      <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40 p-3 text-sm text-red-800 dark:text-red-200 space-y-2">
                        <p className="font-semibold">同步失败</p>
                        <p className="text-xs break-all leading-relaxed">{errorDetails}</p>
                        {serverIp && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <code className="text-xs bg-white/60 dark:bg-black/30 px-2 py-1 rounded">
                              {serverIp}
                            </code>
                            <button
                              type="button"
                              onClick={copyIp}
                              className="neo-button neo-button-ghost text-xs px-2 py-1"
                            >
                              复制 IP
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {isSyncing && (
                      <div className="rounded-lg border border-(--neo-line) bg-(--neo-surface) p-3 flex items-center gap-2 text-sm text-(--neo-ink)">
                        <Loader2 className="w-4 h-4 animate-spin text-(--neo-accent)" />
                        <span>
                          {status === "authorizing" && "授权中…"}
                          {status === "uploading_images" && "处理图片…"}
                          {status === "creating_draft" && "写入草稿箱…"}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSync}
                      disabled={isSyncing || !html.trim()}
                      className="neo-button neo-button-primary w-full py-2.5 text-sm flex items-center justify-center gap-2"
                    >
                      {isSyncing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {isSyncing ? "同步中…" : "同步到草稿箱"}
                    </button>
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium text-(--neo-ink)">排版预览</span>
                      <span className="text-[10px] neo-text-muted">与编辑器主预览相同</span>
                    </div>
                    <div className="flex-1 neo-panel-strong rounded-lg p-2 overflow-y-auto custom-scrollbar max-h-[50vh] lg:max-h-[min(60vh,520px)]">
                      <div className="neo-phone-shell mx-auto w-full max-w-[320px] p-1">
                        <div className="neo-phone-status-strip pt-6 pb-1.5 px-3 text-center rounded-t-[1.4rem]">
                          <div className="text-xs font-semibold text-(--neo-ink) truncate">
                            {editTitle || "文章预览"}
                          </div>
                        </div>
                        <div className="neo-phone-screen-area rounded-b-[1.4rem] overflow-hidden pb-3">
                          {html.trim() ? (
                            <div
                              className="w-full prose-img:max-w-full"
                              dangerouslySetInnerHTML={{ __html: html }}
                            />
                          ) : (
                            <div className="neo-preview-empty">暂无内容</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-3 max-w-lg">
              <p className="text-xs neo-text-muted leading-relaxed">
                AppID / AppSecret 仅保存在本机浏览器。同步时临时用于调用微信草稿接口。
              </p>
              <div>
                <label className="block text-xs font-medium text-(--neo-ink) mb-1">AppID</label>
                <input
                  type="text"
                  value={draftConfig.appId}
                  onChange={(e) => setDraftConfig({ ...draftConfig, appId: e.target.value })}
                  className="neo-input w-full px-3 py-2 text-sm"
                  placeholder="wx…"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-(--neo-ink) mb-1">AppSecret</label>
                <input
                  type="password"
                  value={draftConfig.appSecret}
                  onChange={(e) => setDraftConfig({ ...draftConfig, appSecret: e.target.value })}
                  className="neo-input w-full px-3 py-2 text-sm"
                  placeholder="密钥"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-(--neo-ink) mb-1">作者（可选）</label>
                <input
                  type="text"
                  value={draftConfig.author || ""}
                  onChange={(e) => setDraftConfig({ ...draftConfig, author: e.target.value })}
                  className="neo-input w-full px-3 py-2 text-sm"
                  placeholder="显示在草稿中的作者名"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="neo-button neo-button-primary px-3 py-2 text-sm"
                >
                  保存配置
                </button>
                <button
                  type="button"
                  onClick={handleDetectIp}
                  disabled={ipDiagnosticStatus === "checking"}
                  className="neo-button neo-button-secondary px-3 py-2 text-sm inline-flex items-center gap-1.5"
                >
                  {ipDiagnosticStatus === "checking" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : null}
                  IP 白名单诊断
                </button>
              </div>

              {ipDiagnosticMessage && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    ipDiagnosticStatus === "authorized"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                      : ipDiagnosticStatus === "error"
                        ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                        : "border-(--neo-line) bg-(--neo-section-header) text-(--neo-ink)"
                  }`}
                >
                  {ipDiagnosticMessage}
                  {serverIp && (
                    <div className="mt-2 flex items-center gap-2">
                      <code className="font-mono">{serverIp}</code>
                      <button type="button" onClick={copyIp} className="underline">
                        复制
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
