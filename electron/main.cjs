/**
 * Electron 主进程：用捆绑的 Node 启动 Next.js standalone，再打开窗口。
 * 优化：更快探测就绪、直接打开 /editor、启动页尽早显示。
 */
const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

const APP_VERSION = app.getVersion();
const isDev = !app.isPackaged;
const PORT = Number(process.env.WAE_PORT || 17831);
const HOST = "127.0.0.1";
const EDITOR_PATH = "/editor";

let mainWindow = null;
let splashWindow = null;
let serverProcess = null;
let logStream = null;

function getLogPath() {
  try {
    return path.join(app.getPath("userData"), "desktop-launch.log");
  } catch {
    return path.join(os.tmpdir(), "wechat-article-editor-launch.log");
  }
}

function log(...parts) {
  const line = `[${new Date().toISOString()}] ${parts.map(String).join(" ")}\n`;
  try {
    if (!logStream) {
      logStream = fs.createWriteStream(getLogPath(), { flags: "a" });
    }
    logStream.write(line);
  } catch {
    // ignore
  }
  console.log(...parts);
}

function getStandaloneDir() {
  return path.join(process.resourcesPath, "standalone");
}

/** 打包后优先用捆绑 Node；开发态用系统 node / 当前 node */
function getNodeBinary() {
  if (!isDev) {
    const bundled = path.join(
      process.resourcesPath,
      "bin",
      process.platform === "win32" ? "node.exe" : "node",
    );
    if (fs.existsSync(bundled)) return bundled;
  }
  if (process.execPath.toLowerCase().includes("node")) {
    return process.execPath;
  }
  return process.platform === "win32" ? "node.exe" : "node";
}

function appBaseUrl() {
  return `http://${HOST}:${PORT}`;
}

function editorUrl(base) {
  const root = (base || appBaseUrl()).replace(/\/$/, "");
  return `${root}${EDITOR_PATH}`;
}

/** TCP 探测端口是否在听（比完整 HTTP 更轻） */
function waitForPort(host, port, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (serverProcess && serverProcess.exitCode !== null) {
        reject(
          new Error(
            `服务进程已退出 (code=${serverProcess.exitCode})，详见日志:\n${getLogPath()}`,
          ),
        );
        return;
      }
      const socket = net.connect({ host, port }, () => {
        socket.end();
        resolve();
      });
      socket.on("error", () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`端口未就绪: ${host}:${port}\n日志: ${getLogPath()}`));
          return;
        }
        // 前 3 秒 80ms 一探，之后 200ms，尽快发现就绪
        const elapsed = Date.now() - start;
        setTimeout(attempt, elapsed < 3000 ? 80 : 200);
      });
    };
    attempt();
  });
}

/**
 * 端口就绪即可返回 URL。
 * 不要在这里再 GET /editor：冷启动首包编译很慢，预热一次 + loadURL 再请求等于等两遍。
 * 主窗口 loadURL 即完成真正的首屏加载。
 */
async function waitForServerReady(url, timeoutMs = 45000) {
  const parsed = new URL(url);
  const port = Number(parsed.port || (parsed.protocol === "https:" ? 443 : 80));
  await waitForPort(parsed.hostname, port, timeoutMs);
  return url;
}

function startProductionServer() {
  const standaloneDir = getStandaloneDir();
  const serverJs = path.join(standaloneDir, "server.js");
  const nodeBin = getNodeBinary();

  log("standaloneDir=", standaloneDir);
  log("serverJs=", serverJs, "exists=", fs.existsSync(serverJs));
  log(
    "nodeBin=",
    nodeBin,
    "exists=",
    fs.existsSync(nodeBin) || nodeBin === "node" || nodeBin === "node.exe",
  );

  if (!fs.existsSync(serverJs)) {
    throw new Error(`找不到 server.js:\n${serverJs}`);
  }
  if (path.isAbsolute(nodeBin) && !fs.existsSync(nodeBin)) {
    throw new Error(`找不到 Node 运行时:\n${nodeBin}`);
  }

  // 尽早拉起 Node，与启动页并行
  serverProcess = spawn(nodeBin, [serverJs], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: undefined,
      PORT: String(PORT),
      HOSTNAME: HOST,
      NODE_ENV: "production",
      // 略微降低冷启动噪音
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  serverProcess.stdout?.on("data", (buf) => log("[next:out]", buf.toString().trim()));
  serverProcess.stderr?.on("data", (buf) => log("[next:err]", buf.toString().trim()));
  serverProcess.on("error", (err) => log("[next:spawn-error]", err.message));
  serverProcess.on("exit", (code, signal) => {
    log(`[next] exit code=${code} signal=${signal}`);
  });

  // 直接探测 /editor，少一次首页 307
  return waitForServerReady(editorUrl());
}

async function resolveAppUrl() {
  if (isDev) {
    const devBase = process.env.WAE_DEV_URL || "http://127.0.0.1:3000";
    const url = editorUrl(devBase);
    log("dev mode, waiting for", url);
    await waitForServerReady(url, 120000);
    return url;
  }
  return startProductionServer();
}

function createSplash() {
  // 固定内容尺寸，禁止滚动；边框画在内层，避免 100vh+border 溢出出现滚动条
  splashWindow = new BrowserWindow({
    width: 400,
    height: 176,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    frame: false,
    transparent: false,
    alwaysOnTop: true,
    center: true,
    autoHideMenuBar: true,
    show: false,
    backgroundColor: "#f4f5f7",
    title: `Wechat Article editor v${APP_VERSION}`,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;box-sizing:border-box}
  *,*::before,*::after{box-sizing:border-box}
  body{
    font-family:Segoe UI,Microsoft YaHei,sans-serif;
    background:#f4f5f7;color:#111827;
    display:flex;align-items:center;justify-content:center;
    overflow:hidden;
  }
  .box{
    width:100%;height:100%;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    text-align:center;padding:20px 16px;
    border:1px solid #e5e7eb;border-radius:10px;
    overflow:hidden;
  }
  h1{font-size:15px;margin:0 0 8px;font-weight:600;line-height:1.3}
  p{font-size:12px;color:#6b7280;margin:0 0 12px;line-height:1.4}
  .bar{width:160px;height:4px;background:#e5e7eb;border-radius:999px;overflow:hidden;flex-shrink:0}
  .bar>i{display:block;height:100%;width:40%;background:#2563eb;border-radius:999px;
    animation:slide 1s ease-in-out infinite}
  @keyframes slide{0%{transform:translateX(-100%)}100%{transform:translateX(350%)}}
</style></head><body><div class="box">
  <h1>Wechat Article editor <span style="color:#2563eb">v${APP_VERSION}</span></h1>
  <p>正在启动本地服务…</p>
  <div class="bar"><i></i></div>
</div></body></html>`;
  splashWindow.once("ready-to-show", () => {
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.show();
  });
  splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  splashWindow.on("closed", () => {
    splashWindow = null;
  });
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

async function createMainWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f4f5f7",
    title: `Wechat Article editor v${APP_VERSION}`,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      // 略微加快首屏
      backgroundThrottling: false,
    },
    icon: path.join(__dirname, "icon.png"),
  });

  mainWindow.once("ready-to-show", () => {
    closeSplash();
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    shell.openExternal(target);
    return { action: "deny" };
  });

  // 最长等待 ready-to-show；超时也强行显示，避免“一直没界面”
  const showFallback = setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      log("ready-to-show timeout, force show");
      closeSplash();
      mainWindow.show();
    }
  }, 12000);

  mainWindow.on("closed", () => {
    clearTimeout(showFallback);
    mainWindow = null;
  });

  await mainWindow.loadURL(url);
  clearTimeout(showFallback);
}

function stopServer() {
  if (!serverProcess || serverProcess.killed) return;
  try {
    if (process.platform === "win32" && serverProcess.pid) {
      spawn("taskkill", ["/pid", String(serverProcess.pid), "/f", "/t"], {
        windowsHide: true,
        stdio: "ignore",
      });
    } else {
      serverProcess.kill("SIGTERM");
    }
  } catch (err) {
    log("stop server failed", err);
  }
  serverProcess = null;
}

function failAndQuit(err) {
  const message = err instanceof Error ? err.message : String(err);
  log("FATAL", message);
  closeSplash();
  dialog.showErrorBox(
    "Wechat Article editor 启动失败",
    `${message}\n\n日志文件:\n${getLogPath()}`,
  );
  stopServer();
  app.quit();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else if (splashWindow) {
      splashWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    log("app ready, packaged=", app.isPackaged, "version=", APP_VERSION);
    try {
      // 先闪启动页，再等服务，减少“双击后没反应”的感觉
      if (!isDev) createSplash();
      const t0 = Date.now();
      const url = await resolveAppUrl();
      log("app url ready", url, `waited ${Date.now() - t0}ms`);
      await createMainWindow(url);
    } catch (err) {
      failAndQuit(err);
    }

    app.on("activate", async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        try {
          const url = await resolveAppUrl();
          await createMainWindow(url);
        } catch (err) {
          failAndQuit(err);
        }
      }
    });
  });

  app.on("window-all-closed", () => {
    stopServer();
    if (process.platform !== "darwin") app.quit();
  });

  app.on("before-quit", () => {
    stopServer();
    try {
      logStream?.end();
    } catch {
      // ignore
    }
  });
}
