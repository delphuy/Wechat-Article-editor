/** 动态导入 html-to-image，将封面 DOM 导出为 PNG data URL */
export async function exportCoverPng(
  node: HTMLElement,
  pixelRatio = 2,
): Promise<string> {
  const { toPng } = await import("html-to-image");
  return toPng(node, {
    pixelRatio,
    cacheBust: true,
    // 透明边缘在部分浏览器会变黑，强制用节点背景
    backgroundColor: undefined,
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
