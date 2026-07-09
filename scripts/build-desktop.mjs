/**
 * 桌面端多平台打包入口。
 * 用法：
 *   node scripts/build-desktop.mjs              # win + linux（当前为 Windows 时）
 *   node scripts/build-desktop.mjs --win
 *   node scripts/build-desktop.mjs --mac
 *   node scripts/build-desktop.mjs --linux
 *   node scripts/build-desktop.mjs --all
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const args = process.argv.slice(2);

function run(cmd, cmdArgs, opts = {}) {
  console.log(`\n> ${cmd} ${cmdArgs.join(" ")}\n`);
  const result = spawnSync(cmd, cmdArgs, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
    ...opts,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const wantAll = args.includes("--all") || args.length === 0;
const wantWin = wantAll || args.includes("--win");
const wantMac = args.includes("--mac") || args.includes("--all");
const wantLinux = wantAll || args.includes("--linux");

console.log(`========================================`);
console.log(`  Wechat Article editor 桌面端打包`);
console.log(`  version: ${pkg.version}`);
console.log(`  platform: ${process.platform}`);
console.log(`  targets: win=${wantWin} mac=${wantMac} linux=${wantLinux}`);
console.log(`========================================`);

// 1) Next 生产构建（standalone）
run("npm", ["run", "build"]);

// 2) 补齐 standalone 资源
run("node", ["scripts/prepare-desktop.mjs"]);

if (!existsSync(path.join(root, ".next", "standalone", "server.js"))) {
  console.error("standalone/server.js 不存在，构建失败");
  process.exit(1);
}

// 3) electron-builder（分平台调用，避免某一平台失败中断其余产物）
const jobs = [];

if (wantWin) {
  jobs.push({
    name: "Windows",
    args: ["electron-builder", "--win", "--x64", "--publish", "never"],
  });
}

if (wantLinux) {
  if (process.platform === "win32") {
    // Windows 上无法生成 AppImage/deb/rpm（缺 mksquashfs 等 Linux 工具），改打 zip + tar.gz
    console.warn(
      "\n[提示] 当前为 Windows：Linux 将打包为 zip / tar.gz。\n" +
        "AppImage / deb / rpm 请在 Linux 上执行: npm run desktop:linux\n",
    );
    jobs.push({
      name: "Linux (zip/tar.gz)",
      args: [
        "electron-builder",
        "--linux",
        "zip",
        "tar.gz",
        "--x64",
        "--publish",
        "never",
      ],
    });
  } else {
    jobs.push({
      name: "Linux",
      args: ["electron-builder", "--linux", "--x64", "--publish", "never"],
    });
  }
}

if (wantMac) {
  if (process.platform !== "darwin") {
    console.warn(
      "\n[警告] macOS 安装包必须在 macOS 上构建，已跳过。\n" +
        "请在 Mac 上执行: npm run desktop:mac\n",
    );
  } else {
    jobs.push({
      name: "macOS",
      args: ["electron-builder", "--mac", "--publish", "never"],
    });
  }
}

if (jobs.length === 0) {
  console.error("没有可构建的目标平台");
  process.exit(1);
}

const failed = [];
for (const job of jobs) {
  console.log(`\n---------- 打包 ${job.name} ----------`);
  const result = spawnSync("npx", job.args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    failed.push(job.name);
    console.error(`[失败] ${job.name} 退出码 ${result.status}`);
  } else {
    console.log(`[成功] ${job.name}`);
  }
}

if (failed.length) {
  console.error(`\n以下目标失败: ${failed.join(", ")}`);
  process.exit(1);
}

console.log(`\n完成。安装包输出目录: ${path.join(root, "release")}`);
console.log(`版本: ${pkg.version}`);
