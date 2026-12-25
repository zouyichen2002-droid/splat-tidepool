// 六角石柱：抖动过的六边格，每个点归最近的那根柱子。石拱湾和暗礁共用。
import { rr, rnd, noise } from '../splat.js';
import { XZ, height, pool } from '../coast.js';

export const S = .44, Q = S * .866, hash = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const cells = new Map();
export function cell(i, j) { const k = (i + 99) * 9999 + j; let c = cells.get(k); if (!c) { c = { i, j, u: (i + (hash(i, j) - .5) * .36) * Q, v: (j + (i & 1) * .5 + (hash(i, j, 1) - .5) * .32) * S, q: hash(i, j, 2) }; [c.x, c.z] = XZ(c.u, c.v); cells.set(k, c); } return c; }
export function cellAt(u, v) { const i0 = Math.round(u / Q), j0 = Math.floor(v / S); let b = null, bd = 1e9; for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 3; j++) { const c = cell(i, j), d = (c.u - u) ** 2 + (c.v - v) ** 2; if (d < bd) { bd = d; b = c; } } return b; }
// 柱子的轮廓：用和邻居之间的中线一刀刀切出来。每个点记着「从它出发的那条边外面是谁」
export function poly(c) {
  if (c.p) return c.p; let A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c.u + a * .6, c.v + b * .6, null]);
  for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { if (!a && !b) continue; const n = cell(c.i + a, c.j + b), nu = n.u - c.u, nv = n.v - c.v, s = p => (p[0] - (n.u + c.u) / 2) * nu + (p[1] - (n.v + c.v) / 2) * nv, B = []; for (let k = 0; k < A.length; k++) { const p = A[k], q = A[(k + 1) % A.length], sp = s(p), sq = s(q); if (sp <= 0) B.push(p); if (sp * sq < 0) { const t = sp / (sp - sq); B.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, sp < 0 ? n : p[2]]); } } A = B; }
  return c.p = A;
}
/* 一块地的石柱，顶面、底面、露在外面的侧面都画出来。
   top(c) 顶有多高；hang(c) 悬在半空的那一截 [底, 顶]，没有就是空；mine(c) 归不归这块地画；tint(x,y,z,朝上几分,水位) 颜色；
   step(c, 高度) 顶面的片隔多远；wall(c) 侧面的片隔多远；fat 片比间隔大多少，漏缝就调大；low 顶比这还低就不画 */
export function pillars({ top, hang, mine, tint, step, wall, low, fat = 1.08 }) {
  const O = new Map(), own = c => { let o = O.get(c); if (o === undefined) O.set(c, o = !!mine(c)); return o; };
  function face(g, c, y, up) {
    const A = poly(c), sp = step(c, y), L = A.map((p, k) => { const q = A[(k + 1) % A.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let nu = (q[1] - p[1]) / l, nv = -(q[0] - p[0]) / l; if ((c.u - p[0]) * nu + (c.v - p[1]) * nv > 0) { nu = -nu; nv = -nv; } return [p[0], p[1], nu, nv]; }), us = A.map(p => p[0]), vs = A.map(p => p[1]), kc = .90 + .2 * c.q, tu = (hash(c.i, c.j, 7) - .5) * .10, tv = (hash(c.i, c.j, 8) - .5) * .10;
    for (let u = Math.min(...us); u < Math.max(...us) + sp; u += sp) for (let v = Math.min(...vs); v < Math.max(...vs) + sp; v += sp) {
      const a = u + rr(-.3, .3) * sp, b = v + rr(-.3, .3) * sp; let d = 9, nu = 0, nv = 0; for (const l of L) { const q = (l[0] - a) * l[2] + (l[1] - b) * l[3]; if (q < d) { d = q; nu = l[2]; nv = l[3]; } } if (d < 0) continue;
      const [x, z] = XZ(a, b), e = d < .030 ? .55 : 0, bx = (noise(x * 13, 3, z * 13) - .5) * .34 + tu, bz = (noise(x * 13 + 40, 3, z * 13) - .5) * .34 + tv, fu = nu * e, fv = nv * e, yy = y - (d < .022 ? .012 * up : 0) + (up > 0 ? (c.u - a) * -tu * .5 + (c.v - b) * -tv * .5 : 0); let nx = (fu + fv) * .707 + bx, ny = up, nz = (fu - fv) * .707 + bz; const l = Math.hypot(nx, ny, nz), k = kc * (d < .011 ? .5 : d < .042 ? 1.13 : 1) * (.95 + rnd() * .1), t = tint(x, yy, z, up > 0 ? 1 : .3, up > 0 ? pool(x, z) : -9); nx /= l; ny /= l; nz /= l; const m = Math.hypot(1 - nx * nx, nx * ny, nx * nz);
      g.push(x, yy, z, nx, ny, nz, (1 - nx * nx) / m, -nx * ny / m, -nx * nz / m, sp * fat, sp * fat, t[0] * k, t[1] * k, t[2] * k, up > 0 ? 8 : 0, 0, 0);
    }
  }
  function sides(g, c, y0, y1) {
    const A = poly(c), kc = .84 + .26 * c.q, J = .30 + .16 * hash(c.i, c.j, 9);
    A.forEach((p, k) => {
      const n = p[2], q = A[(k + 1) % A.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .012 || !n) return; const sp = wall(c), nl = Math.hypot(n.u - c.u, n.v - c.v), nu = (n.u - c.u) / nl, nv = (n.v - c.v) / nl, [ox, oz] = XZ((p[0] + q[0]) / 2 + nu * .07, (p[1] + q[1]) / 2 + nv * .07), nh = hang(n), g0 = own(n) ? top(n) : height(ox, oz), lo = Math.max(y0, g0 - .02), N = Math.max(1, Math.round(l / sp)), M = Math.round((y1 - lo) / sp); if (y1 - lo < .012) return;
      const nx = (nu + nv) * .707, nz = (nu - nv) * .707, lv = pool(ox, oz);
      for (let j = 0; j < Math.max(1, M); j++) for (let i = 0; i < N; i++) {
        const y = lo + (j + .5 + rr(-.25, .25)) / Math.max(1, M) * (y1 - lo); if (nh && y > nh[0] + .01 && y < nh[1] - .01) continue; const s = (i + .5 + rr(-.25, .25)) / N, f = Math.floor(y / J + c.q * 3), jt = (y / J + c.q * 3) % 1, off = (hash(f, c.i, c.j) - .5) * .020, u = p[0] + (q[0] - p[0]) * s + nu * off, v = p[1] + (q[1] - p[1]) * s + nv * off, [x, z] = XZ(u, v), ed = Math.min(s, 1 - s) * l, bu = (noise(x * 9, y * 9, z * 9) - .5) * .4, by = (noise(x * 9 + 30, y * 9, z * 9) - .5) * .4, t = tint(x, y, z, .35, lv), w = kc * (jt < .07 && jt > 0 ? .52 : ed < .010 ? .62 : ed < .032 ? 1.16 : 1) * (.94 + rnd() * .12), m = Math.hypot(nx + bu * nz, by, nz - bu * nx);
        g.push(x, y, z, (nx + bu * nz) / m, by / m, (nz - bu * nx) / m, 0, 1, 0, (y1 - lo) / Math.max(1, M) * (fat + .04), l / N * (fat - .03), t[0] * w, t[1] * w, t[2] * w, 0, 0, 0);
      }
    });
  }
  return {
    own: (x, z, u, v) => own(cellAt(u, v)),
    // 画 u 从 u0 到 u1、v 从 v0 到 v1 的所有柱子
    *draw(g, h, u0, u1, v0, v1) { for (let i = Math.floor(u0 / Q); i < u1 / Q; i++) { yield; for (let j = Math.floor(v0 / S); j < v1 / S; j++) { const c = cell(i, j); if (!own(c)) continue; const t = top(c), H = hang(c); if (t > low) { face(g, c, t, 1); sides(g, c, -9, t); } if (H) { face(g, c, t, 1); face(h, c, H[1], 1); face(h, c, H[0], -1); sides(h, c, H[0], H[1]); } } } }
  };
}
