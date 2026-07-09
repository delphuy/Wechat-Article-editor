# P0/P1 编辑器升级设计规格

| 字段 | 内容 |
|------|------|
| 状态 | Approved — 2026-07-09 |
| 日期 | 2026-07-09 |
| 范围 | P0（封面制作、样式气质、图片管线）+ P1（智能粘贴、代码高亮、预览模式、样式收藏、顶栏信息） |
| 原则 | 不改写现有「AI 排版 / 草稿同步 / 本地工作区」护城河；增量扩展；微信兼容优先 |
| 参考 | article-tools、huasheng_editor（仅借鉴产品与架构思路，不复制源码/素材） |

---

## 1. Overview

本项目已具备 Markdown 编辑、模板渲染、AI 结构排版、微信草稿同步、本地工作区与桌面端。对标竞品后，最大缺口是：**封面设计、杂志级样式气质、本地化图片管线**，以及若干体验打磨（智能粘贴、代码高亮、预览模式、收藏与顶栏信息）。

本规格将 P0/P1 设计为一套可分期交付的「发文工作台」升级：

> **写（智能粘贴 + 图片短链）→ 理（现有 AI）→ 妆（气质皮肤 + 微调）→ 封（封面生成）→ 发（复制 / 草稿同步联动封面）**

所有能力保持在现有 Next.js App Router + React 客户端组件架构内，不退回纯静态方案。

---

## 2. Background & Motivation

### 2.1 当前状态（以代码为准）

| 能力 | 实现位置 | 现状 |
|------|----------|------|
| 模板皮肤 | `app/template-engine.ts` | **11 套**结构皮肤 × 4 类（阅读/商务/技术/风格），可换主题色；文档中「72 套」已过时 |
| 微调 | `FormatTweaks` + `settings-pane.tsx` | 字号/行高/间距/缩进/留白/字距/图圆角/H1·H2 布局 |
| 图片 | `use-markdown-tools.ts` + `page.tsx` | `![alt](#img-N)` + 内存 `Map` 存 Base64；无压缩、刷新丢失 |
| 预览 | `preview-pane.tsx` | 仅手机框 |
| 复制 | `use-clipboard-copy.ts` | `text/html` + `text/plain` |
| 草稿同步 | `wechat-sync-modal.tsx` + `/api/wechat/sync` | 支持上传封面；封面来自正文首图或用户本地上传 |
| 字数 | `use-word-count.ts` | 已有 chars/words/lines/readTime，**未在顶栏展示** |
| 标题 | `page.tsx` `articleTitle` | 从首个 `#` 提取，用于同步 |

### 2.2 痛点

1. 发文缺封面可视化设计，同步弹窗只能上传现成图。  
2. 皮肤数量少且气质偏「结构变体」，不如媒体/品牌风辨识度高。  
3. 图片塞 Base64 进内存 Map，大图卡顿、刷新丢失。  
4. 从飞书/Notion/Word 粘贴会变成乱格式或纯文本。  
5. 长文仅手机框预览不便扫读；样式无法收藏；顶栏信息密度不足。

---

## 3. Goals & Non-Goals

### 3.1 Goals

**P0**

1. **封面制作模块**：在应用内完成标题/配色/装饰/比例/导出，并可一键带到草稿同步。  
2. **样式气质升级**：在现有 11 套基础上新增 **10 套**高辨识「媒体/品牌」皮肤；选择 UI 改为卡片 + 缩略；修正文档数量口径。  
3. **图片管线**：压缩 + IndexedDB 持久化 + 短引用协议；预览/复制/同步路径统一解析。

**P1**

4. **智能粘贴**：检测 `text/html` 富文本 → 转 Markdown（保留结构，图片走图片管线）。  
5. **代码高亮**：预览侧语法高亮；复制到微信时降级为安全内联样式（可选装饰条）。  
6. **预览模式**：手机框 / 宽屏 切换。  
7. **样式收藏 + 最近使用**。  
8. **顶栏信息**：字数、阅读时长、文档标题快捷复制。

### 3.2 Non-Goals（P0/P1 不做）

- 二维码工具、MD→X 独立导出（P2）  
- 云端图床、账号体系、多人协作  
- 可视化「自建皮肤编辑器」  
- 数学公式 / 流程图等 MD 扩展  
- 把项目改造成纯静态零构建  
- 直接拷贝竞品源码、字体包或素材图  

---

## 4. Overall Architecture

```mermaid
flowchart TB
  subgraph Editor["编辑器主流程"]
    MD[Markdown 文本]
    Paste[智能粘贴]
    ImgPipe[图片管线]
    AI[AI 排版 现有]
    Render[template-engine 渲染]
    Preview[预览: 手机/宽屏]
    Copy[复制 HTML]
    Sync[草稿同步]
  end

  subgraph Style["样式系统"]
    Skins[结构皮肤 11 + 媒体皮肤 10]
    Fav[收藏/最近]
    Tweaks[FormatTweaks]
  end

  subgraph Cover["封面模块"]
    CoverUI[封面工作台]
    CoverExport[PNG / 剪贴板]
    CoverState[CoverConfig]
  end

  Paste --> MD
  Paste --> ImgPipe
  ImgPipe --> MD
  MD --> AI
  MD --> Render
  Skins --> Render
  Tweaks --> Render
  Fav --> Skins
  Render --> Preview
  Render --> Copy
  Render --> Sync
  CoverState --> Sync
  CoverExport --> CoverState
```

### 4.1 信息架构与导航

在现有三栏编辑器之上增加 **工作区模式**，避免把封面硬塞进右侧设置：

| 模式 | 入口 | 布局 |
|------|------|------|
| `compose`（默认） | 顶栏「编辑」 | 现有：文件/编辑 \| 预览 \| 设置 |
| `cover` | 顶栏「封面」 | 左文案 \| 中画布 \| 右样式（参考 article-tools 三栏，适配 Neo UI） |

```ts
// app/_types/formatter.ts 扩展
export type WorkspaceMode = "compose" | "cover";
export type PreviewMode = "phone" | "wide";
```

- 移动端：顶栏 Segmented 切换「编辑 / 预览 / 设置 / 封面」。  
- `ActiveTab` 仍服务 compose 内 Tab；`WorkspaceMode` 切换整页布局。

### 4.2 模块与文件规划

| 路径 | 职责 |
|------|------|
| `app/_lib/images/image-store.ts` | IndexedDB CRUD |
| `app/_lib/images/image-compressor.ts` | Canvas 压缩 |
| `app/_lib/images/image-protocol.ts` | 短链解析/注入/复制前还原 |
| `app/_lib/paste/html-to-markdown.ts` | 富文本 → MD |
| `app/_lib/highlight/code-highlight.ts` | 代码高亮与复制降级 |
| `app/_lib/cover/types.ts` | CoverConfig 类型 |
| `app/_lib/cover/presets.ts` | 配色/装饰/预设 |
| `app/_lib/cover/export-cover.ts` | html-to-image 导出 |
| `app/_components/cover/` | 封面 UI 组件 |
| `app/_components/style-picker.tsx` | 样式卡片/收藏 UI（从 settings 抽出） |
| `app/_hooks/use-image-store.ts` | 图片状态 hook |
| `app/_hooks/use-smart-paste.ts` | 粘贴编排 |
| `app/_hooks/use-style-favorites.ts` | 收藏/最近 |
| `app/_hooks/use-cover-state.ts` | 封面配置持久化 |
| `app/template-engine.ts` | 新增媒体皮肤 + 高亮钩子 |
| `app/editor/page.tsx` | 组装模式切换与数据流 |
| `app/_lib/formatter-constants.ts` | storage keys、文案、模板数量常量 |
| `README.md` / `AGENTS.md` / `lib/site-config.ts` | 同步能力描述与数量 |

---

## 5. P0-1 封面制作模块

### 5.1 产品定义

用户在应用内生成**公众号可用封面图**，支持：

- 文案：标签 / 标题 / 副标题 / 作者（可显隐、改色、字号）  
- 视觉：纯色/渐变配色、4 种装饰、背景图（上传或 URL）、可选角标素材  
- 比例：默认 **2.35:1（约 900×383 逻辑画布，导出 2x）**；另提供 **1:1、16:9**  
- 预设：8 套一键风格（极简、杂志、科技、赛博、商务、水墨、暖橙、午夜）  
- 导出：下载 PNG、复制到剪贴板  
- 联动：写入 `coverState.lastExportDataUrl`，打开「同步公众号」时自动填入封面  

### 5.2 数据模型

```ts
// app/_lib/cover/types.ts
export type CoverRatio = "2.35:1" | "1:1" | "16:9";
export type CoverDeco = "classic" | "cyberpunk" | "sphere" | "minimal";

export type CoverConfig = {
  version: 1;
  ratio: CoverRatio;
  schemeId: string;          // 内置配色 id 或 "custom"
  customBg?: string;         // #rrggbb 或 css gradient
  deco: CoverDeco;
  fontKey: "system" | "serif"; // P0 仅系统/衬线栈，避免强依赖外网字体
  content: {
    label: string;
    title: string;
    subtitle: string;
    author: string;
  };
  visibility: {
    label: boolean;
    title: boolean;
    subtitle: boolean;
    author: boolean;
  };
  typography: {
    titleSize: number;       // 相对画布宽度的百分比系数
    contentWidth: number;    // 30–95
  };
  backgroundImage?: string;  // data URL 或 https
  accentImage?: string;      // 可选右侧素材 data URL
  lastExportDataUrl?: string;
  updatedAt: number;
};
```

**持久化：** `localStorage` key `wechat-article-editor-cover-config`（大图 data URL 可只存 `lastExportDataUrl` 缩略或完整；若超 2MB 则仅存配置不含背景 data，背景重新上传）。

**默认标题：** 进入封面模式时，若 `title` 为空，用当前 `articleTitle` 预填。

### 5.3 UI 结构

```
┌ Header: 返回编辑 | 封面生成器 | 比例标签 | 重置 | 下载PNG | 复制图片 | 用于同步 ─┐
├──────────────┬────────────────────────────┬──────────────────┤
│ 文案面板      │ 画布预览                    │ 样式面板          │
│ Label/Title   │ 按比例缩放                  │ 配色 swatch       │
│ Sub/Author    │ 可选 contenteditable        │ 装饰 4 选 1       │
│ 显隐 + 字号    │                            │ 字体 2 选 1       │
│               │ 底部：预设横滑卡片           │ 比例 / 内容宽度    │
│               │                            │ 背景图上传        │
└──────────────┴────────────────────────────┴──────────────────┘
```

组件拆分：

- `cover-workspace.tsx` — 布局壳  
- `cover-canvas.tsx` — 画布 DOM（导出目标节点 `id="cover-export-root"`）  
- `cover-content-panel.tsx` / `cover-style-panel.tsx` / `cover-presets-strip.tsx`  

风格遵循现有 Neo CSS 变量（`--neo-*`），不引入第二套设计语言。

### 5.4 导出实现

依赖：`html-to-image`（`toPng`），仅客户端动态 import。

```ts
// app/_lib/cover/export-cover.ts
export async function exportCoverPng(node: HTMLElement, pixelRatio = 2): Promise<string> {
  const { toPng } = await import("html-to-image");
  return toPng(node, {
    pixelRatio,
    cacheBust: true,
    // 背景图跨域失败时提示用户改用本地上传
  });
}
```

- **下载：** `a[download]=cover.png`  
- **复制图片：** `ClipboardItem({ "image/png": blob })`，失败则提示「请改用下载」  
- **用于同步：** 保存 data URL → `showToast` → 可选自动打开同步弹窗  

**微信侧：** 同步接口已支持封面 buffer 上传；P0 只需把 data URL 传入现有 `coverImage` 状态（`wechat-sync-modal.tsx`）。

### 5.5 微信兼容与风险

| 风险 | 缓解 |
|------|------|
| 跨域背景图导出空白 | 优先本地上传；URL 尝试 canvas 转 dataURL，失败 toast |
| 字体未加载 | P0 用系统字体栈；serif 用 `"Noto Serif SC", "Songti SC", serif` |
| 导出体积过大 | 画布逻辑宽 ≤ 1200px，pixelRatio=2；JPEG 选项仅作 P2 |

### 5.6 方案取舍

| 方案 | 说明 | 结论 |
|------|------|------|
| A. 应用内集成封面工作台 | 与同步联动，体验一体 | **推荐** |
| B. 外链独立静态页 | 实现快，联动差 | 否 |
| C. 仅 AI 生图封面 | 依赖 Key，不可控 | 不做 P0 |

---

## 6. P0-2 样式气质升级

### 6.1 皮肤清单

**保留**现有 11 套结构皮肤（`minimal-read` … `academic-prose`）。

**新增 10 套媒体/品牌向**（`category: "media"`，分类名「媒体」）：

| id | 显示名 | 气质锚点（自研，非抄袭） |
|----|--------|--------------------------|
| `media-ft-warm` | 财经暖报 | 奶油纸底 + 酒红强调 + 衬线标题 |
| `media-broadsheet` | 大报正刊 | 大标题、细线分割、黑白克制 |
| `media-late-red` | 深度红讯 | 朱红色块二级标题、强加粗 |
| `media-claude-oat` | 燕麦文档 | 燕麦底 + 赭石强调 + 柔和引用 |
| `media-tech-cyan` | 极客青 | 左边线标题、青强调、深代码块 |
| `media-apple-air` | 轻盈系统 | 大留白、细字重、窄内容宽 |
| `media-ink-wash` | 水墨疏朗 | 低对比灰、居中标题、疏行高 |
| `media-guardian-navy` | 卫报蓝调 | 海军蓝标题条 + 点缀黄引用 |
| `media-dossier` | 暖纸档案 | 点阵暖底 + 陶土色标题 |
| `media-mono-magazine` | 杂志衬线 | 居中大标题、首行缩进、细规则线 |

合计对外口径：**21 套模板 · 5 类**（阅读 / 商务 / 技术 / 风格 / 媒体）。

### 6.2 TemplateConfig 扩展（最小）

现有 `TemplateConfig` 已足够表达内联样式。新增可选字段：

```ts
// template-engine.ts
export interface TemplateConfig {
  // ...existing
  /** 样式选择器色条/卡片用 */
  previewSwatches?: [string, string, string]; // 底/标题/强调
  tags?: string[]; // e.g. ["推荐","衬线"]
}
```

每个 `buildXxx(color)` 返回固定 `backgroundColor`（暗黑模式兼容要求不变）。主题色滑杆：媒体皮肤允许覆盖强调色时，仅替换与 `themeColor` 绑定的边框/链接色；纸色底不随主题色变成荧光色。

### 6.3 样式选择 UI

从 `settings-pane.tsx` 抽出 `style-picker.tsx`：

1. 分类 Chip（含「全部」「收藏」）  
2. **卡片网格**：名称 + 三色 swatch + 一句话 desc  
3. 星标收藏（点击不切换模板）  
4. 「最近使用」横向 5 个  

```ts
// use-style-favorites.ts
// localStorage: wechat-article-editor-style-favorites: string[]
// localStorage: wechat-article-editor-style-recent: string[] (max 8, LRU)
```

选中模板时：`setCurrentTemplateId` + push recent；若该模板有 `defaultColor`，可选是否重置 `themeColor`（**默认不自动改用户已调色**，避免惊吓）。

### 6.4 文档同步

更新：

- `README.md` 功能列表  
- `AGENTS.md` 模板数量与分类  
- `lib/site-config.ts` 描述  
- `formatter-constants.ts` 示例文案中的数量  

### 6.5 方案取舍

| 方案 | 说明 | 结论 |
|------|------|------|
| A. 新增 media 分类 10 套 + 卡片 UI | 辨识度与可维护平衡 | **推荐** |
| B. 程序化生成 50+ 配色变体 | 数量虚高、气质同质 | 否 |
| C. 完全重写成花生式 styles map | 丢掉主题色 builder 与微调 | 否 |

---

## 7. P0-3 图片管线

### 7.1 问题

当前 `![desc](#img-N)` + `Map<string,string>` Base64：

- 刷新丢失  
- 大图占内存、MD 若误嵌 Base64 会卡  
- 与同步侧（data URL / 外链上传）未统一抽象  

### 7.2 协议

沿用并规范化现有短链思想，统一为：

```text
![可选描述](#img-<id>)
```

- `id`：`img-${timestamp}-${random}` 或递增（兼容旧 `img-1`）  
- **禁止**把完整 Base64 写进 Markdown 正文（粘贴/导入时自动入库）  
- 外链 `https://...` 仍直接写 URL，不强制入库  

### 7.3 存储

```ts
// ImageRecord
{
  id: string;
  blob: Blob;
  name: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  createdAt: number;
}
```

- DB：`WechatArticleEditorImages` / store `images`  
- 内存：`objectUrlCache: Map<id, string>` 用于预览  
- 卸载时 `URL.revokeObjectURL` 策略：页面级缓存，切换文章时可按需清理  

### 7.4 压缩策略

| 类型 | 策略 |
|------|------|
| JPEG/WebP | 最长边 1920，quality 0.85 |
| PNG | 保留 PNG；若体积更大则用原图 |
| GIF/SVG | 不压缩 |
| 上限 | 单文件原始 > 10MB 拒绝并 toast |

实现：`image-compressor.ts` 纯客户端 Canvas，无新后端。

### 7.5 数据流

```mermaid
sequenceDiagram
  participant U as 用户
  participant P as paste/file
  participant C as Compressor
  participant S as ImageStore
  participant E as Editor MD
  participant R as renderArticle
  participant W as 复制/同步

  U->>P: 粘贴/选择图片
  P->>C: File/Blob
  C->>S: save(id, compressedBlob)
  P->>E: 插入 ![alt](#img-id)
  E->>S: resolve ids
  S->>R: objectURL / 临时替换
  R->>U: 预览
  U->>W: 复制或同步
  W->>S: getBlob(id)
  S->>W: dataURL / Buffer 语义
```

### 7.6 与现有代码衔接

| 环节 | 改动 |
|------|------|
| `use-markdown-tools` | `handlePaste` / `handleFileChange` 走 compress+store；插入短链 |
| `page.tsx` `processedMarkdown` | 异步解析改为：预览用 hook 产出「已替换 URL 的 html」或同步缓存 map |
| 预览 | 优先 `getObjectUrl(id)`；缺失显示占位「图片丢失」 |
| 复制 | 在 `useClipboardCopy` 前将 `#img-*` 对应 blob → data URL 写进 HTML |
| 同步 | `/api/wechat` 已支持 data URL；保证 HTML 内 img src 为 data 或 https |

**预览渲染策略（推荐）：**

1. `useResolvedImages(inputText)` 扫描所有 `#img-id`  
2. 从 IDB 取 blob → objectURL → `Map`  
3. `processedMarkdown` 替换为 objectURL 供 `renderArticle`  
4. 复制时用 `resolveForExport()` 换成 data URL（避免 blob: 粘贴失效）

### 7.7 工作区文件联动（边界）

- 打开本地文件夹中的 `.md`：若文中含 `#img-x` 但 IDB 无记录 → 占位 + 提示「图片仅存于本机浏览器」  
- P0 **不**把 blob 写入工作区目录（避免复杂 FS 权限）；桌面端可作 P2：旁路 `.wechat-article-editor/assets/`  

### 7.8 方案取舍

| 方案 | 说明 | 结论 |
|------|------|------|
| A. IndexedDB + `#img-id`（演进现有） | 改动小、兼容当前 MD | **推荐** |
| B. `img://` 自定义协议 | 与花生一致，但 marked 链接处理要特判 | 可选别名，内部仍归一为 `#img-` |
| C. 始终 Base64 进 MD | 简单但性能差 | 否 |

---

## 8. P1-1 智能粘贴

### 8.1 触发条件

`textarea` `onPaste`：

1. 若存在 `image/*` item → **优先走图片管线**（可多图顺序插入）  
2. 否则若 `text/html` 存在且比 plain 更「富」（含标签）→ 走 HTML→MD  
3. 否则默认浏览器粘贴 plain  

用户按 `Shift+粘贴` 或设置项「强制纯文本」时跳过转换（P1 提供设置开关，默认开智能粘贴）。

### 8.2 HTML → Markdown

自研轻量转换（依赖可选 `turndown` + 插件）：

| 标签 | 映射 |
|------|------|
| h1–h6 | `#` 级标题 |
| p, br | 段落/换行 |
| strong/b, em/i | `**` / `*` |
| a[href] | `[text](url)` |
| ul/ol/li | 列表 |
| blockquote | `>` |
| pre/code | 围栏代码块 |
| table | GFM 表（简单行列） |
| img | 下载/读 blob → 图片管线 → `![alt](#img-id)`；失败则保留 URL |
| span 仅样式 | 丢弃样式，保留文本 |

**不做：** 100% 还原飞书复杂 block、评论、思维导图。

### 8.3 安全

- 丢弃 `script` / `iframe` / `on*`  
- 外链图片仅当用户粘贴时拉取；失败不阻塞正文  
- 不把 HTML 直接 `dangerouslySetInnerHTML` 进编辑器  

### 8.4 集成

`use-smart-paste.ts` 编排；`markdown-editor-pane` 绑定 `onPaste`。Toast：「已从富文本转换」/「已插入 N 张图片」。

---

## 9. P1-2 代码高亮

### 9.1 预览

- 依赖：`highlight.js`（按需注册常见语言：js/ts/python/go/java/json/bash/css/html/markdown）  
- 在 `renderArticle` 的 `code` renderer 中：  
  - 解析 language class  
  - `hljs.highlight` → 转义后的 HTML  
  - **内联化关键 token 颜色**（复制友好）或预览用 CSS class + 复制时再内联  

**推荐：** 预览用 class（`hljs-keyword` 等）+ 全局 `globals.css` 仅作用于预览区；**复制/同步前**跑 `inlineCodeHighlight(html)` 把 token 变成 `style="color:..."`，去掉外部 class 依赖。

### 9.2 代码块装饰

可选 macOS 三点仅在**预览**显示（`data-preview-only`），复制时剥离，避免微信怪异节点。现有 `codeHeaderStyle` 可显示语言名。

### 9.3 微信风险

- 不高亮也不应破坏复制  
- 内联 span 过多可能增大 HTML；限制单块 200 行高亮，超出则纯文本  

---

## 10. P1-3 预览模式

```ts
previewMode: "phone" | "wide"  // localStorage 持久化
```

| 模式 | UI |
|------|----|
| phone | 现有 `neo-phone-shell` max-w 360 |
| wide | 居中卡片 max-w 740，无手机框，更易长文校对 |

切换控件：预览区顶栏小 toggle（手机图标 / 宽屏图标），桌面端显示；移动端默认 wide 全宽（已有 Tab）。

滚动同步：两种模式均保持 `useScrollSync`。

---

## 11. P1-4 样式收藏与最近

见 §6.3。额外：

- 收藏空态：「点击卡片星标收藏常用样式」  
- 最近在切换模板时写入；无效 id 过滤  

---

## 12. P1-5 顶栏信息

`app-header.tsx` 中部或右侧增加信息簇（`sm+` 显示）：

| 元素 | 数据源 |
|------|--------|
| 标题摘要 | `articleTitle` 截断 24 字；空则「未命名」 |
| 复制标题 | 按钮 → `navigator.clipboard.writeText(articleTitle)` |
| 字数 | `wordCount.chars` |
| 阅读 | `wordCount.readTime` 分钟 |

移动端：可收进 overflow 菜单或仅显示字数，避免顶栏拥挤。

---

## 13. Cross-cutting：类型 / 存储 / 状态

### 13.1 Storage keys（`formatter-constants.ts`）

```ts
export const uiStorageKeys = {
  // existing...
  previewMode: "wechat-article-editor-preview-mode",
  styleFavorites: "wechat-article-editor-style-favorites",
  styleRecent: "wechat-article-editor-style-recent",
  coverConfig: "wechat-article-editor-cover-config",
  smartPaste: "wechat-article-editor-smart-paste", // "1" | "0"
} as const;
```

### 13.2 编辑器页状态组装顺序

1. Hydrate prefs / favorites / previewMode / cover  
2. Init ImageStore  
3. Resolve images for current MD  
4. Render HTML  
5. Cover mode 独立渲染，不阻塞 compose  

### 13.3 依赖新增

| 包 | 用途 | 备注 |
|----|------|------|
| `html-to-image` | 封面导出 | client-only |
| `turndown` + `@types` | 智能粘贴 | 可选 turndown-plugin-gfm |
| `highlight.js` | 代码高亮 | 按需语言 |

不引入 Vue、不引入大型编辑器框架（保持 textarea）。

---

## 14. Security & Privacy

- API Key / 微信密钥：仍仅 localStorage，逻辑不变  
- 图片：仅浏览器 IndexedDB，不上传到除用户主动「草稿同步」外的服务器  
- 智能粘贴：不把剪贴板内容发往后端  
- 封面背景 URL：用户提供时可能触发浏览器请求；导出前尽量本地化  
- XSS：MD 渲染路径保持现有转义；高亮输出必须用 highlight 的 escape  

---

## 15. Observability

无后端埋点要求。客户端：

- `console.warn` 图片 IDB 配额失败  
- Toast 覆盖：压缩比、粘贴转换、导出失败、图片丢失  
- 开发环境可对 `renderArticle` 耗时 `performance.now` 打 debug（默认关）  

---

## 16. Rollout Plan（分期 PR）

每期可独立合并、可手动回归。

### PR1 — 图片管线基础（P0-3 核心）

- ImageStore / Compressor / protocol  
- 改造 paste/file 插入与预览/复制 resolve  
- 回归：粘贴截图、刷新后仍在、复制到公众号出图  

### PR2 — 样式 10 套 + 卡片选择 + 收藏最近（P0-2 + P1-4）

- 10 media skins + categories  
- StylePicker UI  
- 文档数量修正  

### PR3 — 预览模式 + 顶栏信息（P1-3 + P1-5）

- phone/wide  
- header stats / 复制标题  

### PR4 — 智能粘贴 + 代码高亮（P1-1 + P1-2）

- turndown 流程  
- hljs 预览 + 复制内联  

### PR5 — 封面模块 + 同步联动（P0-1）

- Cover workspace  
- 导出 PNG/复制  
- 同步弹窗接收封面  

**推荐实施顺序：** PR1 → PR2 → PR3 → PR4 → PR5  

理由：图片管线是粘贴/同步/封面素材的基础；样式与顶栏可并行感知；封面依赖导出与同步字段，放后风险隔离。

### 功能开关（可选）

P0/P1 默认全开；若需灰度，用 env `NEXT_PUBLIC_FEATURE_COVER=1` 等，但自用工具可直接全量。

### 回滚

各 PR 独立；图片管线保留对内存 Map 的 fallback 一版本周期（读 IDB 失败时）。

---

## 17. Testing Strategy

无完整 E2E 框架时，以手工清单 + 关键单测为主：

| 模块 | 验证 |
|------|------|
| Compressor | 单元：大 PNG 压缩后尺寸 ≤ 边界；GIF 不改 |
| Protocol | 单元：扫描 `#img-`、替换、导出 dataURL |
| html-to-markdown | 单元：飞书/Notion 导出 HTML 样例夹具 |
| Skins | 手工：21 套切换 + 复制到微信测试号 |
| Cover | 手工：三比例导出、用于同步出草稿 |
| Paste | 手工：纯文本 / 富文本 / 截图 / 混合 |
| Highlight | 手工：预览有色、粘贴微信仍可读 |

命令：`npm run lint`、`npm run build` 每 PR 必过。

---

## 18. Risks & Mitigations

| 严重度 | 风险 | 缓解 |
|--------|------|------|
| 高 | 微信丢掉高亮 span / 复杂封面无关 | 复制路径白名单样式；封面是图片无 CSS 问题 |
| 高 | IDB 配额满 | 压缩 + 失败 toast + 清理入口（设置内「清除缓存图片」P1 附带简易按钮） |
| 中 | `html-to-image` 跨域 | 引导本地上传 |
| 中 | turndown 过度转换 | Shift 纯文本；开关 |
| 中 | `page.tsx` 状态膨胀 | 严格按 §4.2 拆 hook/组件 |
| 低 | 文档数量再漂移 | 单一常量 `TEMPLATE_COUNT` 导出给 README 引用说明 |

---

## 19. Alternatives Considered（总览）

1. **做成工具箱多页面（article-tools 模式）** — 利于 SEO/静态部署，但削弱 AI/同步一体工作流 → 否，采用模式切换。  
2. **只做样式数量、不做图片与封面** — 治标不治本 → 否。  
3. **上 CodeMirror/Monaco** — 提升编辑体验但范围爆炸 → P0/P1 否。  
4. **服务端图片处理** — 与「密钥不落盘、自用」冲突 → 否，客户端 Canvas + 同步时微信侧 sharp 已有。  

---

## 20. Key Decisions

1. **工作区双模式 compose/cover**，而非外链静态封面页 — 保证与草稿同步一体。  
2. **图片协议延续 `#img-id` + IndexedDB**，而非推倒换成 `img://` — 最小迁移成本。  
3. **新增 10 套 media 皮肤而非 50+ 配色变体** — 追求气质差异。  
4. **实施顺序：图片 → 样式 → 预览/顶栏 → 粘贴/高亮 → 封面** — 依赖与风险递进。  
5. **代码高亮复制时内联、装饰仅预览** — 微信兼容优先。  
6. **封面 P0 字体仅系统/衬线栈** — 降低导出与离线失败率。  
7. **智能粘贴默开、可关、Shift 纯文本** — 平衡效率与可控。  

---

## 21. Open Questions（已给推荐默认，批准时可不改）

| # | 问题 | 推荐默认 |
|---|------|----------|
| Q1 | 封面是否要「画布内 contenteditable」？ | P0 先侧栏编辑；P1 可加画布编辑 |
| Q2 | 媒体皮肤是否允许主题色完全重染色？ | 仅强调色跟随，纸色底固定 |
| Q3 | 清除 IDB 图片入口放哪？ | 设置面板底部「存储」小节 |
| Q4 | 宽屏预览最大宽度？ | 740px（与常见公众号内容宽接近） |

---

## 22. PR Plan 汇总

| PR | 标题 | 依赖 | 主要文件 |
|----|------|------|----------|
| PR1 | feat: IndexedDB 图片管线与短链解析 | — | `_lib/images/*`, `use-markdown-tools`, `page.tsx`, clipboard |
| PR2 | feat: 媒体皮肤 ×10 与样式卡片/收藏 | — | `template-engine.ts`, `style-picker`, favorites hook, docs |
| PR3 | feat: 宽屏预览与顶栏字数/标题 | — | `preview-pane`, `app-header`, storage keys |
| PR4 | feat: 智能粘贴与代码高亮 | PR1 | paste lib, highlight, editor pane, template-engine |
| PR5 | feat: 封面工作台与同步联动 | PR1（素材可选） | `cover/*`, editor mode, wechat-sync-modal |

---

## 23. Success Criteria

- [ ] 刷新页面后，短链图片仍能预览与复制到微信可见  
- [ ] 用户可在 1 分钟内用预设导出封面并同步进草稿箱  
- [ ] 样式列表可见 ≥21 套，媒体类切换后标题/引用/代码气质明显不同  
- [ ] 从 Notion/飞书复制一篇含标题列表的文章，粘贴后结构基本正确  
- [ ] 代码块预览有高亮；粘贴公众号不乱版  
- [ ] 宽屏/手机预览可切换且滚动同步仍可用  
- [ ] 顶栏显示字数与阅读时长；标题可一键复制  
- [ ] README/AGENTS 模板数量与实现一致  
- [ ] `npm run lint` 与 `npm run build` 通过  

---

## 24. References

- 竞品梳理会话结论（article-tools / huasheng_editor）  
- 本仓库：`app/template-engine.ts`, `app/editor/page.tsx`, `app/_hooks/use-markdown-tools.ts`, `app/_components/wechat-sync-modal.tsx`, `app/api/wechat/utils.ts`  
- Agents 指南：`AGENTS.md`（实现后需改数量描述）  

---

## 附录 A — 封面预设示例（配置级）

```ts
export const COVER_PRESETS = [
  { id: "ocean-minimal", name: "海蓝极简", schemeId: "ocean", deco: "minimal" },
  { id: "magazine", name: "杂志大字", schemeId: "rose", deco: "classic", typography: { titleSize: 7, contentWidth: 80 } },
  { id: "cyber", name: "赛博夜", schemeId: "midnight", deco: "cyberpunk" },
  { id: "sphere-ai", name: "智核球体", schemeId: "core", deco: "sphere" },
  { id: "business", name: "商务石墨", schemeId: "slate", deco: "classic" },
  { id: "ink", name: "水墨", schemeId: "ink", deco: "minimal", fontKey: "serif" },
  { id: "warm", name: "暖橙文档", schemeId: "amber", deco: "classic" },
  { id: "forest", name: "翠林", schemeId: "emerald", deco: "classic" },
] as const;
```

## 附录 B — 复制前 HTML 处理管道

```text
renderArticle(md, template, tweaks)
  → expandFunBlocks（现有）
  → resolveImageSrcToDataUrl（新）
  → inlineCodeHighlight（新）
  → stripPreviewOnlyNodes（新）
  → useClipboardCopy / wechat sync
```

预览管道可跳过 dataUrl 与 strip，使用 objectURL + 预览装饰。
