import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

/**
 * 生成 PWA 图标（无第三方依赖）：蓝色渐变圆角方块 + 白色对勾，与站内 favicon 一致。
 * 用法：node scripts/generate-pwa-icons.mjs
 */

const outDir = fileURLToPath(new URL("../frontend/public/icons/", import.meta.url));
mkdirSync(outDir, { recursive: true });

const COLOR_FROM = [37, 70, 230]; // #2546e6
const COLOR_TO = [79, 70, 229]; // #4f46e5

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

/** 圆角矩形有符号距离（像素坐标，中心原点） */
function roundedRectSdf(px, py, half, radius) {
  const qx = Math.abs(px) - (half - radius);
  const qy = Math.abs(py) - (half - radius);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - radius;
}

/** 点到线段的距离 */
function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** 画一个 size x size 的图标：fullBleed 为 true 时填满正方形（maskable / iOS），contentScale 控制对勾大小 */
function renderIcon(size, { fullBleed, contentScale }) {
  const rgba = Buffer.alloc(size * size * 4);
  const radius = fullBleed ? 0 : size * 0.22;
  const half = size / 2;
  const s = (contentScale * size) / 32;
  const cx = size / 2;
  const cy = size / 2;
  const [ax, ay] = [8, 16.5];
  const [bx, by] = [13, 21.5];
  const [cx2, cy2] = [24, 10.5];
  const toPx = (v) => (v - 16) * s;
  const strokeHalf = 1.5 * s;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const offset = (y * size + x) * 4;

      const bgAlpha = fullBleed
        ? 1
        : clamp01(0.5 - roundedRectSdf(px - half, py - half, half, radius));

      const t = clamp01((px + py) / (2 * size));
      const r = Math.round(COLOR_FROM[0] + (COLOR_TO[0] - COLOR_FROM[0]) * t);
      const g = Math.round(COLOR_FROM[1] + (COLOR_TO[1] - COLOR_FROM[1]) * t);
      const b = Math.round(COLOR_FROM[2] + (COLOR_TO[2] - COLOR_FROM[2]) * t);

      // 对勾（两段圆头折线）
      const checkPx = px - cx;
      const checkPy = py - cy;
      const d1 = segmentDistance(checkPx, checkPy, toPx(ax), toPx(ay), toPx(bx), toPx(by));
      const d2 = segmentDistance(checkPx, checkPy, toPx(bx), toPx(by), toPx(cx2), toPx(cy2));
      const d = Math.min(d1, d2);
      const checkAlpha = clamp01(0.5 + strokeHalf - d);

      rgba[offset] = Math.round(r + (255 - r) * checkAlpha);
      rgba[offset + 1] = Math.round(g + (255 - g) * checkAlpha);
      rgba[offset + 2] = Math.round(b + (255 - b) * checkAlpha);
      rgba[offset + 3] = Math.round(255 * bgAlpha);
    }
  }
  return encodePng(size, size, rgba);
}

const targets = [
  { file: "icon-192.png", size: 192, fullBleed: false, contentScale: 1 },
  { file: "icon-512.png", size: 512, fullBleed: false, contentScale: 1 },
  { file: "icon-maskable-512.png", size: 512, fullBleed: true, contentScale: 0.72 },
  { file: "apple-touch-icon.png", size: 180, fullBleed: true, contentScale: 0.9 },
];

for (const target of targets) {
  writeFileSync(outDir + target.file, renderIcon(target.size, target));
  console.log("生成图标：", target.file, `${target.size}x${target.size}`);
}
