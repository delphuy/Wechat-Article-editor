/**
 * electron-builder 默认会丢掉 extraResources 中的 node_modules。
 * afterPack 用 robocopy / 递归拷贝把完整 standalone 强制覆盖进 resources。
 */
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

function copyWithRobocopy(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  // /E 含子目录；/NFL 等减少日志；退出码 0-7 表示成功
  const result = execFileSync(
    "robocopy",
    [src, dest, "/E", "/COPY:DAT", "/R:2", "/W:1", "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"],
    { windowsHide: true, encoding: "utf8" },
  );
  return result;
}

function copyDirNode(src, dest) {
  fs.cpSync(src, dest, { recursive: true, force: true });
}

function forceCopy(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (process.platform === "win32") {
    try {
      copyWithRobocopy(src, dest);
      return;
    } catch (err) {
      // robocopy 成功时 status 可能非 0，execFileSync 会抛错；看 status
      if (err.status !== undefined && err.status < 8) {
        return;
      }
      console.warn("[afterPack] robocopy failed, fallback fs.cpSync:", err.message);
    }
  }
  copyDirNode(src, dest);
}

exports.default = async function afterPack(context) {
  const projectDir = context.packager.projectDir;
  const appOutDir = context.appOutDir;
  const platform = context.electronPlatformName;

  const resourcesDir =
    platform === "darwin"
      ? path.join(
          appOutDir,
          `${context.packager.appInfo.productFilename}.app`,
          "Contents",
          "Resources",
        )
      : path.join(appOutDir, "resources");

  const srcStandalone = path.join(projectDir, ".next", "standalone");
  const destStandalone = path.join(resourcesDir, "standalone");
  const srcBin = path.join(projectDir, "resources-bin");
  const destBin = path.join(resourcesDir, "bin");

  if (!fs.existsSync(path.join(srcStandalone, "server.js"))) {
    throw new Error(`[afterPack] 缺少 ${srcStandalone}/server.js`);
  }
  if (!fs.existsSync(path.join(srcStandalone, "node_modules", "next"))) {
    throw new Error(`[afterPack] 源 standalone 缺少 node_modules/next（请先 prepare-desktop）`);
  }

  console.log(`[afterPack] force-copy standalone -> ${destStandalone}`);
  forceCopy(srcStandalone, destStandalone);

  if (fs.existsSync(srcBin)) {
    console.log(`[afterPack] force-copy bin -> ${destBin}`);
    forceCopy(srcBin, destBin);
  }

  const hasNext = fs.existsSync(path.join(destStandalone, "node_modules", "next"));
  const hasServer = fs.existsSync(path.join(destStandalone, "server.js"));
  console.log(`[afterPack] verify server.js=${hasServer} next=${hasNext}`);
  if (!hasNext || !hasServer) {
    throw new Error("[afterPack] 拷贝后校验失败：standalone 不完整");
  }
};
