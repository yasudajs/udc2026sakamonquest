import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PDF_PATH = path.join(ROOT_DIR, "docs", "presentation.pdf");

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
      if (relPath === "/") relPath = "/docs/presentation.html";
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
      if (!this.eventListeners.has(method)) {
        this.eventListeners.set(method, new Set());
      }
      this.eventListeners.get(method).add(handler);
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

async function main() {
  const browserExe = findBrowserExecutable();
  if (!browserExe) {
    throw new Error("Neither Chrome nor Edge was found.");
  }

  const previewDir = process.env.SLIDE_PREVIEW_DIR || "";
  const { server, baseUrl } = await startStaticServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sakamon-pdf-"));
  let child = null;
  let cdp = null;

  try {
    const launched = await launchBrowser(browserExe, userDataDir);
    child = launched.child;
    cdp = new CdpClient(launched.pageWsUrl);

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const loaded = cdp.once("Page.loadEventFired");
    await cdp.send("Page.navigate", { url: `${baseUrl}/docs/presentation.html` });
    await loaded;
    await sleep(500);

    // Wait for all images to decode
    const imgStatus = await cdp.eval(`(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
      })));
      const broken = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'));
      return { total: imgs.length, broken };
    })()`);

    if (imgStatus.broken.length > 0) {
      throw new Error(`Broken images in presentation: ${imgStatus.broken.join(", ")}`);
    }
    console.log(`All ${imgStatus.total} images loaded successfully.`);

    // Check slide count & overflow for each slide
    const slideAudit = await cdp.eval(`(() => {
      const slides = Array.from(document.querySelectorAll('.slide'));
      const results = [];
      slides.forEach((s, idx) => {
        const prevClass = s.className;
        s.style.display = 'flex';
        s.style.position = 'relative';
        results.push({
          slide: idx + 1,
          clientHeight: s.clientHeight,
          scrollHeight: s.scrollHeight,
          clientWidth: s.clientWidth,
          scrollWidth: s.scrollWidth,
        });
        s.style.display = '';
        s.style.position = '';
        s.className = prevClass;
      });
      return results;
    })()`);

    if (slideAudit.length !== 13) {
      throw new Error(`Expected 13 slides, found ${slideAudit.length}`);
    }

    const overflows = slideAudit.filter(
      (r) => r.scrollHeight > 720 || r.scrollWidth > 1280
    );
    if (overflows.length > 0) {
      console.warn("Slide overflow detected:", JSON.stringify(overflows));
    } else {
      console.log("All 13 slides fit within 1280x720 with zero overflow.");
    }

    if (previewDir) {
      fs.mkdirSync(previewDir, { recursive: true });
      await cdp.eval(`document.querySelector('.nav-bar').style.display = 'none';`);
      for (let i = 1; i <= slideAudit.length; i++) {
        await cdp.eval(`(() => {
          const slides = Array.from(document.querySelectorAll('.slide'));
          slides.forEach((s, idx) => s.classList.toggle('is-active', idx === ${i - 1}));
          document.getElementById('deck-viewport').style.transform = 'none';
        })()`);
        await sleep(100);
        const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
        const outPng = path.join(previewDir, `slide-${String(i).padStart(2, "0")}.png`);
        fs.writeFileSync(outPng, Buffer.from(data, "base64"));
      }
      await cdp.eval(`document.querySelector('.nav-bar').style.display = '';`);
      console.log(`Saved 12 slide previews to ${previewDir}`);
    }

    // Export PDF
    const { data: pdfBase64 } = await cdp.send("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
    });

    const pdfBuf = Buffer.from(pdfBase64, "base64");
    if (pdfBuf.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new Error("Generated file does not have a valid %PDF- header");
    }
    fs.writeFileSync(PDF_PATH, pdfBuf);
    console.log(`Generated ${PDF_PATH} (${pdfBuf.length} bytes)`);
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
      // ignore
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
