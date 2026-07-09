"use client";

import { useCallback, useRef, useState } from "react";
import { compressImage } from "../_lib/images/image-compressor";
import {
  blobToDataUrl,
  createImageId,
  extractImageIds,
} from "../_lib/images/image-protocol";
import { clearAllImages, getImage, saveImage } from "../_lib/images/image-store";

/**
 * 本地图片库：压缩 → IndexedDB 持久化 → objectURL 预览缓存。
 * 预览用 objectURL；复制/同步用 dataURL（resolveForExport）。
 */
export function useImageLibrary() {
  const [version, setVersion] = useState(0);
  const urlByIdRef = useRef<Map<string, string>>(new Map());

  const bumpVersion = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const ingestFile = useCallback(
    async (file: File, name?: string): Promise<{ id: string }> => {
      const compressed = await compressImage(file);
      const id = createImageId();
      const recordName = name?.trim() || file.name || "图片";

      await saveImage({
        id,
        blob: compressed.blob,
        name: recordName,
        mimeType: compressed.mimeType,
        originalSize: compressed.originalSize,
        compressedSize: compressed.compressedSize,
        createdAt: Date.now(),
      });

      const objectUrl = URL.createObjectURL(compressed.blob);
      urlByIdRef.current.set(id, objectUrl);
      bumpVersion();
      return { id };
    },
    [bumpVersion],
  );

  const ensureResolved = useCallback(async (markdown: string): Promise<Map<string, string>> => {
    const ids = extractImageIds(markdown);
    const map = new Map<string, string>();

    for (const id of ids) {
      let url = urlByIdRef.current.get(id);
      if (!url) {
        const record = await getImage(id);
        if (record?.blob) {
          url = URL.createObjectURL(record.blob);
          urlByIdRef.current.set(id, url);
        }
      }
      if (url) {
        map.set(id, url);
      }
    }

    return map;
  }, []);

  const resolveForExport = useCallback(async (markdown: string): Promise<Map<string, string>> => {
    const ids = extractImageIds(markdown);
    const map = new Map<string, string>();

    for (const id of ids) {
      const record = await getImage(id);
      if (record?.blob) {
        const dataUrl = await blobToDataUrl(record.blob);
        map.set(id, dataUrl);
      }
    }

    return map;
  }, []);

  const clearAll = useCallback(async () => {
    for (const url of urlByIdRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    urlByIdRef.current.clear();
    await clearAllImages();
    bumpVersion();
  }, [bumpVersion]);

  return {
    version,
    /** 当前缓存的 objectURL 映射（可变 ref 内容，随 version 同步） */
    urlById: urlByIdRef.current,
    ingestFile,
    ensureResolved,
    resolveForExport,
    clearAll,
  };
}
