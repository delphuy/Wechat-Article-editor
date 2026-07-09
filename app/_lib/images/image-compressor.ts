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

export const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

const DEFAULT_MAX_EDGE = 1920;
const DEFAULT_QUALITY = 0.85;

function isGifOrSvg(mimeType: string): boolean {
  const type = mimeType.toLowerCase();
  return type === "image/gif" || type === "image/svg+xml";
}

function resolveOutputMimeType(inputMimeType: string): string {
  const type = inputMimeType.toLowerCase();
  if (type === "image/png") return "image/png";
  // jpeg / webp / other raster → jpeg
  return "image/jpeg";
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas conversion failed"));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === "image/jpeg" || mimeType === "image/webp" ? quality : undefined,
    );
  });
}

function computeTargetSize(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function compressImage(
  file: Blob,
  options?: CompressOptions,
): Promise<CompressResult> {
  const originalSize = file.size;
  const mimeType = file.type || "application/octet-stream";

  if (originalSize > MAX_SOURCE_BYTES) {
    throw new Error("图片超过 10MB 限制");
  }

  // gif / svg: keep as-is
  if (isGifOrSvg(mimeType)) {
    return {
      blob: file,
      mimeType,
      originalSize,
      compressedSize: originalSize,
    };
  }

  const maxEdge = options?.maxEdge ?? DEFAULT_MAX_EDGE;
  const quality = options?.quality ?? DEFAULT_QUALITY;
  const outputMimeType = resolveOutputMimeType(mimeType);

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = computeTargetSize(bitmap.width, bitmap.height, maxEdge);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to get canvas 2d context");
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const compressed = await canvasToBlob(canvas, outputMimeType, quality);

    // Prefer original when compression does not shrink the file
    if (compressed.size >= originalSize) {
      return {
        blob: file,
        mimeType,
        originalSize,
        compressedSize: originalSize,
      };
    }

    return {
      blob: compressed,
      mimeType: outputMimeType,
      originalSize,
      compressedSize: compressed.size,
    };
  } finally {
    bitmap?.close();
  }
}
