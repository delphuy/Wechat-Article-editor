const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "0.0.0";

export function AppFooter() {
  return (
    <footer className="bg-(--neo-app-header) border-t border-(--neo-line) py-1 px-3 shrink-0">
      <div className="w-full mx-auto flex flex-row justify-between items-center gap-2 text-[11px] neo-text-muted">
        <span className="font-medium text-(--neo-ink)">
          Wechat Article editor <span className="font-normal">v{APP_VERSION}</span>
        </span>
        <span className="truncate">本地 Markdown · 微信公众号排版</span>
      </div>
    </footer>
  );
}
