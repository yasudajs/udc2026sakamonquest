import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, "..", "icons");

// CRC32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = Math.min(1, a);
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(255 * (alpha + (buf[idx + 3] / 255) * inv)));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const s = size / 512;

  // Star polygon points in 512 space
  const starPts = [
    [256, 82], [280, 142], [344, 142], [292, 180], [312, 240],
    [256, 204], [200, 240], [220, 180], [168, 142], [232, 142],
  ];

  // Smile curve samples
  const smilePts = [];
  for (let t = 0; t <= 20; t++) {
    const u = t / 20;
    const x = (1 - u) * (1 - u) * 216 + 2 * (1 - u) * u * 256 + u * u * 296;
    const y = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 338 + u * u * 300;
    smilePts.push([x, y]);
  }

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const idx = (py * size + px) * 4;
      const x = (px + 0.5) / s;
      const y = (py + 0.5) / s;

      // Orange background (#f97316) with rounded corners
      const rx = 108;
      const qx = Math.max(Math.abs(x - 256) - (256 - rx), 0);
      const qy = Math.max(Math.abs(y - 256) - (256 - rx), 0);
      const bgDist = Math.hypot(qx, qy) - rx;
      const bgAlpha = 1 - smoothstep(-1.5 / s, 1.5 / s, bgDist);
      if (bgAlpha <= 0) continue;

      rgba[idx] = 249;
      rgba[idx + 1] = 115;
      rgba[idx + 2] = 22;
      rgba[idx + 3] = Math.round(bgAlpha * 255);

      // Bottom slope hill (#fffaf0)
      const tHill = x / 512;
      const hillY = 390 - 105 * Math.sin(Math.PI * tHill * 0.85) + 35 * tHill;
      if (y > hillY - 2) {
        const hAlpha = smoothstep(hillY - 1.5, hillY + 1.5, y) * 0.92;
        blendPixel(rgba, idx, 255, 250, 240, hAlpha);
      }

      // Sakamon body circle (cx=256, cy=264, r=126)
      const bodyDist = Math.hypot(x - 256, y - 264);
      if (bodyDist <= 135) {
        const fillA = 1 - smoothstep(125, 128, bodyDist);
        blendPixel(rgba, idx, 253, 224, 71, fillA);
        const strokeA =
          smoothstep(118, 121, bodyDist) * (1 - smoothstep(131, 134, bodyDist));
        blendPixel(rgba, idx, 51, 65, 85, strokeA);
      }

      // Star crest
      if (x >= 158 && x <= 354 && y >= 72 && y <= 250) {
        let minEdge = Infinity;
        for (let i = 0; i < starPts.length; i++) {
          const a = starPts[i];
          const b = starPts[(i + 1) % starPts.length];
          minEdge = Math.min(minEdge, distToSegment(x, y, a[0], a[1], b[0], b[1]));
        }
        if (pointInPoly(x, y, starPts)) {
          blendPixel(rgba, idx, 251, 146, 60, 1);
        }
        if (minEdge <= 6.5) {
          const sa = 1 - smoothstep(4.5, 6.5, minEdge);
          blendPixel(rgba, idx, 51, 65, 85, sa);
        }
      }

      // Cheeks
      for (const cx of [182, 330]) {
        const cd = Math.hypot(x - cx, y - 285);
        if (cd <= 18) {
          blendPixel(rgba, idx, 244, 114, 182, (1 - smoothstep(14, 17, cd)) * 0.55);
        }
      }

      // Eyes
      for (const ex of [212, 300]) {
        const ed = Math.hypot(x - ex, y - 260);
        if (ed <= 17) {
          blendPixel(rgba, idx, 30, 41, 59, 1 - smoothstep(14, 16.5, ed));
        }
        const hd = Math.hypot(x - (ex + 5), y - 255);
        if (hd <= 6.5) {
          blendPixel(rgba, idx, 255, 255, 255, 1 - smoothstep(4.5, 6.2, hd));
        }
      }

      // Smile
      let minSmile = Infinity;
      for (let i = 0; i < smilePts.length - 1; i++) {
        minSmile = Math.min(
          minSmile,
          distToSegment(
            x,
            y,
            smilePts[i][0],
            smilePts[i][1],
            smilePts[i + 1][0],
            smilePts[i + 1][1]
          )
        );
      }
      if (minSmile <= 7.5) {
        blendPixel(rgba, idx, 30, 41, 59, 1 - smoothstep(5.5, 7.5, minSmile));
      }
    }
  }

  return encodePng(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const targets = [
  { name: "icon-192.png", size: 192 },
  { name: "icon-512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
];

for (const t of targets) {
  const png = renderIcon(t.size);
  const outPath = path.join(OUT_DIR, t.name);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${t.name} (${t.size}x${t.size}, ${png.length} bytes)`);
}
