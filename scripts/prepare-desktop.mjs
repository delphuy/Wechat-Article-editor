/**
 * Next standalone 产物补全：
 * 1) 复制 static / public
 * 2) 展开 standalone 内符号链接（便携版 Temp 不能依赖工程目录）
 * 3) 捆绑 Node 运行时
 */
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next", "standalone");
const staticDir = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");
const packageJsonPath = path.join(root, "package.json");
const binDir = path.join(root, "resources-bin");

function copyDirPlain(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = path.join(src, name);
    const to = path.join(dest, name);
    const st = lstatSync(from);
    if (st.isDirectory() && !st.isSymbolicLink()) {
      copyDirPlain(from, to);
    } else if (!st.isSymbolicLink()) {
      mkdirSync(path.dirname(to), { recursive: true });
      copyFileSync(from, to);
    }
  }
}

function robocopyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  try {
    execFileSync(
      "robocopy",
      [src, dest, "/E", "/COPY:DAT", "/R:2", "/W:1", "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"],
      { windowsHide: true },
    );
  } catch (err) {
    // robocopy: 0-7 = success
    if (err.status === undefined || err.status >= 8) {
      throw err;
    }
  }
}

/** 将目录树中的 symlink/junction 替换为真实文件副本（用 robocopy，避免 Node cp 崩溃） */
function materializeSymlinks(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    let st;
    try {
      st = lstatSync(full);
    } catch {
      continue;
    }

    if (st.isSymbolicLink()) {
      let real;
      try {
        real = realpathSync(full);
      } catch (err) {
        console.warn("[prepare-desktop] skip broken link:", full, err.message);
        rmSync(full, { recursive: true, force: true });
        continue;
      }

      // 删除链接本身（Windows 目录链接用 rmSync）
      rmSync(full, { recursive: true, force: true });
      try {
        const realSt = lstatSync(real);
        if (realSt.isDirectory()) {
          robocopyDir(real, full);
        } else {
          mkdirSync(path.dirname(full), { recursive: true });
          copyFileSync(real, full);
        }
        console.log("[prepare-desktop] materialized:", path.relative(standalone, full));
      } catch (err) {
        console.warn("[prepare-desktop] materialize failed:", full, err.message);
      }
      continue;
    }

    if (st.isDirectory()) {
      materializeSymlinks(full);
    }
  }
}

if (!existsSync(standalone)) {
  console.error("[prepare-desktop] 缺少 .next/standalone，请先执行 next build");
  process.exit(1);
}
if (!existsSync(path.join(standalone, "server.js"))) {
  console.error("[prepare-desktop] 缺少 standalone/server.js");
  process.exit(1);
}
if (!existsSync(staticDir)) {
  console.error("[prepare-desktop] 缺少 .next/static");
  process.exit(1);
}

console.log("[prepare-desktop] copy .next/static -> standalone/.next/static");
copyDirPlain(staticDir, path.join(standalone, ".next", "static"));

if (existsSync(publicDir)) {
  console.log("[prepare-desktop] copy public -> standalone/public");
  copyDirPlain(publicDir, path.join(standalone, "public"));
}

console.log("[prepare-desktop] materialize symlinks under standalone");
materializeSymlinks(standalone);

// 确认不再有符号链接
try {
  execFileSync("cmd", ["/c", `dir /al /s "${standalone}"`], { encoding: "utf8", windowsHide: true });
} catch (err) {
  const out = `${err.stdout || ""}${err.stderr || ""}`;
  if (out.includes("SYMLINK") || out.includes("<SYMLINKD>")) {
    console.warn("[prepare-desktop] warning: still has reparse points\n", out.slice(0, 500));
  }
}

if (!existsSync(path.join(standalone, "node_modules", "next"))) {
  console.error("[prepare-desktop] standalone 缺少 node_modules/next");
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8"));
const standalonePkgPath = path.join(standalone, "package.json");
if (existsSync(standalonePkgPath)) {
  const standalonePkg = JSON.parse(readFileSync(standalonePkgPath, "utf8"));
  standalonePkg.version = pkg.version;
  standalonePkg.name = pkg.name;
  writeFileSync(standalonePkgPath, `${JSON.stringify(standalonePkg, null, 2)}\n`);
}

const logo = path.join(publicDir, "logo.png");
const electronIcon = path.join(root, "electron", "icon.png");
if (existsSync(logo)) {
  mkdirSync(path.dirname(electronIcon), { recursive: true });
  copyFileSync(logo, electronIcon);
  console.log("[prepare-desktop] copy logo -> electron/icon.png");
}

mkdirSync(binDir, { recursive: true });
const nodeName = process.platform === "win32" ? "node.exe" : "node";
const nodeDest = path.join(binDir, nodeName);
copyFileSync(process.execPath, nodeDest);
console.log("[prepare-desktop] bundle node ->", nodeDest);

console.log(`[prepare-desktop] done (v${pkg.version})`);
