// 能站在哪、怎么走过去。不碰画面，所以测试也能直接用。
import { UV, XZ, ZONES, SOLID, DECKS, Heap, height, pool, zoneAt, clamp, HIGH } from './coast.js';
import { V0, V1 } from './grid.js';

// 板子的高度；不在板子上是 -9
export function deckAt(x, z, m = 0) { const [u, v] = UV(x, z); let y = -9; for (const d of DECKS) { const du = (d.b[0] - d.a[0]) / d.l, dv = (d.b[1] - d.a[1]) / d.l, a = (u - d.a[0]) * du + (v - d.a[1]) * dv, b = (v - d.a[1]) * du - (u - d.a[0]) * dv; if (a > -m && a < d.l + m && Math.abs(b) < d.w + m) y = Math.max(y, d.y0 + (d.y1 - d.y0) * clamp(a / d.l)); } return y; }
export const foot = (x, z) => Math.max(height(x, z), deckAt(x, z));
// deep：能蹚多深
export function blocked(x, z, sea, deep = .42) {
  const [u, v] = UV(x, z); if (u < -5.5 || u > 5.9 || v < V0 + 1.6 || v > V1 - 1.6) return true; const zn = zoneAt(v); if (!zn.ready) return true;
  for (const s of SOLID) if (Math.abs(x - s.x) < 2 && Math.hypot(x - s.x, z - s.z) < s.r + .17) return true;
  const d = deckAt(x, z), h = height(x, z); if (d > h) return sea - d > deep; return h < -.95 || pool(x, z) - h > (zn.wade || .07) || sea - h > deep;
}
const LEDGE = .34; // 一步跨不上去的坎
export function clear(a, b, sea, deep) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .06); let y = foot(...a); for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, q = foot(x, z); if (Math.abs(q - y) > LEDGE || blocked(x, z, sea, deep)) return false; y = q; } return true; }

/* 找路：以人为中心开一个窗口，在 (u,v) 上划 0.2 米的格子 */
const S = .2, NU = 58, NV = 130, at = (i, v0) => XZ(-5.7 + (i % NU + .5) * S, v0 + ((i / NU | 0) + .5) * S);
export function route(px, pz, x, z, sea, deep) {
  const pv = UV(px, pz)[1], v0 = pv - NV * S / 2, M = NU * NV, Y = new Float32Array(M).fill(-99), G = new Float32Array(M).fill(1e9), from = new Int32Array(M).fill(-1), done = new Uint8Array(M);
  let s = -1, sd = 1e9; const y0 = foot(px, pz); for (let i = 0; i < M; i++) { const [a, b] = at(i, v0); if (blocked(a, b, sea, deep)) continue; Y[i] = foot(a, b); const d = (a - px) ** 2 + (b - pz) ** 2 + (Math.abs(Y[i] - y0) > .4 ? 9 : 0); if (d < sd) { sd = d; s = i; } } if (s < 0) return [];
  const [eu, ev] = UV(x, z), ex = clamp(Math.floor((eu + 5.7) / S), 0, NU - 1), ey = clamp(Math.floor((ev - v0) / S), 0, NV - 1), hs = i => Math.hypot(i % NU - ex, (i / NU | 0) - ey), open = new Heap(2048); G[s] = 0; open.push(hs(s), s); let best = s, bh = 1e9;
  while (open.n) {
    const c = open.pop(); if (done[c]) continue; done[c] = 1; const h = hs(c); if (h < bh) { bh = h; best = c; } if (bh < .5) break; const X = c % NU, Z = c / NU | 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X2 = X + a, Z2 = Z + b, n = Z2 * NU + X2; if ((!a && !b) || X2 < 0 || Z2 < 0 || X2 >= NU || Z2 >= NV || Y[n] < -90 || done[n] || Math.abs(Y[n] - Y[c]) > .5 || (Math.abs(Y[n] - Y[c]) > .28 && !clear(at(c, v0), at(n, v0), sea, deep)) || (a && b && (Y[Z * NU + X2] < -90 || Y[Z2 * NU + X] < -90))) continue; const g = G[c] + Math.hypot(a, b); if (g < G[n]) { G[n] = g; from[n] = c; open.push(g + hs(n), n); } }
  }
  const pts = []; for (let c = best; c >= 0; c = from[c]) pts.unshift(at(c, v0)); if (bh < .8 && !blocked(x, z, sea, deep)) pts.push([x, z]);
  const out = []; let a = [px, pz], i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !clear(a, pts[j], sea, deep)) j--; out.push(a = pts[j]); i = j + 1; } return out;
}
// 离得最近、涨到最高也淹不着的地方
export function refuge(x, z) { const [u, v] = UV(x, z); let best = null, bd = 1e9; for (let b = -8; b <= 8; b += .4) for (let a = -5.4; a < 5; a += .4) { const [X, Z] = XZ(a, v + b), d = Math.hypot(a - u, b); if (d < bd && foot(X, Z) > HIGH + .16 && !blocked(X, Z, HIGH)) { bd = d; best = [X, Z]; } } return best; }
