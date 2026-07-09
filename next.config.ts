import path from "node:path";
import type { NextConfig } from "next";
import packageJson from "./package.json";

/**
 * Worktree 内开发时，上级目录还有 package-lock，Turbopack 会误选父根。
 * 用配置文件所在目录作为 root（不要用 process.cwd()，某些环境下会卡编译）。
 */
const packageRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // 关闭开发态右下角 Next.js Dev Tools 指示器（错误浮层仍会显示）
  devIndicators: false,
  // Electron / 桌面端打包需要独立可运行产物
  output: "standalone",
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  turbopack: {
    root: packageRoot,
  },
};

export default nextConfig;
