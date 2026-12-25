// 画 exe/icon.ico：从上往下看一只坐在潮池里的巨绿海葵。改图案后跑一次 node scripts/make-icon.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t))), hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
// (x,y) 从 0 到 1；rays 是触手的根数，g 是格子数，小图标要画得更简单
const at = (x, y, rays, g) => {
  const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), R = .485 - .014 * (1 + Math.sin(3 * a + 1)) - .008 * (1 + Math.sin(5 * a)), light = -(dx + dy) / (r + .001) * .7; if (r > R) return null;
  const q = rays / 6.2832, k = Math.round((a + .2) * q), off = Math.abs(a + .2 - k / q) * r, L = k % 2 ? .325 : .285, w = (.034 - .045 * r) * (rays < 12 ? 1.5 : 1);
  if (r < .052) return [70, 120, 66]; if (r < .115) return mix([150, 214, 96], [92, 184, 92], (r - .05) / .06);
  if (r < L && off < w) return r > L - .055 ? [246, 206, 226] : mix([44, 150, 84], [104, 236, 138], (r - .1) / .16);
  if (r > R - .085) return mix([64, 54, 48], [178, 162, 134], .45 + light * .55 + (hash(Math.floor(x * g), Math.floor(y * g)) - .5) * .35);
  if (r > R - .115) return [196, 212, 206];
  return mix(dx * .8 - dy > .12 ? [150, 78, 104] : [34, 92, 96], [18, 52, 62], (r - .2) * 1.6 - light * .25);
};
const px = n => { const g = n > 48 ? 32 : n, s = n / g, rays = n < 32 ? 9 : 14, Q = 5, b = Buffer.alloc(n * n * 4); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const c = [0, 0, 0]; let k = 0; for (let i = 0; i < Q; i++) for (let j = 0; j < Q; j++) { const p = at((x + (i + .5) / Q) / g, (y + (j + .5) / Q) / g, rays, g); if (p) { k++; for (let t = 0; t < 3; t++) c[t] += p[t]; } } if (k) for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) b.set([...c.map(t => Math.round(t / k)), k > Q * Q * .5 ? 255 : 0], ((y * s + j) * n + x * s + i) * 4); } return b; };
const png = n => {
  const p = px(n), raw = Buffer.alloc(n * (n * 4 + 1));
  for (let y = 0; y < n; y++) p.copy(raw, y * (n * 4 + 1) + 1, y * n * 4, (y + 1) * n * 4);
  const ch = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const h = Buffer.alloc(13); h.writeUInt32BE(n, 0); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', h), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
};
const dib = n => {
  const p = px(n), row = Math.ceil(n / 32) * 4, b = Buffer.alloc(40 + n * n * 4 + row * n);
  b.writeUInt32LE(40, 0); b.writeInt32LE(n, 4); b.writeInt32LE(n * 2, 8); b.writeUInt16LE(1, 12); b.writeUInt16LE(32, 14); b.writeUInt32LE(n * n * 4 + row * n, 20);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const s = ((n - 1 - y) * n + x) * 4, d = 40 + (y * n + x) * 4;
    b[d] = p[s + 2]; b[d + 1] = p[s + 1]; b[d + 2] = p[s]; b[d + 3] = p[s + 3];
    if (p[s + 3] < 128) b[40 + n * n * 4 + y * row + (x >> 3)] |= 0x80 >> (x & 7);
  }
  return b;
};
const sizes = [16, 32, 48, 64, 128, 256], im = sizes.map(n => n === 256 ? png(n) : dib(n)), head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((n, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = n % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(im[i].length, o + 8); head.writeUInt32LE(off, o + 12); off += im[i].length; });
writeFileSync(new URL('../exe/icon.ico', import.meta.url), Buffer.concat([head, ...im]));
