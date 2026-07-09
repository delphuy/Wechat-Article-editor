"use client";

import { getScheme } from "../../_lib/cover/presets";
import type { CoverConfig, CoverRatio } from "../../_lib/cover/types";

const RATIO_CSS: Record<CoverRatio, string> = {
  "2.35:1": "2.35 / 1",
  "1:1": "1 / 1",
  "16:9": "16 / 9",
};

type CoverCanvasProps = {
  config: CoverConfig;
  className?: string;
};

export function CoverCanvas({ config, className = "" }: CoverCanvasProps) {
  const scheme = getScheme(config.schemeId);
  const bg = config.customBg || scheme.bg;
  const hasBgImage = Boolean(config.backgroundImage);
  const fontFamily =
    config.fontKey === "serif"
      ? 'Georgia, "Songti SC", "Noto Serif SC", "Times New Roman", serif'
      : 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

  const deco = config.deco;

  return (
    <div
      id="cover-export-root"
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{
        aspectRatio: RATIO_CSS[config.ratio],
        // 勿同时写 background 与 backgroundColor，否则 React 重渲染会告警
        ...(hasBgImage ? { backgroundColor: "#0f172a" } : { background: bg }),
        fontFamily,
        // CSS variables for deco / text
        ["--cover-label" as string]: scheme.label,
        ["--cover-title" as string]: scheme.title,
        ["--cover-subtitle" as string]: scheme.subtitle,
        ["--cover-meta" as string]: scheme.meta,
        ["--cover-accent" as string]: scheme.accent,
      }}
    >
      {hasBgImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.backgroundImage}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
      )}

      {/* tint overlay when using bg image so text stays readable */}
      {hasBgImage && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.45) 55%, rgba(15,23,42,0.65) 100%)",
          }}
        />
      )}

      {/* deco layers */}
      {deco === "classic" && <ClassicDeco />}
      {deco === "cyberpunk" && <CyberpunkDeco />}
      {deco === "sphere" && <SphereDeco />}
      {deco === "minimal" && <MinimalDeco />}

      {/* content */}
      <div
        className={`relative z-10 flex h-full flex-col justify-center px-[6%] py-[8%] ${
          deco === "minimal" ? "items-center text-center" : "items-start text-left"
        }`}
        style={{
          width: `${config.typography.contentWidth}%`,
          maxWidth: "100%",
          marginInline: deco === "minimal" ? "auto" : undefined,
        }}
      >
        {config.visibility.label && config.content.label.trim() && (
          <div
            className="mb-2 sm:mb-3 text-[10px] sm:text-xs font-semibold tracking-[0.2em] uppercase"
            style={{ color: "var(--cover-label)" }}
          >
            <span
              className="inline-block border-b-2 pb-1"
              style={{ borderColor: "var(--cover-accent)" }}
            >
              {config.content.label}
            </span>
          </div>
        )}

        {config.visibility.title && (
          <h2
            className="font-bold leading-[1.15] tracking-tight break-words"
            style={{
              color: "var(--cover-title)",
              fontSize: `clamp(1.1rem, ${config.typography.titleSize * 0.12}vw, ${config.typography.titleSize}px)`,
            }}
          >
            {config.content.title || "封面标题"}
          </h2>
        )}

        {config.visibility.subtitle && config.content.subtitle.trim() && (
          <p
            className="mt-2 sm:mt-3 text-xs sm:text-sm md:text-base leading-relaxed opacity-95 break-words"
            style={{ color: "var(--cover-subtitle)" }}
          >
            {config.content.subtitle}
          </p>
        )}

        {config.visibility.author && config.content.author.trim() && (
          <p
            className="mt-3 sm:mt-4 text-[11px] sm:text-xs tracking-wide"
            style={{ color: "var(--cover-meta)" }}
          >
            {config.content.author}
          </p>
        )}
      </div>
    </div>
  );
}

function ClassicDeco() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(var(--cover-accent) 1px, transparent 1px), linear-gradient(90deg, var(--cover-accent) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 sm:w-2"
        style={{ background: "var(--cover-accent)" }}
      />
      <div
        className="absolute right-4 bottom-4 w-10 h-10 sm:w-14 sm:h-14 border-r-2 border-b-2 opacity-50"
        style={{ borderColor: "var(--cover-accent)" }}
      />
    </>
  );
}

function CyberpunkDeco() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)",
        }}
      />
      <div
        className="absolute -right-8 -top-8 w-40 h-40 sm:w-56 sm:h-56 rounded-full opacity-40 blur-2xl"
        style={{ background: "var(--cover-accent)" }}
      />
      <div
        className="absolute -left-10 bottom-0 w-32 h-32 sm:w-48 sm:h-48 rounded-full opacity-25 blur-2xl"
        style={{ background: "var(--cover-label)" }}
      />
      <div
        className="absolute left-0 right-0 top-1/3 h-px opacity-40"
        style={{ background: "var(--cover-accent)" }}
      />
      <div
        className="absolute left-0 right-0 top-[calc(33%+6px)] h-px opacity-20"
        style={{ background: "var(--cover-accent)" }}
      />
      <div
        className="absolute right-6 top-6 px-2 py-0.5 text-[9px] font-mono tracking-widest opacity-70 border"
        style={{ color: "var(--cover-accent)", borderColor: "var(--cover-accent)" }}
      >
        SYS.OK
      </div>
    </>
  );
}

function SphereDeco() {
  return (
    <>
      <div
        className="absolute -right-[12%] top-1/2 -translate-y-1/2 w-[55%] aspect-square rounded-full opacity-30"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, var(--cover-accent), transparent 65%)",
        }}
      />
      <div
        className="absolute -right-[8%] top-1/2 -translate-y-1/2 w-[42%] aspect-square rounded-full border opacity-40"
        style={{ borderColor: "var(--cover-accent)" }}
      />
      <div
        className="absolute -right-[4%] top-1/2 -translate-y-1/2 w-[30%] aspect-square rounded-full border opacity-25"
        style={{ borderColor: "var(--cover-label)" }}
      />
      <div
        className="absolute left-0 bottom-0 w-full h-1/3 opacity-40"
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.35), transparent)",
        }}
      />
    </>
  );
}

function MinimalDeco() {
  return (
    <>
      <div
        className="absolute left-1/2 top-6 -translate-x-1/2 w-8 h-0.5 rounded-full opacity-80"
        style={{ background: "var(--cover-accent)" }}
      />
      <div
        className="absolute left-1/2 bottom-6 -translate-x-1/2 w-8 h-0.5 rounded-full opacity-40"
        style={{ background: "var(--cover-meta)" }}
      />
    </>
  );
}
