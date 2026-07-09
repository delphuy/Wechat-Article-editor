# P0/P1 编辑器升级实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 按已批准规格实现图片管线、21 套皮肤与样式 UX、宽屏预览与顶栏信息、智能粘贴与代码高亮、封面工作台及草稿同步联动。

**架构：** 保持 Next.js App Router + 客户端 hooks 组装；纯逻辑放 `app/_lib/*`，UI 放 `app/_components/*`。图片用 IndexedDB + `#img-id` 短链；封面为 `WorkspaceMode=cover` 独立三栏；渲染仍走 `renderArticle`，复制/同步前统一做图片 dataURL 与代码高亮内联。

**技术栈：** 现有 React 19 / Next 16 / marked / TypeScript；新增 `html-to-image`、`turndown`、`highlight.js`；纯函数测试用 `vitest`。

**规格：** `docs/superpowers/specs/2026-07-09-p0-p1-editor-upgrade-design.md`（Approved）

**执行顺序：** 任务 0 → PR1(1–4) → PR2(5–7) → PR3(8–9) → PR4(10–12) → PR5(13–15) → 收尾(16)。每完成一个 PR 级任务组后执行 `npm run lint` 与 `npm run build`。

---

## 文件结构（锁定拆分）

### 新建

| 路径 | 职责 |
|------|------|
| `vitest.config.ts` | 单元测试配置 |
| `app/_lib/images/image-store.ts` | IndexedDB CRUD + objectURL 缓存 |
| `app/_lib/images/image-compressor.ts` | Canvas 压缩 |
| `app/_lib/images/image-protocol.ts` | 扫描/替换 `#img-id`、blob↔dataURL |
| `app/_lib/images/image-protocol.test.ts` | 协议单测 |
| `app/_hooks/use-image-library.ts` | 图片入库 + resolve map 的 React hook |
| `app/_lib/paste/html-to-markdown.ts` | 富文本 → MD |
| `app/_lib/paste/html-to-markdown.test.ts` | 粘贴转换单测 |
| `app/_hooks/use-smart-paste.ts` | 粘贴编排（图优先 / HTML / plain） |
| `app/_lib/highlight/code-highlight.ts` | hljs 高亮 + 复制前内联 |
| `app/_lib/highlight/code-highlight.test.ts` | 高亮单测 |
| `app/_hooks/use-style-favorites.ts` | 收藏 + 最近 |
| `app/_components/style-picker.tsx` | 样式卡片网格 UI |
| `app/_lib/cover/types.ts` | CoverConfig 类型 |
| `app/_lib/cover/presets.ts` | 配色/装饰/8 预设 |
| `app/_lib/cover/export-cover.ts` | html-to-image 封装 |
| `app/_hooks/use-cover-state.ts` | 封面配置持久化 |
| `app/_components/cover/cover-workspace.tsx` | 封面三栏壳 |
| `app/_components/cover/cover-canvas.tsx` | 导出目标画布 |
| `app/_components/cover/cover-content-panel.tsx` | 左文案 |
| `app/_components/cover/cover-style-panel.tsx` | 右样式 |
| `app/_components/cover/cover-presets-strip.tsx` | 底部署 |

### 修改

| 路径 | 职责变更 |
|------|----------|
| `package.json` | 依赖 + `test` script |
| `app/_lib/formatter-constants.ts` | storage keys、`TEMPLATE_COUNT=21`、示例文案 |
| `app/_types/formatter.ts` | `PreviewMode`、`WorkspaceMode` |
| `app/_hooks/use-markdown-tools.ts` | 走图片库，不再只写内存 Map |
| `app/_hooks/use-clipboard-copy.ts` | 可选：接受已 resolve 的 HTML（保持简单可不动） |
| `app/_hooks/use-template-prefs.ts` | 可扩展 previewMode 或独立 hook |
| `app/template-engine.ts` | 10 媒体皮肤 + swatches + 代码高亮钩子 |
| `app/editor/page.tsx` | 组装图片 resolve、模式切换、导出管道 |
| `app/_components/settings-pane.tsx` | 接入 StylePicker；存储清理入口 |
| `app/_components/preview-pane.tsx` | phone/wide |
| `app/_components/app-header.tsx` | 模式切换、字数、标题复制 |
| `app/_components/markdown-editor-pane.tsx` | 绑定 smart paste（若 props 变） |
| `app/_components/wechat-sync-modal.tsx` | 接收外部 cover dataURL 初值 |
| `README.md` / `AGENTS.md` / `lib/site-config.ts` | 21 套模板描述 |

---

## 任务 0：测试脚手架 + storage 常量

**文件：**
- 创建：`vitest.config.ts`
- 修改：`package.json`
- 修改：`app/_lib/formatter-constants.ts`
- 修改：`app/_types/formatter.ts`

- [ ] **步骤 1：安装测试与后续依赖（一次装齐，避免反复 npm）**

```bash
npm install -D vitest
npm install html-to-image turndown highlight.js
npm install -D @types/turndown
```

（若 `@types/turndown` 不存在则跳过 types 包，为 turndown 写最小 `declare module "turndown"` 于 `app/_types/turndown.d.ts`。）

- [ ] **步骤 2：添加 vitest 配置与 script**

`vitest.config.ts`：

```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["app/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

`package.json` scripts 增加：

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **步骤 3：扩展类型与 storage keys**

`app/_types/formatter.ts` 追加：

```ts
export type PreviewMode = "phone" | "wide";
export type WorkspaceMode = "compose" | "cover";
```

`app/_lib/formatter-constants.ts` 的 `uiStorageKeys` 改为：

```ts
export const uiStorageKeys = {
  templateId: "wechat-article-editor-template-id",
  category: "wechat-article-editor-category",
  formatTweaks: "wechat-article-editor-format-tweaks",
  previewMode: "wechat-article-editor-preview-mode",
  styleFavorites: "wechat-article-editor-style-favorites",
  styleRecent: "wechat-article-editor-style-recent",
  coverConfig: "wechat-article-editor-cover-config",
  smartPaste: "wechat-article-editor-smart-paste",
} as const;

/** 对外文案与校验用的模板总数（与 allTemplates.length 保持一致） */
export const TEMPLATE_COUNT = 21;
export const TEMPLATE_CATEGORY_COUNT = 5;
```

- [ ] **步骤 4：运行空测试确认脚手架**

```bash
npm run test
```

预期：无测试文件时 vitest 可能 exit 1「No test files」——先建占位 `app/_lib/images/image-protocol.test.ts`：

```ts
import { describe, expect, it } from "vitest";

describe("scaffold", () => {
  it("works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

再跑 `npm run test` 预期 PASS。

- [ ] **步骤 5：Commit**

```bash
git add package.json package-lock.json vitest.config.ts app/_types/formatter.ts app/_lib/formatter-constants.ts app/_lib/images/image-protocol.test.ts
git commit -m "chore: add vitest and P0/P1 storage keys"
```

---

## 任务 1（PR1）：图片协议纯函数

**文件：**
- 创建：`app/_lib/images/image-protocol.ts`
- 修改：`app/_lib/images/image-protocol.test.ts`

- [ ] **步骤 1：编写失败的协议测试**

```ts
import { describe, expect, it } from "vitest";
import {
  extractImageIds,
  replaceImageRefs,
  IMAGE_REF_RE,
} from "./image-protocol";

describe("image-protocol", () => {
  it("extracts #img- ids from markdown", () => {
    const md = "a ![x](#img-1) b ![y](#img-1736-abc) c ![z](https://a.com/1.png)";
    expect(extractImageIds(md).sort()).toEqual(["img-1", "img-1736-abc"].sort());
  });

  it("replaces refs using map, leaves unknown and urls", () => {
    const md = "![a](#img-1) ![b](#img-missing) ![c](https://x.com/p.png)";
    const out = replaceImageRefs(md, new Map([["img-1", "blob:http://local/1"]]));
    expect(out).toContain("](blob:http://local/1)");
    expect(out).toContain("](#img-missing)");
    expect(out).toContain("](https://x.com/p.png)");
  });
});
```

- [ ] **步骤 2：运行确认失败**

```bash
npm run test
```

预期：FAIL，无法 resolve `./image-protocol`。

- [ ] **步骤 3：实现 `image-protocol.ts`**

```ts
/** 匹配 Markdown 图片目标 #img-... */
export const IMAGE_REF_RE = /!\[([^\]]*)\]\(#(img-[\w-]+)\)/g;

export function extractImageIds(markdown: string): string[] {
  const ids = new Set<string>();
  const re = new RegExp(IMAGE_REF_RE.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown)) !== null) {
    ids.add(m[2]);
  }
  return [...ids];
}

/** 将 #img-id 替换为 map 中的 URL（objectURL 或 dataURL） */
export function replaceImageRefs(
  markdown: string,
  urlById: Map<string, string>,
): string {
  return markdown.replace(IMAGE_REF_RE, (full, alt: string, id: string) => {
    const url = urlById.get(id);
    if (!url) return full;
    return `![${alt}](${url})`;
  });
}

export function createImageId(): string {
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
```

- [ ] **步骤 4：测试通过**

```bash
npm run test
```

预期：PASS。

- [ ] **步骤 5：Commit**

```bash
git add app/_lib/images/image-protocol.ts app/_lib/images/image-protocol.test.ts
git commit -m "feat(images): add markdown image short-ref protocol"
```

---

## 任务 2（PR1）：ImageStore + Compressor

**文件：**
- 创建：`app/_lib/images/image-store.ts`
- 创建：`app/_lib/images/image-compressor.ts`

> 浏览器 API 为主；compressor 在 node 单测中可跳过，用类型与导出完整性保证。手工验证为主。

- [ ] **步骤 1：实现 ImageStore**

```ts
// app/_lib/images/image-store.ts
const DB_NAME = "WechatArticleEditorImages";
const STORE = "images";
const VERSION = 1;

export type ImageRecord = {
  id: string;
  blob: Blob;
  name: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  createdAt: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveImage(record: ImageRecord): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getImage(id: string): Promise<ImageRecord | undefined> {
  const db = await openDb();
  const result = await new Promise<ImageRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result as ImageRecord | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function deleteImage(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function clearAllImages(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
```

- [ ] **步骤 2：实现 Compressor**

```ts
// app/_lib/images/image-compressor.ts
export type CompressOptions = {
  maxEdge?: number;
  quality?: number;
};

export type CompressResult = {
  blob: Blob;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
};

const DEFAULT_MAX = 1920;
const DEFAULT_QUALITY = 0.85;
export const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export async function compressImage(
  file: Blob,
  options: CompressOptions = {},
): Promise<CompressResult> {
  const originalSize = file.size;
  if (originalSize > MAX_SOURCE_BYTES) {
    throw new Error("图片超过 10MB 限制");
  }

  const mime = file.type || "image/jpeg";
  if (mime === "image/gif" || mime === "image/svg+xml") {
    return { blob: file, mimeType: mime, originalSize, compressedSize: file.size };
  }

  const maxEdge = options.maxEdge ?? DEFAULT_MAX;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const bitmap = await createImageBitmap(file);
  try {
    let { width, height } = bitmap;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    width = Math.round(width * scale);
    height = Math.round(height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 不可用");
    if (mime === "image/png") {
      ctx.clearRect(0, 0, width, height);
    } else {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bitmap, 0, 0, width, height);

    const outType = mime === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
        outType,
        outType === "image/jpeg" ? quality : undefined,
      );
    });

    if (blob.size >= originalSize) {
      return { blob: file, mimeType: mime, originalSize, compressedSize: file.size };
    }
    return {
      blob,
      mimeType: outType,
      originalSize,
      compressedSize: blob.size,
    };
  } finally {
    bitmap.close();
  }
}
```

- [ ] **步骤 3：Commit**

```bash
git add app/_lib/images/image-store.ts app/_lib/images/image-compressor.ts
git commit -m "feat(images): add IndexedDB store and canvas compressor"
```

---

## 任务 3（PR1）：useImageLibrary + 接入编辑器

**文件：**
- 创建：`app/_hooks/use-image-library.ts`
- 修改：`app/_hooks/use-markdown-tools.ts`
- 修改：`app/editor/page.tsx`

- [ ] **步骤 1：实现 hook**

`use-image-library.ts` 对外 API：

```ts
export function useImageLibrary() {
  // state: urlById: Map<string, string>  (object URLs for preview)
  // methods:
  //   ingestFile(file: File, name?: string): Promise<{ id: string }>
  //   ensureResolved(markdown: string): Promise<Map<string, string>>
  //   resolveForExport(markdown: string): Promise<Map<string, string>> // data URLs
  //   clearAll(): Promise<void>
  // 兼容旧 session：migrateFromLegacyMap(map: Map<string, string>)
}
```

实现要点：
- `ingestFile`：`compressImage` → `saveImage` → `URL.createObjectURL` 写入 `urlById`
- `ensureResolved`：`extractImageIds` → 对缺失 id `getImage` → objectURL
- `resolveForExport`：blob → `blobToDataUrl`
- 组件卸载时不要立刻 revoke 全部 URL（刷新前预览需要）；`clearAll` 时 revoke + `clearAllImages`

- [ ] **步骤 2：改造 `use-markdown-tools`**

将 `setImageMap` / `imageCounterRef` 依赖改为可选的：

```ts
ingestImageFile?: (file: File, alt?: string) => Promise<string>; // 返回 markdown 片段 ![alt](#id)
```

`handlePaste` / `handleFileChange`：
1. 有 `ingestImageFile` 则用其插入 `![图片](#${id})`（注意换行与光标）
2. 无则保留旧 Map 逻辑作 fallback（一个版本周期）

删除对 `imageCounterRef` 的硬依赖路径优先走 library。

- [ ] **步骤 3：改造 `page.tsx`**

```ts
const imageLibrary = useImageLibrary();

// 去掉或降级 imageMap state：
// 首次 mount 若仍有内存需求可兼容；新路径：
const [previewUrlMap, setPreviewUrlMap] = useState<Map<string, string>>(new Map());

useEffect(() => {
  let cancelled = false;
  (async () => {
    const map = await imageLibrary.ensureResolved(inputText);
    if (!cancelled) setPreviewUrlMap(map);
  })();
  return () => {
    cancelled = true;
  };
}, [inputText, imageLibrary.version]); // version 在 ingest 后 +1

const processedMarkdown = useMemo(
  () => replaceImageRefs(inputText, previewUrlMap),
  [inputText, previewUrlMap],
);

const handleCopy = async () => {
  const exportMap = await imageLibrary.resolveForExport(inputText);
  const md = replaceImageRefs(inputText, exportMap);
  const html = renderArticle(md, currentTemplate, formatTweaks);
  await copyToClipboard(html);
};

// 同步：同样用 resolveForExport 再 renderArticle
```

WeChat modal 的 `html` prop 改为导出用 HTML（data URL 版），不要传 blob: URL。

- [ ] **步骤 4：手工验证清单**

1. 粘贴截图 → 编辑器出现 `![图片](#img-...)` 短链  
2. 预览显示图  
3. F5 刷新 → 预览仍显示  
4. 复制到公众号测试 → 图片可见  
5. >10MB 图 → toast 错误  

- [ ] **步骤 5：lint + build + commit**

```bash
npm run lint
npm run build
git add app/_hooks/use-image-library.ts app/_hooks/use-markdown-tools.ts app/editor/page.tsx
git commit -m "feat(images): wire IndexedDB image library into editor"
```

---

## 任务 4（PR1）：设置内清除缓存图片

**文件：**
- 修改：`app/_components/settings-pane.tsx`
- 修改：`app/editor/page.tsx`（传入 onClearImages）

- [ ] **步骤 1：在设置面板「微调」下方增加「存储」小节**

按钮「清除本地图片缓存」→ 确认对话框 → 调用 `imageLibrary.clearAll()` → toast 成功。说明文案：图片存在本机浏览器，清除后短链将无法预览。

- [ ] **步骤 2：Commit**

```bash
git commit -am "feat(images): add clear image cache control in settings"
```

**PR1 完成标准：** 刷新保图、复制出图、可清理缓存、`npm run build` 通过。

---

## 任务 5（PR2）：10 套媒体皮肤

**文件：**
- 修改：`app/template-engine.ts`

- [ ] **步骤 1：扩展 TemplateConfig**

```ts
previewSwatches?: [string, string, string];
tags?: string[];
```

- [ ] **步骤 2：实现 10 个 SkinBuilder**

按规格 id 列表实现（每个 builder 约 40–80 行，固定 `backgroundColor`）：

- `media-ft-warm` — 奶油底 `#fff1e5`，强调 `#990f3d`  
- `media-broadsheet` — 白底，黑标题，细线  
- `media-late-red` — 朱红 `#d32f2f` 色块 h2  
- `media-claude-oat` — `#faf9f7` + `#C15F3C`  
- `media-tech-cyan` — 青左边线 + 深 pre  
- `media-apple-air` — 浅灰字 `#6e6e73`，大留白  
- `media-ink-wash` — 疏行高、低对比  
- `media-guardian-navy` — `#052962` / 点缀黄引用  
- `media-dossier` — `#f5f0e8` 暖纸（background-color 纯色，点阵可省略以兼容微信）  
- `media-mono-magazine` — 居中衬线标题、首行缩进  

每个 `SkinDef`：

```ts
{
  id: "media-ft-warm",
  name: "财经暖报",
  desc: "奶油纸底与酒红强调，适合财经长文",
  category: "media",
  defaultColor: "#990f3d",
  build: buildMediaFtWarm,
}
```

- [ ] **步骤 3：categoriesList 增加媒体**

```ts
const categoriesList = [
  { id: "reading", name: "阅读" },
  { id: "business", name: "商务" },
  { id: "tech", name: "技术" },
  { id: "style", name: "风格" },
  { id: "media", name: "媒体" },
];
```

在 `buildTemplate` 中写入 `previewSwatches`（从 background / h1 color / themeColor 提取三色数组）。

- [ ] **步骤 4：断言数量**

在 `template-engine.ts` 文件末尾或测试中：

```ts
// image-protocol 旁可加 template-count.test.ts
import { allTemplates, groupedTemplates } from "../template-engine";
import { TEMPLATE_COUNT } from "./formatter-constants";

it("template count matches constant", () => {
  expect(allTemplates.length).toBe(TEMPLATE_COUNT);
  expect(groupedTemplates).toHaveLength(5);
});
```

注意：`template-engine` 依赖 marked/浏览器相关时，vitest 需能 import——若失败，将该测试改为仅导出 `skinDefs.length` 的纯计数模块，或在 test 中 mock。若 import 过重，则用手工 + `console.assert` 在 dev 跳过单测。

**优先方案：** 把 `skinDefs` 长度导出：

```ts
export const TEMPLATE_SKIN_COUNT = skinDefs.length;
```

单测只测 `formatter-constants.TEMPLATE_COUNT === 21` 与实现后人工确认 `allTemplates.length`。

- [ ] **步骤 5：Commit**

```bash
git add app/template-engine.ts
git commit -m "feat(templates): add 10 media skins and media category"
```

---

## 任务 6（PR2）：样式收藏 hook + StylePicker

**文件：**
- 创建：`app/_hooks/use-style-favorites.ts`
- 创建：`app/_components/style-picker.tsx`
- 修改：`app/_components/settings-pane.tsx`

- [ ] **步骤 1：实现 favorites hook**

```ts
export function useStyleFavorites() {
  // favorites: string[]
  // recent: string[] (max 8)
  // toggleFavorite(id)
  // pushRecent(id)
  // isFavorite(id)
  // hydrate from uiStorageKeys.styleFavorites / styleRecent
}
```

- [ ] **步骤 2：实现 StylePicker UI**

Props：

```ts
type StylePickerProps = {
  groupedTemplates: TemplateGroup[];
  currentTemplateId: string;
  currentCategory: string;
  onSelectCategory: (id: string) => void;
  onSelectTemplate: (id: string) => void;
  favorites: string[];
  recent: string[];
  onToggleFavorite: (id: string) => void;
};
```

UI：
- 横向 Chip：`全部 | 收藏 | 最近 | 阅读 | … | 媒体`
- 网格卡片：`previewSwatches` 三色条 + name + desc 一行
- 星标按钮 `stopPropagation`

「收藏」分类：过滤 `favorites`；空态文案。  
「最近」：按 recent 顺序展示。

- [ ] **步骤 3：替换 settings-pane 内原模板列表**

选中模板时 `onSelectTemplate` → page 内 `setCurrentTemplateId` + `pushRecent`。

- [ ] **步骤 4：Commit**

```bash
git add app/_hooks/use-style-favorites.ts app/_components/style-picker.tsx app/_components/settings-pane.tsx app/editor/page.tsx
git commit -m "feat(ui): style card picker with favorites and recent"
```

---

## 任务 7（PR2）：文档口径同步

**文件：**
- 修改：`README.md`、`AGENTS.md`、`lib/site-config.ts`、`app/_lib/formatter-constants.ts` 示例文案

- [ ] **步骤 1：全文替换过时「72 套」为「21 套」/「5 类」**

`lib/site-config.ts`：

```ts
export const SITE_DESCRIPTION =
  "Wechat Article editor：Markdown 转微信排版。21 套模板、AI 一键优化、封面制作、草稿同步。";

export const EDITOR_DESCRIPTION =
  "Wechat Article editor：AI 智能排版，21 套精美模板，封面与草稿同步，即开即用。";
```

`AGENTS.md`：删除「72 套 / 6 大类」旧描述，改为 21 套、5 类（阅读/商务/技术/风格/媒体），并记录图片管线与封面能力（与实现同步写）。

- [ ] **步骤 2：Commit**

```bash
git commit -am "docs: align template count and feature list with 21 skins"
```

**PR2 完成标准：** 21 套可选、卡片+收藏可用、文档一致。

---

## 任务 8（PR3）：宽屏预览

**文件：**
- 修改：`app/_components/preview-pane.tsx`
- 修改：`app/editor/page.tsx`

- [ ] **步骤 1：PreviewPane 增加 props**

```ts
previewMode: PreviewMode;
onPreviewModeChange: (mode: PreviewMode) => void;
```

- [ ] **步骤 2：UI**

预览区顶部工具条（sticky）：

- 按钮组：手机图标 / 宽屏图标  
- `phone`：保持现有 `neo-phone-shell max-w-[360px]`  
- `wide`：`max-w-[740px] w-full rounded-xl border ... p-6` 无手机框  

- [ ] **步骤 3：持久化**

page 内：

```ts
const [previewMode, setPreviewMode] = useState<PreviewMode>("phone");
useEffect(() => {
  const v = localStorage.getItem(uiStorageKeys.previewMode);
  if (v === "phone" || v === "wide") setPreviewMode(v);
}, []);
const updatePreviewMode = (m: PreviewMode) => {
  setPreviewMode(m);
  localStorage.setItem(uiStorageKeys.previewMode, m);
};
```

- [ ] **步骤 4：Commit**

```bash
git commit -am "feat(preview): add phone/wide preview mode toggle"
```

---

## 任务 9（PR3）：顶栏字数与标题复制

**文件：**
- 修改：`app/_components/app-header.tsx`
- 修改：`app/editor/page.tsx`

- [ ] **步骤 1：扩展 AppHeader props**

```ts
articleTitle?: string;
wordCount?: WordCount;
onCopyTitle?: () => void;
workspaceMode?: WorkspaceMode;
onWorkspaceModeChange?: (mode: WorkspaceMode) => void;
```

- [ ] **步骤 2：UI**

- 中部（`hidden md:flex`）：截断标题 + 复制图标按钮  
- 字数：`{chars} 字 · {readTime} 分钟`  
- 右侧或标题旁 Segmented：`编辑 | 封面`（为 PR5 预留；PR3 可先只显示编辑，封面按钮 disabled 或隐藏直到 PR5）

**本任务：** 先实现标题+字数；封面切换在任务 13 启用。

- [ ] **步骤 3：page 传入 wordCount、articleTitle、copy handler**

```ts
const handleCopyTitle = async () => {
  if (!articleTitle) {
    showToast("暂无标题（请用 # 一级标题）", "error");
    return;
  }
  await navigator.clipboard.writeText(articleTitle);
  showToast("标题已复制");
};
```

- [ ] **步骤 4：Commit**

```bash
git commit -am "feat(header): show word count, read time, and copy title"
```

**PR3 完成标准：** 宽屏可切换；顶栏信息可见。

---

## 任务 10（PR4）：html-to-markdown 单测与实现

**文件：**
- 创建：`app/_lib/paste/html-to-markdown.ts`
- 创建：`app/_lib/paste/html-to-markdown.test.ts`

- [ ] **步骤 1：失败测试**

```ts
import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "./html-to-markdown";

describe("htmlToMarkdown", () => {
  it("converts headings and paragraphs", () => {
    const html = "<h1>标题</h1><p>你好 <strong>世界</strong></p>";
    const md = htmlToMarkdown(html);
    expect(md).toContain("# 标题");
    expect(md).toContain("**世界**");
  });

  it("converts lists and links", () => {
    const html = "<ul><li>a</li><li><a href=\"https://x.com\">x</a></li></ul>";
    const md = htmlToMarkdown(html);
    expect(md).toMatch(/-\s+a/);
    expect(md).toContain("[x](https://x.com)");
  });

  it("strips scripts", () => {
    const html = "<p>ok</p><script>alert(1)</script>";
    const md = htmlToMarkdown(html);
    expect(md).toContain("ok");
    expect(md).not.toContain("alert");
  });
});
```

- [ ] **步骤 2：实现**

```ts
import TurndownService from "turndown";

export function htmlToMarkdown(html: string): string {
  const cleaned = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "");

  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
  });
  // 可选：保留表格的简单规则
  return td.turndown(cleaned).trim();
}
```

- [ ] **步骤 3：测试通过并 commit**

```bash
npm run test
git add app/_lib/paste/*
git commit -m "feat(paste): add HTML to Markdown converter"
```

---

## 任务 11（PR4）：useSmartPaste 接入

**文件：**
- 创建：`app/_hooks/use-smart-paste.ts`
- 修改：`app/_hooks/use-markdown-tools.ts` 或 `page.tsx` 的 onPaste
- 修改：`settings-pane` 增加智能粘贴开关（读 `uiStorageKeys.smartPaste`，默认开）

- [ ] **步骤 1：实现编排**

```ts
export function createSmartPasteHandler(opts: {
  enabled: boolean;
  ingestImageFile: (file: File) => Promise<string>; // returns markdown snippet
  insertText: (text: string) => void; // 替换选区
  showToast: ShowToast;
}) {
  return async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const { clipboardData } = e;
    if (!clipboardData) return;

    // 1) images
    const imageItems = [...clipboardData.items].filter((i) => i.type.startsWith("image/"));
    if (imageItems.length) {
      e.preventDefault();
      const parts: string[] = [];
      for (const item of imageItems) {
        const file = item.getAsFile();
        if (file) parts.push(await opts.ingestImageFile(file));
      }
      opts.insertText(parts.join("\n"));
      opts.showToast(`已插入 ${parts.length} 张图片`);
      return;
    }

    if (!opts.enabled) return; // 默认粘贴
    if (e.shiftKey) return;

    const html = clipboardData.getData("text/html");
    const plain = clipboardData.getData("text/plain");
    if (html && /<[a-z][\s\S]*>/i.test(html) && html.length > plain.length * 0.5) {
      e.preventDefault();
      let md = htmlToMarkdown(html);
      // 可选：扫描 md 中的 <img> 残留不应出现；turndown 会变 ![ ](url)
      // 对外链图片保持 URL；不强制下载（P1）
      opts.insertText(md);
      opts.showToast("已从富文本转换为 Markdown");
    }
  };
}
```

- [ ] **步骤 2：替换 editor 上 `onPaste={markdownTools.handlePaste}`**

合并：图片走 library；富文本走 smart paste。

- [ ] **步骤 3：手工测**

- 飞书/Word 复制一段 → 结构基本正确  
- Shift+粘贴 → 纯文本  
- 关开关 → 不转换  

- [ ] **步骤 4：Commit**

```bash
git commit -am "feat(paste): smart HTML paste with image pipeline"
```

---

## 任务 12（PR4）：代码高亮

**文件：**
- 创建：`app/_lib/highlight/code-highlight.ts`
- 创建：`app/_lib/highlight/code-highlight.test.ts`
- 修改：`app/template-engine.ts`（code renderer）
- 修改：`app/globals.css`（预览区 hljs token 颜色，可选）
- 修改：`page.tsx` 复制/同步管道

- [ ] **步骤 1：实现高亮工具**

```ts
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import xml from "highlight.js/lib/languages/xml";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import markdown from "highlight.js/lib/languages/markdown";

let registered = false;
function ensureHljs() {
  if (registered) return;
  for (const [name, lang] of [
    ["javascript", javascript],
    ["typescript", typescript],
    ["python", python],
    ["xml", xml],
    ["html", xml],
    ["json", json],
    ["bash", bash],
    ["shell", bash],
    ["css", css],
    ["go", go],
    ["java", java],
    ["markdown", markdown],
  ] as const) {
    hljs.registerLanguage(name, lang);
  }
  registered = true;
}

const TOKEN_COLORS: Record<string, string> = {
  keyword: "#c678dd",
  string: "#98c379",
  number: "#d19a66",
  comment: "#7f848e",
  title: "#61afef",
  built_in: "#e6c07b",
  literal: "#56b6c2",
  type: "#e5c07b",
  attr: "#d19a66",
  // ...
};

/** 预览：返回带 class 的 HTML（已转义由 hljs 处理） */
export function highlightCode(code: string, lang?: string): string {
  ensureHljs();
  const lines = code.split("\n");
  if (lines.length > 200) {
    return escapeHtml(code);
  }
  try {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

/** 复制前：把 hljs span class 转成 style color */
export function inlineHighlightHtml(html: string): string {
  // 对预览 HTML 中 class="hljs-keyword" 等替换为 style="color:..."
  return html.replace(
    /<span class="hljs-(\w+)">/g,
    (_, token: string) =>
      `<span style="color: ${TOKEN_COLORS[token] || "#abb2bf"};">`,
  );
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
```

- [ ] **步骤 2：template-engine code 渲染接入 `highlightCode`**

在现有 code block 输出的 inner HTML 使用 `highlightCode(code, language)`；语言名仍显示在 header。

预览装饰：三点圆点加 `data-preview-only="1"` 的包装（若有）。

- [ ] **步骤 3：导出管道**

```ts
function buildExportHtml(...) {
  let html = renderArticle(...);
  html = inlineHighlightHtml(html);
  html = html.replace(/data-preview-only="1"[\s\S]*?<\/div>/g, ""); // 按实际 DOM 调整
  return html;
}
```

复制与同步都用 `buildExportHtml`。

- [ ] **步骤 4：单测 token 替换 + commit**

```bash
npm run test
git commit -am "feat(highlight): syntax highlight preview with inline export"
```

**PR4 完成标准：** 智能粘贴与高亮可用；复制微信不乱。

---

## 任务 13（PR5）：封面类型、预设、状态

**文件：**
- 创建：`app/_lib/cover/types.ts`
- 创建：`app/_lib/cover/presets.ts`
- 创建：`app/_lib/cover/export-cover.ts`
- 创建：`app/_hooks/use-cover-state.ts`

- [ ] **步骤 1：类型与默认配置**（严格按规格 §5.2）

- [ ] **步骤 2：presets**

8 套 `COVER_PRESETS` + `COLOR_SCHEMES`（纯色/渐变 CSS 变量集：bg, label, title, subtitle, meta, accent）。

- [ ] **步骤 3：export-cover.ts**

```ts
export async function exportCoverPng(node: HTMLElement, pixelRatio = 2): Promise<string> {
  const { toPng } = await import("html-to-image");
  return toPng(node, { pixelRatio, cacheBust: true });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
```

- [ ] **步骤 4：useCoverState**

- load/save `uiStorageKeys.coverConfig`  
- `applyPreset(id)`  
- `setContentField` / `setVisibility` / …  
- `setLastExport(dataUrl)`  

- [ ] **步骤 5：Commit**

```bash
git add app/_lib/cover app/_hooks/use-cover-state.ts
git commit -m "feat(cover): types, presets, export helper, state hook"
```

---

## 任务 14（PR5）：封面 UI 工作台

**文件：**
- 创建：`app/_components/cover/*`
- 修改：`app/editor/page.tsx`、`app-header.tsx`

- [ ] **步骤 1：CoverCanvas**

- 根节点 `id="cover-export-root"`  
- `aspect-ratio` 随 ratio：`2.35/1` | `1/1` | `16/9`  
- CSS 变量绑定 scheme  
- deco 层：classic 网格线 / cyberpunk 扫描 / sphere 圆 / minimal 居中  
- 渲染 label、h1、subtitle、meta  

- [ ] **步骤 2：Content / Style / Presets 面板**

Neo 风格表单控件（input、range、swatch、ratio buttons）。

- [ ] **步骤 3：CoverWorkspace 壳**

三栏 grid：`320px 1fr 320px`；小屏纵向堆叠。

顶栏操作：重置、下载 PNG、复制图片、用于同步。

```ts
const onDownload = async () => {
  const node = document.getElementById("cover-export-root");
  if (!node) return;
  const dataUrl = await exportCoverPng(node as HTMLElement);
  // <a download>
  cover.setLastExport(dataUrl);
};

const onCopyImage = async () => {
  const dataUrl = await exportCoverPng(...);
  const blob = await dataUrlToBlob(dataUrl);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
};

const onUseForSync = async () => {
  const dataUrl = await exportCoverPng(...);
  cover.setLastExport(dataUrl);
  setWorkspaceMode("compose");
  setShowWeChatModal(true);
  showToast("封面已就绪，可同步到草稿箱");
};
```

- [ ] **步骤 4：page 模式切换**

```ts
const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("compose");

// workspaceMode === "cover" ? <CoverWorkspace .../> : 现有三栏
// 进入 cover 时若 title 空则 prefill articleTitle
```

Header `编辑 | 封面` 切换。

- [ ] **步骤 5：手工测三比例导出**

- [ ] **步骤 6：Commit**

```bash
git add app/_components/cover app/editor/page.tsx app/_components/app-header.tsx
git commit -m "feat(cover): cover workspace UI with export actions"
```

---

## 任务 15（PR5）：同步弹窗联动封面

**文件：**
- 修改：`app/_components/wechat-sync-modal.tsx`
- 修改：`app/editor/page.tsx`

- [ ] **步骤 1：props 增加 `initialCoverImage?: string`**

`useEffect` 当 `open` 时：

```ts
if (initialCoverImage) {
  setCoverImage(initialCoverImage);
} else {
  // 保留现有：从 html 抽首图
}
```

优先级：`initialCoverImage`（封面模块导出）> 正文首图 > 空。

- [ ] **步骤 2：page 传入 `cover.state.lastExportDataUrl`**

- [ ] **步骤 3：端到端手工**

封面「用于同步」→ 弹窗封面预览正确 → 同步草稿成功（有公众号配置时）。

- [ ] **步骤 4：Commit**

```bash
git commit -am "feat(cover): pass exported cover into WeChat sync modal"
```

**PR5 完成标准：** 封面导出与草稿封面打通。

---

## 任务 16：全量回归与规格收尾

- [ ] **步骤 1：跑全量检查**

```bash
npm run test
npm run lint
npm run build
```

预期：全部通过。

- [ ] **步骤 2：对照规格 Success Criteria 手工勾选**

见规格 §23 全部 checkbox。

- [ ] **步骤 3：更新 AGENTS.md「当前项目状态记录」**

追加：

- 已完成 IndexedDB 图片管线  
- 已完成 21 套模板（含媒体 10）  
- 已完成宽屏预览、顶栏字数、智能粘贴、代码高亮  
- 已完成封面工作台与同步联动  

- [ ] **步骤 4：最终 commit**

```bash
git commit -am "docs: record P0/P1 completion status in AGENTS"
```

---

## 规格覆盖对照

| 规格章节 | 任务 |
|----------|------|
| P0 图片管线 | 1–4 |
| P0 样式 10+卡片收藏 | 5–7 |
| P0 封面 | 13–15 |
| P1 智能粘贴 | 10–11 |
| P1 代码高亮 | 12 |
| P1 预览模式 | 8 |
| P1 收藏最近 | 6 |
| P1 顶栏信息 | 9 |
| 文档数量 | 7、16 |
| 清除 IDB | 4 |

---

## 风险提醒（实现时）

1. **复制 HTML 必须用 data URL 图**，禁止 `blob:` 进剪贴板。  
2. **媒体皮肤** 的 `backgroundColor` 必填，兼容微信暗色。  
3. **html-to-image** 跨域背景失败 → toast 引导本地上传。  
4. **page.tsx 膨胀** → 逻辑进 hooks，组件保持薄封装。  
5. **勿提交** `.env` 或用户 API Key。

---

## 执行交接

计划已完成并保存到 `docs/superpowers/plans/2026-07-09-p0-p1-editor-upgrade.md`。

两种执行方式：

1. **子代理驱动（推荐）** — 每个任务调度新子代理，任务间审查，快速迭代  
2. **内联执行** — 在当前会话用 executing-plans 批量做并设检查点  

选哪种方式？
