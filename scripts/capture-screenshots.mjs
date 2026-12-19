import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT_DIR, "docs", "screenshots");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function findBrowserExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const exe of candidates) {
    if (fs.existsSync(exe)) return exe;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === "/") relPath = "/index.html";
      const filePath = path.resolve(ROOT_DIR, `.${relPath}`);
      if (!filePath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        res.end(data);
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function launchBrowser(browserExe, userDataDir) {
  const child = spawn(
    browserExe,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const portFile = path.join(userDataDir, "DevToolsActivePort");
  let port = null;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (fs.existsSync(portFile)) {
      const lines = fs.readFileSync(portFile, "utf8").trim().split(/\r?\n/);
      if (lines[0] && /^\d+$/.test(lines[0])) {
        port = Number(lines[0]);
        break;
      }
    }
    await sleep(100);
  }
  if (!port) {
    child.kill();
    throw new Error("Timed out waiting for DevToolsActivePort");
  }

  let pageWsUrl = null;
  const listDeadline = Date.now() + 10000;
  while (Date.now() < listDeadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) {
        pageWsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // retry
    }
    await sleep(100);
  }
  if (!pageWsUrl) {
    child.kill();
    throw new Error("Could not find page target WebSocket URL");
  }

  return { child, pageWsUrl };
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.eventListeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (err) => reject(err));
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) {
            p.reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
          } else {
            p.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const listeners = this.eventListeners.get(msg.method);
        if (listeners) {
          for (const fn of listeners) fn(msg.params);
        }
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  once(method, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const set = this.eventListeners.get(method);
        if (set) set.delete(handler);
        reject(new Error(`Timed out waiting for event ${method}`));
      }, timeoutMs);
      const handler = (params) => {
        clearTimeout(timer);
        const set = this.eventListeners.get(method);
        if (set) set.delete(handler);
        resolve(params);
      };
      if (!this.eventListeners.has(msgKey(method))) {
        this.eventListeners.set(msgKey(method), new Set());
      }
      this.eventListeners.get(msgKey(method)).add(handler);
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Page eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`
      );
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

function msgKey(method) {
  return method;
}

async function triggerAction(cdp, act, arg = "") {
  return cdp.eval(`(() => {
    const existing = document.querySelector('#app [data-act="${act}"]' + (${JSON.stringify(arg)} ? '[data-arg="${arg}"]' : ''));
    if (existing) {
      existing.click();
      return 'clicked-existing';
    }
    const app = document.getElementById('app');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.display = 'none';
    btn.dataset.act = ${JSON.stringify(act)};
    if (${JSON.stringify(arg)}) btn.dataset.arg = ${JSON.stringify(arg)};
    app.appendChild(btn);
    btn.click();
    btn.remove();
    return 'dispatched-synthetic';
  })()`);
}

async function saveShot(cdp, fileName) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  const outPath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(outPath, Buffer.from(data, "base64"));
  console.log(`Captured ${fileName} (${fs.statSync(outPath).size} bytes)`);
}

async function main() {
  const browserExe = findBrowserExecutable();
  if (!browserExe) {
    throw new Error("Neither Chrome nor Edge was found.");
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sakamon-shots-"));
  let child = null;
  let cdp = null;

  try {
    const launched = await launchBrowser(browserExe, userDataDir);
    child = launched.child;
    cdp = new CdpClient(launched.pageWsUrl);

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    const loaded1 = cdp.once("Page.loadEventFired");
    await cdp.send("Page.navigate", { url: `${baseUrl}/index.html` });
    await loaded1;
    await sleep(400);

    const seedState = {
      clearedIds: [
        "NS118",
        "NS108",
        "NS109",
        "NS201",
        "NS202",
        "NS101",
        "NS102",
        "NS103",
      ],
      safetySeen: true,
      trialMode: true,
      muted: true,
    };

    await cdp.eval(
      `localStorage.setItem("sakamon_quest_v2", ${JSON.stringify(JSON.stringify(seedState))});`
    );

    const loaded2 = cdp.once("Page.loadEventFired");
    await cdp.send("Page.reload", { ignoreCache: true });
    await loaded2;
    await sleep(700);

    // 1. Title screen (with befriended Sakamon preview)
    await saveShot(cdp, "01-title.png");

    // 2. Safety & how-to-play modal
    await triggerAction(cdp, "open-safety");
    await sleep(300);
    await saveShot(cdp, "02-safety.png");
    await triggerAction(cdp, "close-modal");
    await sleep(250);

    // 3. Trial mode map screen (dismiss resume modal if shown)
    await triggerAction(cdp, "start-trial");
    await sleep(300);
    await triggerAction(cdp, "close-modal");
    await sleep(3200);
    await saveShot(cdp, "03-map.png");

    // 3b. Aerial photo mode (GSI seamlessphoto)
    await triggerAction(cdp, "set-map-type", "photo");
    await sleep(3500);
    await saveShot(cdp, "03b-map-photo.png");
    await triggerAction(cdp, "set-map-type", "standard");
    await sleep(1200);

    // 4. Slope detail sheet (NS201 マンホールの坂)
    await triggerAction(cdp, "focus-slope", "NS201");
    await sleep(1600);
    await saveShot(cdp, "04-slope-detail.png");

    // 5. Encounter modal (NS201 まるまる)
    await triggerAction(cdp, "start-encounter", "NS201");
    await sleep(350);
    await saveShot(cdp, "05-encounter.png");

    // 6. Minigame: まるまるをさがせ (NS201)
    await triggerAction(cdp, "start-game", "NS201");
    await sleep(400);
    await saveShot(cdp, "06-minigame-marumaru.png");

    // 7. Minigame: なかなおり大作戦 (NS108 けんか坂)
    await triggerAction(cdp, "start-game", "NS108");
    await sleep(400);
    await saveShot(cdp, "07-minigame-gontabunta.png");

    // 8. Story card (NS108 けんか坂 kids mode)
    await triggerAction(cdp, "open-card", "NS108");
    await sleep(350);
    await saveShot(cdp, "08-story-card.png");

    // 9. Zukan modal
    await triggerAction(cdp, "open-zukan");
    await sleep(400);
    await saveShot(cdp, "09-zukan.png");
  } finally {
    if (cdp) cdp.close();
    if (child && !child.killed) {
      child.kill();
    }
    server.close();
    await sleep(300);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore locked temp files on Windows
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
