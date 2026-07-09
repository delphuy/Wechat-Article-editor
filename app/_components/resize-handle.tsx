"use client";

import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from "react";

type ResizeHandleProps = {
  /** 指针水平位移（px），右为正 */
  onDrag: (dx: number) => void;
  /** 双击恢复默认宽度 */
  onReset?: () => void;
  label?: string;
};

/**
 * 竖向拖拽分隔条：pointer capture + 键盘微调。
 */
export function ResizeHandle({
  onDrag,
  onReset,
  label = "拖拽调节栏宽，双击恢复默认",
}: ResizeHandleProps) {
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  const endDrag = useCallback(() => {
    draggingRef.current = false;
    document.body.style.removeProperty("cursor");
    document.body.style.removeProperty("user-select");
  }, []);

  const onPointerDown = useCallback((e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    e.preventDefault();
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      if (dx === 0) return;
      lastXRef.current = e.clientX;
      onDrag(dx);
    },
    [onDrag],
  );

  const onPointerUp = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      endDrag();
    },
    [endDrag],
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      const step = e.shiftKey ? 24 : 8;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onDrag(-step);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        onDrag(step);
      } else if (e.key === "Home" && onReset) {
        e.preventDefault();
        onReset();
      }
    },
    [onDrag, onReset],
  );

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => onReset?.()}
      onKeyDown={onKeyDown}
      className="group relative z-30 hidden w-2 shrink-0 cursor-col-resize touch-none items-stretch border-0 bg-transparent p-0 outline-none md:flex focus-visible:ring-2 focus-visible:ring-(--neo-accent)"
    >
      <span className="mx-auto my-3 w-0.5 rounded-full bg-(--neo-line) transition-colors group-hover:bg-(--neo-accent) group-active:bg-(--neo-accent) group-focus-visible:bg-(--neo-accent)" />
    </button>
  );
}
