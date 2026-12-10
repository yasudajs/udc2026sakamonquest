import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MONSTERS, renderMonsterSvg } from "../js/monsters.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SLOPES_PATH = path.join(ROOT_DIR, "data", "slopes.json");
const DOCS_DIR = path.join(ROOT_DIR, "docs");

const PAD_X = 48;
const PAD_TOP = 116;
const PAD_BOTTOM = 40;
const CARD_W = 180;
const CARD_H = 196;
const GAP_X = 18;
const GAP_Y = 16;

const LAYOUTS = [
  { cols: 7, rows: 11, baseName: "sakamon-all-77" },
  { cols: 10, rows: 8, baseName: "sakamon-all-77-10x8" },
];

function getCanvasSize(cols, rows) {
  return {
    width: PAD_X * 2 + cols * CARD_W + (cols - 1) * GAP_X,
    height: PAD_TOP + PAD_BOTTOM + rows * CARD_H + (rows - 1) * GAP_Y,
  };
}

const FONT_FAMILY =
  '"BIZ UDPGothic", "Yu Gothic UI", "Hiragino Maru Gothic ProN", "Meiryo", sans-serif';

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function extractSvgInner(svgText) {
  const trimmed = svgText.trim();
  const match = trimmed.match(/^<svg\b[^>]*>([\s\S]*?)<\/svg>$/i);
  if (!match) {
    throw new Error("Unexpected SVG wrapper format in renderMonsterSvg output");
  }
  return match[1].trim();
}

function renderSlopeName(name) {
  const centerX = CARD_W / 2;
  if (name.length > 13 && name.includes("（")) {
    const idx = name.indexOf("（");
    const line1 = name.slice(0, idx);
    const line2 = name.slice(idx);
    return `
      <text x="${centerX}" y="170" text-anchor="middle" font-size="10" font-weight="600" fill="#6b7280">${escapeXml(line1)}</text>
      <text x="${centerX}" y="184" text-anchor="middle" font-size="9.5" font-weight="500" fill="#6b7280">${escapeXml(line2)}</text>`;
  }
  const fontSize = name.length > 10 ? 10 : 11.5;
  return `<text x="${centerX}" y="174" text-anchor="middle" font-size="${fontSize}" font-weight="600" fill="#6b7280">${escapeXml(name)}</text>`;
}

function buildPosterSvg(slopes, { cols, rows }) {
  const { width, height } = getCanvasSize(cols, rows);
  const cards = slopes
    .map((s, i) => {
      const m = MONSTERS[s.monster_id];
      const innerSvg = extractSvgInner(renderMonsterSvg(s.monster_id, "happy"));

      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = PAD_X + col * (CARD_W + GAP_X);
      const y = PAD_TOP + row * (CARD_H + GAP_Y);

      const numLabel = `#${s.map_number}`;
      const badgeW = numLabel.length >= 3 ? 38 : 32;
      const nameFontSize = m.name.length >= 7 ? 13.5 : 16;

      return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="16" fill="#ffffff" stroke="#e5e7eb" stroke-width="1.5"/>
      <rect x="10" y="10" width="160" height="118" rx="12" fill="${escapeXml(m.themeBg)}"/>
      <rect x="14" y="14" width="${badgeW}" height="22" rx="11" fill="${escapeXml(m.themeColor)}"/>
      <text x="${14 + badgeW / 2}" y="29" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">${escapeXml(numLabel)}</text>
      <svg x="34" y="14" width="112" height="112" viewBox="0 0 160 160">
        ${innerSvg}
      </svg>
      <text x="${CARD_W / 2}" y="150" text-anchor="middle" font-size="${nameFontSize}" font-weight="800" fill="#1f2937">${escapeXml(m.name)}</text>
      ${renderSlopeName(s.name)}
    </g>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <style>
    text {
      font-family: ${FONT_FAMILY};
    }
  </style>
  <rect x="0" y="0" width="${width}" height="${height}" fill="#fffaf0"/>
  <rect x="16" y="16" width="${width - 32}" height="${height - 32}" rx="24" fill="none" stroke="#fed7aa" stroke-width="2"/>
  <rect x="${PAD_X}" y="38" width="10" height="54" rx="5" fill="#f97316"/>
  <text x="${PAD_X + 24}" y="66" font-size="32" font-weight="900" fill="#1f2937">長崎さかもんクエスト 全77さかもん一覧</text>
  <text x="${PAD_X + 24}" y="94" font-size="16" font-weight="600" fill="#6b7280">長崎の坂道を守る 77体の「さかもん」たち（#1〜#77）</text>
${cards}
</svg>
`;
}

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

function renderPngWithBrowser(svgContent, outPngPath, width, height) {
  const browserExe = findBrowserExecutable();
  if (!browserExe) {
    throw new Error("Neither Chrome nor Edge executable was found for PNG rendering.");
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sakamon-poster-"));
  const tmpHtmlPath = path.join(tmpDir, "poster.html");
  try {
    const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: #fffaf0;
  }
  svg {
    display: block;
  }
</style>
</head>
<body>
${svgContent}
</body>
</html>`;
    fs.writeFileSync(tmpHtmlPath, html, "utf8");

    const fileUrl = pathToFileURL(tmpHtmlPath).href;
    execFileSync(
      browserExe,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=2",
        `--window-size=${width},${height}`,
        `--screenshot=${outPngPath}`,
        fileUrl,
      ],
      { stdio: "inherit" }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function readPngDimensions(pngPath) {
  const fd = fs.openSync(pngPath, "r");
  try {
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    const sig = buf.subarray(0, 8).toString("hex");
    if (sig !== "89504e470d0a1a0a") {
      throw new Error(`Invalid PNG signature in ${pngPath}`);
    }
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } finally {
    fs.closeSync(fd);
  }
}

function main() {
  const slopes = JSON.parse(fs.readFileSync(SLOPES_PATH, "utf8"));
  if (!Array.isArray(slopes) || slopes.length !== 77) {
    throw new Error(`Expected 77 slopes, got ${slopes?.length}`);
  }

  const sorted = [...slopes].sort(
    (a, b) => (a.map_number ?? 999) - (b.map_number ?? 999)
  );

  for (const s of sorted) {
    if (!s.monster_id || !MONSTERS[s.monster_id]) {
      throw new Error(`Missing monster definition for slope ${s.id} (${s.monster_id})`);
    }
    const svg = renderMonsterSvg(s.monster_id, "happy");
    if (!svg || !svg.trim()) {
      throw new Error(`Empty SVG for monster ${s.monster_id}`);
    }
  }

  fs.mkdirSync(DOCS_DIR, { recursive: true });
  for (const layout of LAYOUTS) {
    const outSvgPath = path.join(DOCS_DIR, `${layout.baseName}.svg`);
    const outPngPath = path.join(DOCS_DIR, `${layout.baseName}.png`);
    const { width, height } = getCanvasSize(layout.cols, layout.rows);

    const svgContent = buildPosterSvg(sorted, layout);
    fs.writeFileSync(outSvgPath, svgContent, "utf8");
    console.log(`Generated ${outSvgPath} (${fs.statSync(outSvgPath).size} bytes)`);

    renderPngWithBrowser(svgContent, outPngPath, width, height);
    const dims = readPngDimensions(outPngPath);
    console.log(
      `Generated ${outPngPath} (${fs.statSync(outPngPath).size} bytes, ${dims.width}x${dims.height}px)`
    );
  }
}

main();
