/** 最小 File System Access API 类型（Chrome / Edge） */

export interface FsFileHandle {
  kind: "file";
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: string | BufferSource | Blob): Promise<void>;
    close(): Promise<void>;
  }>;
}

export interface FsDirectoryHandle {
  kind: "directory";
  name: string;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<FsDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FsFileHandle>;
  values(): AsyncIterableIterator<FsHandle>;
  requestPermission?(options: { mode: "read" | "readwrite" }): Promise<PermissionState>;
  queryPermission?(options: { mode: "read" | "readwrite" }): Promise<PermissionState>;
}

export type FsHandle = FsFileHandle | FsDirectoryHandle;

export type WorkspaceMdFile = {
  path: string;
  name: string;
  handle: FsFileHandle;
};

export function supportsDirectoryPicker(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

export async function pickDirectory(): Promise<FsDirectoryHandle> {
  // @ts-expect-error experimental API
  const handle = (await window.showDirectoryPicker({
    mode: "readwrite",
  })) as FsDirectoryHandle;
  return handle;
}

function isMarkdownName(name: string) {
  const lower = name.toLowerCase();
  return lower.endsWith(".md") || lower.endsWith(".markdown");
}

/** 递归收集目录下全部 Markdown（跳过 .wechat-article-editor） */
export async function listMarkdownFiles(
  root: FsDirectoryHandle,
  basePath = "",
): Promise<WorkspaceMdFile[]> {
  const results: WorkspaceMdFile[] = [];

  for await (const entry of root.values()) {
    if (entry.name.startsWith(".")) continue;
    if (entry.name === "node_modules") continue;

    const path = basePath ? `${basePath}/${entry.name}` : entry.name;

    if (entry.kind === "directory") {
      if (entry.name === ".wechat-article-editor") continue;
      const nested = await listMarkdownFiles(entry as FsDirectoryHandle, path);
      results.push(...nested);
    } else if (entry.kind === "file" && isMarkdownName(entry.name)) {
      results.push({
        path,
        name: entry.name,
        handle: entry as FsFileHandle,
      });
    }
  }

  results.sort((a, b) => a.path.localeCompare(b.path, "zh-CN"));
  return results;
}

export async function readFileText(handle: FsFileHandle): Promise<string> {
  const file = await handle.getFile();
  return file.text();
}

export async function writeFileText(handle: FsFileHandle, content: string): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}

/** 确保嵌套目录存在，返回最深目录 handle */
export async function ensureDirPath(
  root: FsDirectoryHandle,
  segments: string[],
): Promise<FsDirectoryHandle> {
  let current = root;
  for (const segment of segments) {
    if (!segment) continue;
    current = await current.getDirectoryHandle(segment, { create: true });
  }
  return current;
}

export function formatVersionStamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

/**
 * 版本路径：.wechat-article-editor/versions/<相对目录>/<文件名不含扩展>/<时间戳>.md
 * 例：posts/a.md → .wechat-article-editor/versions/posts/a/2026-07-09_15-30-00.md
 */
export async function writeVersionSnapshot(
  root: FsDirectoryHandle,
  relativePath: string,
  content: string,
  stamp = formatVersionStamp(),
): Promise<string> {
  const normalized = relativePath.replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  const fileName = parts.pop() || "untitled.md";
  const baseName = fileName.replace(/\.(md|markdown)$/i, "") || "untitled";
  const dirSegments = [".wechat-article-editor", "versions", ...parts, baseName];
  const dir = await ensureDirPath(root, dirSegments);
  const versionName = `${stamp}.md`;
  const fileHandle = await dir.getFileHandle(versionName, { create: true });
  await writeFileText(fileHandle, content);
  return `${dirSegments.join("/")}/${versionName}`;
}
