import { useCallback, useRef, type MouseEvent } from "react";

/**
 * 避免在弹窗内拖选文字时，mouseup 落在遮罩上导致误关。
 * 仅当 mousedown 与 click 都发生在遮罩本身，且没有文本选中时才关闭。
 */
export function useBackdropCloser(onClose: () => void) {
  const downOnBackdrop = useRef(false);

  const onMouseDown = useCallback((e: MouseEvent<HTMLDivElement>) => {
    downOnBackdrop.current = e.target === e.currentTarget;
  }, []);

  const onClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget && downOnBackdrop.current) {
        const selected = window.getSelection()?.toString();
        if (!selected) {
          onClose();
        }
      }
      downOnBackdrop.current = false;
    },
    [onClose],
  );

  return { onMouseDown, onClick };
}
