import type { NextConfig } from "next";
import packageJson from "./package.json";

const nextConfig: NextConfig = {
  // 关闭开发态右下角 Next.js Dev Tools 指示器（错误浮层仍会显示）
  devIndicators: false,
  // Electron / 桌面端打包需要独立可运行产物
  output: "standalone",
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  // 锁定 Turbopack 根为当前工程（npm run 时的 cwd），消除 worktree 多 lockfile 告警
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
