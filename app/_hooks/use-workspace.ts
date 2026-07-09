import { useCallback, useEffect, useState } from "react";
import {
  listMarkdownFiles,
  pickDirectory,
  readFileText,
  supportsDirectoryPicker,
  writeFileText,
  writeVersionSnapshot,
  type FsDirectoryHandle,
  type WorkspaceMdFile,
} from "../_lib/fs-access";
import type { ShowToast } from "./use-toast";

type UseWorkspaceParams = {
  inputText: string;
  setInputText: (value: string) => void;
  showToast: ShowToast;
};

export function useWorkspace({ inputText, setInputText, showToast }: UseWorkspaceParams) {
  // SSR 与客户端都默认 true，挂载后再探测，避免 hydration mismatch
  const [supported, setSupported] = useState(true);
  const [rootHandle, setRootHandle] = useState<FsDirectoryHandle | null>(null);
  const [rootName, setRootName] = useState("");
  const [files, setFiles] = useState<WorkspaceMdFile[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [lastVersionPath, setLastVersionPath] = useState<string | null>(null);

  useEffect(() => {
    setSupported(supportsDirectoryPicker());
  }, []);

  const refreshFiles = useCallback(async (root: FsDirectoryHandle) => {
    const list = await listMarkdownFiles(root);
    setFiles(list);
    return list;
  }, []);

  const openFolder = useCallback(async () => {
    if (!supportsDirectoryPicker()) {
      showToast("当前浏览器不支持打开文件夹，请使用 Chrome / Edge", "error");
      return;
    }
    try {
      setIsBusy(true);
      const root = await pickDirectory();
      const list = await refreshFiles(root);
      setRootHandle(root);
      setRootName(root.name);
      setActivePath(null);
      setDirty(false);
      setLastSavedAt(null);
      setLastVersionPath(null);
      showToast(`已打开「${root.name}」，共 ${list.length} 个 Markdown`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      const msg = err instanceof Error ? err.message : "打开文件夹失败";
      showToast(msg, "error");
    } finally {
      setIsBusy(false);
    }
  }, [refreshFiles, showToast]);

  const selectFile = useCallback(
    async (path: string) => {
      if (!rootHandle) return;
      const target = files.find((f) => f.path === path);
      if (!target) return;

      if (dirty && activePath && activePath !== path) {
        const ok = window.confirm("当前文件尚未保存，确定切换并丢弃未保存修改？");
        if (!ok) return;
      }

      try {
        setIsBusy(true);
        const text = await readFileText(target.handle);
        setInputText(text);
        setActivePath(path);
        setDirty(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "读取文件失败";
        showToast(msg, "error");
      } finally {
        setIsBusy(false);
      }
    },
    [activePath, dirty, files, rootHandle, setInputText, showToast],
  );

  const markDirty = useCallback(() => {
    if (activePath) setDirty(true);
  }, [activePath]);

  const saveCurrent = useCallback(async () => {
    if (!rootHandle || !activePath) {
      showToast("请先打开文件夹并选择一个 Markdown 文件", "error");
      return;
    }
    const target = files.find((f) => f.path === activePath);
    if (!target) {
      showToast("当前文件句柄已失效，请重新打开文件夹", "error");
      return;
    }

    try {
      setIsBusy(true);
      await writeFileText(target.handle, inputText);
      const versionPath = await writeVersionSnapshot(rootHandle, activePath, inputText);
      setDirty(false);
      setLastSavedAt(new Date().toLocaleString("zh-CN"));
      setLastVersionPath(versionPath);
      showToast(`已保存，版本：${versionPath.split("/").pop()}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存失败";
      showToast(msg, "error");
    } finally {
      setIsBusy(false);
    }
  }, [activePath, files, inputText, rootHandle, showToast]);

  const closeFolder = useCallback(() => {
    if (dirty && !window.confirm("有未保存修改，确定关闭文件夹？")) return;
    setRootHandle(null);
    setRootName("");
    setFiles([]);
    setActivePath(null);
    setDirty(false);
    setLastSavedAt(null);
    setLastVersionPath(null);
  }, [dirty]);

  return {
    supported,
    rootHandle,
    rootName,
    files,
    activePath,
    dirty,
    isBusy,
    lastSavedAt,
    lastVersionPath,
    openFolder,
    selectFile,
    saveCurrent,
    closeFolder,
    markDirty,
    setDirty,
  };
}
