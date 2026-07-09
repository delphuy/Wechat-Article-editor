/**
 * Electron 主进程：用捆绑的 Node 启动 Next.js standalone，再打开窗口。
 */
const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

const APP_VERSION = app.getVersion();
const isDev = !app.isPackaged;
const PORT = Number(process.env.WAE_PORT || 17831);
const HOST = "127.0.0.1";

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
  // 开发：若当前进程是 node 则用它
  if (process.execPath.toLowerCase().includes("node")) {
    return process.execPath;
  }
  return process.platform === "win32" ? "node.exe" : "node";
}

function waitForServer(url, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(url);
      });
      req.on("error", () => {
        if (serverProcess && serverProcess.exitCode !== null) {
          reject(
            new Error(
              `服务进程已退出 (code=${serverProcess.exitCode})，详见日志:\n${getLogPath()}`,
            ),
          );
          return;
        }
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`服务启动超时: ${url}\n日志: ${getLogPath()}`));
          return;
        }
        setTimeout(tryOnce, 300);
      });
    };
    tryOnce();
  });
}

function startProductionServer() {
  const standaloneDir = getStandaloneDir();
  const serverJs = path.join(standaloneDir, "server.js");
  const nodeBin = getNodeBinary();

  log("standaloneDir=", standaloneDir);
  log("serverJs=", serverJs, "exists=", fs.existsSync(serverJs));
  log("nodeBin=", nodeBin, "exists=", fs.existsSync(nodeBin) || nodeBin === "node" || nodeBin === "node.exe");

  if (!fs.existsSync(serverJs)) {
    throw new Error(`找不到 server.js:\n${serverJs}`);
  }
  if (path.isAbsolute(nodeBin) && !fs.existsSync(nodeBin)) {
    throw new Error(`找不到 Node 运行时:\n${nodeBin}`);
  }

  serverProcess = spawn(nodeBin, [serverJs], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      // 避免把 Electron 相关变量传给 Node 子进程
      ELECTRON_RUN_AS_NODE: undefined,
      PORT: String(PORT),
      HOSTNAME: HOST,
      NODE_ENV: "production",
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

  return waitForServer(`http://${HOST}:${PORT}`);
}

async function resolveAppUrl() {
  if (isDev) {
    const devUrl = process.env.WAE_DEV_URL || "http://127.0.0.1:3000";
    log("dev mode, waiting for", devUrl);
    await waitForServer(devUrl, 120000);
    return devUrl;
  }
  return startProductionServer();
}

function createSplash() {
  splashWindow = new BrowserWindow({
    width: 420,
    height: 220,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    frame: true,
    autoHideMenuBar: true,
    show: true,
    title: `Wechat Article editor v${APP_VERSION}`,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;font-family:Segoe UI,Microsoft YaHei,sans-serif;background:#f4f5f7;color:#111827;
      display:flex;align-items:center;justify-content:center;height:100vh}
    .box{text-align:center;padding:24px}
    h1{font-size:16px;margin:0 0 8px}
    p{font-size:13px;color:#6b7280;margin:0}
  </style></head><body><div class="box">
    <h1>Wechat Article editor v${APP_VERSION}</h1>
    <p>正在启动本地服务，请稍候…</p>
  </div></body></html>`;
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
    title: `Wechat Article editor v${APP_VERSION}`,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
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

  await mainWindow.loadURL(url);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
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
      if (!isDev) createSplash();
      const url = await resolveAppUrl();
      log("app url ready", url);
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
