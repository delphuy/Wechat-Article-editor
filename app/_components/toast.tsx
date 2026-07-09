import { Check, X } from "lucide-react";
import type { ToastState } from "../_types/formatter";

type ToastProps = {
  toast: ToastState;
};

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  return (
    <div className="fixed top-14 left-1/2 z-[100] -translate-x-1/2 animate-in fade-in slide-in-from-top-4 duration-300 transition-all pointer-events-none">
      <div
        className={`pointer-events-auto px-4 py-2 rounded-lg border border-(--neo-line) shadow-md text-sm font-semibold flex items-center gap-2 text-white ${
          toast.type === "success" ? "bg-(--neo-green)" : "bg-(--neo-danger)"
        }`}
      >
        {toast.type === "success" ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
        <span className="max-w-[min(90vw,28rem)] break-words">{toast.message}</span>
      </div>
    </div>
  );
}
