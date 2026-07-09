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
};

export default nextConfig;
