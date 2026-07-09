export const IMAGE_REF_RE = /!\[([^\]]*)\]\(#(img-[\w-]+)\)/g;

export function extractImageIds(markdown: string): string[] {
  const ids = new Set<string>();
  const re = new RegExp(IMAGE_REF_RE.source, "g");
  let m: RegExpExecArray | null = re.exec(markdown);
  while (m !== null) {
    ids.add(m[2]);
    m = re.exec(markdown);
  }
  return [...ids];
}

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
