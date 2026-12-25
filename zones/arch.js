// 石拱湾：岩浆冷下来裂成的六角石柱。一道石拱跨在涌浪沟上，后面的崖壁里有个海蚀洞。
import { rr, rnd, noise, fbm, sm } from '../splat.js';
import { XZ, profile, height, pool, near, blend, mix, lerp, bands, SOLID, rockAt } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, lantern, screen, wrack } from '../props.js';

const C = V0 + ZW * 3.5; // 这块地正中间的 v
export const AV = C - 2.1, CV = C + 3.5; // 石拱、海蚀洞的正中
const spots = [
  { id: 'cave', name: '海蚀洞', u: -4.62, v: CV, ru: .62, rv: .95, dep: .34, rim: .86, h: 2.5, el: .78, stand: [-3.5, CV - 1.0] },
  { id: 'hex', name: '六角水洼', u: .25, v: C + .9, ru: .95, rv: 1.25, dep: 0, rim: .40, h: 2.6, el: .98, stand: [-1.05, C + 1.0] },
  { id: 'surf', name: '浪头上的石柱', u: 2.55, v: C + 2.5, ru: .7, rv: 1.15, dep: 0, rim: .34, h: 2.5, el: .72, stand: [1.45, C + 2.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));

/* ---------- 石柱：抖动过的六边格，每个点归最近的那根柱子 ---------- */
const S = .44, Q = S * .866, hash = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const prof = profile([[-7.4, -1.6], [-6.7, 1.6], [-6.1, 3.1], [-5.0, 2.75], [-4.72, 1.35], [-4.3, .92], [-3.2, .82], [-1.6, .64], [-.4, .50], [.8, .33], [1.9, .13], [2.9, -.14], [3.6, -.62], [4.6, -1.2], [6.4, -1.9]]);
const bed = profile([[-3.4, -.45], [-2.2, -.78], [0, -1.0], [3, -1.25], [6, -1.8]]);
const under = v => { const t = (v - AV) / 1.95; return Math.abs(t) >= 1 ? -9 : 2.0 * Math.sqrt(1 - t * t) + .2; }, over = v => { const t = Math.abs(v - AV); return 3.0 - .07 * t * t - 1.75 * sm(2.2, 3.7, t); };
const cells = new Map();
function cell(i, j) {
  const k = (i + 99) * 9999 + j; let c = cells.get(k); if (c) return c; c = { i, j, u: (i + (hash(i, j) - .5) * .36) * Q, v: (j + (i & 1) * .5 + (hash(i, j, 1) - .5) * .32) * S, q: hash(i, j, 2) }; cells.set(k, c); c.b = base(c); return c;
}
// 一根柱子有多高。先按坡来，再让出涌浪沟、海蚀洞，立起石拱的两条腿
function base(c) {
  const { u, v, q } = c, [x, z] = XZ(u, v), n = fbm(x * .5 + 2, 4, z * .5) - .5; let h = prof(u + n * 1.3 + .25 * Math.sin((v - C) * .8)) + (q - .5) * (u < -4.8 ? .7 : u > 2 ? .34 : .13);
  const w = Math.abs(v - AV - .22 * Math.sin(u * 1.1)) / (1.12 + .06 * Math.max(0, u + 1)); if (u > -3.25 && w < 1) h = Math.min(h, bed(u) + (q - .5) * .25); else if (u > -1 && w < 1.45) h -= .16;
  const e = Math.hypot((u + 5.0) / 1.25, (v - CV) / 1.5); if (u < -4 && e < 1) { const d = Math.hypot((u - P.cave.u) / P.cave.ru, (v - CV) / P.cave.rv); c.hang = [P.cave.rim + 1.72 * Math.sqrt(1 - ((v - CV) / 1.5) ** 2) * (1 - .22 * sm(-4.6, -5.8, u)) + (hash(c.i, c.j, 3) - .5) * .28, Math.max(h, 3.08) + (q - .5) * .4]; h = d < 1 ? P.cave.rim - P.cave.dep * (.62 + .38 * q) : P.cave.rim + .08 + .10 * q; if (u > -4.32) c.hang = null; }
  if (u > -2.45 && u < -.72 && Math.abs(v - AV) < 3.5) { const t = over(v) + (q - .5) * .42 - .25 * Math.abs(u + 1.6), b = under(v) + (hash(c.i, c.j, 3) - .5) * .3; if (b < Math.max(h, -.3) + .42) { if (t > h) h = t; } else c.hang = [b, t]; }
  // 海里零星立着的几根
  const k = Math.min(Math.hypot((u - 3.9) / .8, (v - C - 4.6) / .75), Math.hypot((u - 3.2) / .6, (v - C + 1.9 - 3.2 + 6.6) / .62)); if (k < 1) h = Math.max(h, .46 - .5 * k + (q - .5) * .34);
  return h;
}
// 六角水洼：比周围一圈都低的柱子，雨水和潮水就留在顶上
const top = c => { if (c.t !== undefined) return c.t; const d = Math.hypot((c.u - P.hex.u) / (P.hex.ru + .2), (c.v - P.hex.v) / (P.hex.rv + .3)); return c.t = d > 1.25 ? c.b : d < .84 && noise(c.u * 1.75 + 5.3, 2, c.v * 1.75) > .54 ? P.hex.rim - .15 - .09 * c.q : Math.max(c.b, P.hex.rim + .03 + .05 * c.q); };
export function cellAt(u, v) { const i0 = Math.round(u / Q), j0 = Math.floor(v / S); let b = null, bd = 1e9; for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 3; j++) { const c = cell(i, j), d = (c.u - u) ** 2 + (c.v - v) ** 2; if (d < bd) { bd = d; b = c; } } return b; }
export const topOf = c => c.hang ? c.hang[1] : top(c);
const raw = (x, z, u, v) => top(cellAt(u, v));
// 柱子的轮廓：用和邻居之间的中线一刀刀切出来。每个点记着「从它出发的那条边外面是谁」
function poly(c) {
  if (c.p) return c.p; let A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c.u + a * .6, c.v + b * .6, null]);
  for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { if (!a && !b) continue; const n = cell(c.i + a, c.j + b), nu = n.u - c.u, nv = n.v - c.v, s = p => (p[0] - (n.u + c.u) / 2) * nu + (p[1] - (n.v + c.v) / 2) * nv, B = []; for (let k = 0; k < A.length; k++) { const p = A[k], q = A[(k + 1) % A.length], sp = s(p), sq = s(q); if (sp <= 0) B.push(p); if (sp * sq < 0) { const t = sp / (sp - sq); B.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, sp < 0 ? n : p[2]]); } } A = B; }
  const [x, z] = XZ(c.u, c.v), whole = (u, v) => { const [X, Z] = XZ(u, v), [k, t] = blend(X, Z, v); return k === 3 && !t; }; c.own = whole(c.u, c.v) && A.every(p => whole(p[0], p[1])); c.x = x; c.z = z; return c.p = A;
}
const own = (x, z, u, v) => { const c = cellAt(u, v); poly(c); return c.own; };

/* ---------- 颜色 ---------- */
const basalt = (x, y, z) => { const a = fbm(x * 1.1, y * 1.1, z * 1.1), b = fbm(x * 2.6 + 9, y * 4, z * 2.6); let c = mix([76, 78, 86], [112, 104, 98], sm(.35, .68, a)); return [mix(c, [54, 56, 66], sm(.5, .7, b) * .6), b]; };
const tint = (x, y, z, ny, lv) => { const [c, b] = basalt(x, y, z), k = bands(c, x, y, z, ny, lv, b); return y > .95 ? mix(k, c, ny > .8 ? .30 : .62) : k; }; // 高处的地衣淡一点，侧面更淡

/* ---------- 画石柱：顶面、底面、露在外面的侧面 ---------- */
function face(g, c, y, up) {
  const A = poly(c), sp = near(c.x, c.z, 1.35) || Math.hypot(c.u - P.hex.u, c.v - P.hex.v) < 1.3 || Math.hypot(c.u - P.surf.u, c.v - P.surf.v) < 1.3 ? .0215 : y < -.85 ? .052 : .033, L = A.map((p, k) => { const q = A[(k + 1) % A.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let nu = (q[1] - p[1]) / l, nv = -(q[0] - p[0]) / l; if ((c.u - p[0]) * nu + (c.v - p[1]) * nv > 0) { nu = -nu; nv = -nv; } return [p[0], p[1], nu, nv]; }), us = A.map(p => p[0]), vs = A.map(p => p[1]), kc = .90 + .2 * c.q, tu = (hash(c.i, c.j, 7) - .5) * .10, tv = (hash(c.i, c.j, 8) - .5) * .10;
  for (let u = Math.min(...us); u < Math.max(...us) + sp; u += sp) for (let v = Math.min(...vs); v < Math.max(...vs) + sp; v += sp) {
    const a = u + rr(-.3, .3) * sp, b = v + rr(-.3, .3) * sp; let d = 9, nu = 0, nv = 0; for (const l of L) { const q = (l[0] - a) * l[2] + (l[1] - b) * l[3]; if (q < d) { d = q; nu = l[2]; nv = l[3]; } } if (d < 0) continue;
    const [x, z] = XZ(a, b), e = d < .030 ? .55 : 0, bx = (noise(x * 13, 3, z * 13) - .5) * .34 + tu, bz = (noise(x * 13 + 40, 3, z * 13) - .5) * .34 + tv, fu = nu * e, fv = nv * e, yy = y - (d < .022 ? .012 * up : 0) + (up > 0 ? (c.u - a) * -tu * .5 + (c.v - b) * -tv * .5 : 0); let nx = (fu + fv) * .707 + bx, ny = up, nz = (fu - fv) * .707 + bz; const l = Math.hypot(nx, ny, nz), k = kc * (d < .011 ? .5 : d < .042 ? 1.13 : 1) * (.95 + rnd() * .1), t = tint(x, yy, z, up > 0 ? 1 : .3, up > 0 ? pool(x, z) : -9); nx /= l; ny /= l; nz /= l; const m = Math.hypot(1 - nx * nx, nx * ny, nx * nz);
    g.push(x, yy, z, nx, ny, nz, (1 - nx * nx) / m, -nx * ny / m, -nx * nz / m, sp * 1.08, sp * 1.08, t[0] * k, t[1] * k, t[2] * k, 0, 0, 0);
  }
}
function sides(g, c, y0, y1) {
  const A = poly(c), kc = .84 + .26 * c.q, J = .30 + .16 * hash(c.i, c.j, 9);
  A.forEach((p, k) => {
    const n = p[2], q = A[(k + 1) % A.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .012 || !n) return; const sp = near(c.x, c.z, 1.35) ? .023 : .034, nl = Math.hypot(n.u - c.u, n.v - c.v), nu = (n.u - c.u) / nl, nv = (n.v - c.v) / nl, [ox, oz] = XZ((p[0] + q[0]) / 2 + nu * .07, (p[1] + q[1]) / 2 + nv * .07); poly(n); const g0 = n.own ? top(n) : height(ox, oz), lo = Math.max(y0, g0 - .02), N = Math.max(1, Math.round(l / sp)), M = Math.round((y1 - lo) / sp); if (y1 - lo < .012) return;
    const nx = (nu + nv) * .707, nz = (nu - nv) * .707, lv = pool(ox, oz);
    for (let j = 0; j < Math.max(1, M); j++) for (let i = 0; i < N; i++) {
      const y = lo + (j + .5 + rr(-.25, .25)) / Math.max(1, M) * (y1 - lo); if (n.hang && y > n.hang[0] + .01 && y < n.hang[1] - .01) continue; const s = (i + .5 + rr(-.25, .25)) / N, f = Math.floor(y / J + c.q * 3), jt = (y / J + c.q * 3) % 1, off = (hash(f, c.i, c.j) - .5) * .020, u = p[0] + (q[0] - p[0]) * s + nu * off, v = p[1] + (q[1] - p[1]) * s + nv * off, [x, z] = XZ(u, v), ed = Math.min(s, 1 - s) * l, bu = (noise(x * 9, y * 9, z * 9) - .5) * .4, by = (noise(x * 9 + 30, y * 9, z * 9) - .5) * .4, t = tint(x, y, z, .35, lv), w = kc * (jt < .07 && jt > 0 ? .52 : ed < .010 ? .62 : ed < .032 ? 1.16 : 1) * (.94 + rnd() * .12), m = Math.hypot(nx + bu * nz, by, nz - bu * nx);
      g.push(x, y, z, (nx + bu * nz) / m, by / m, (nz - bu * nx) / m, 0, 1, 0, (y1 - lo) / Math.max(1, M) * 1.12, l / N * 1.05, t[0] * w, t[1] * w, t[2] * w, 0, 0, 0);
    }
  });
}
function* columns(g, h) {
  for (let i = Math.floor(-6.9 / Q); i < 6.9 / Q; i++) { yield; for (let j = Math.floor((C - 9) / S); j < (C + 9) / S; j++) { const c = cell(i, j); poly(c); if (!c.own) continue; const t = top(c); if (t > -1.42) { face(g, c, t, 1); sides(g, c, -9, t); } if (c.hang) { const [a, b] = c.hang; face(h, c, b, 1); face(h, c, a, -1); sides(h, c, a, b); } } }
}

const lights = [{ p: [0, 0, 0], c: [6.2, 3.1, 1.1], r: 5.2, on: n => .5 + .55 * n }, { p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 5.0, lamp: 1 }];
function* build(g, h, w) {
  yield* columns(g, h);
  for (const a of [[-3.6, C + 6.1, .42, .30, .36, .05, 301], [3.5, C - 4.7, .46, .30, .4, .02, 307], [1.9, C + 5.9, .34, .22, .3, .03, 313]]) { rockAt(g, ...a); yield; }
  /* ---------- 海蚀洞里有人住过：吊灯、木箱、旧屏幕，一根线一直接到涌浪沟里听浪 ---------- */
  const wood = { c: [134, 108, 78], d: [98, 80, 60], grain: .16, f: 4 }, dark = { c: [32, 36, 36], d: [42, 46, 44] }, cas = { c: [170, 160, 134], d: [140, 132, 114], rust: .14, edge: .2, grain: .08 }, red = { c: [170, 74, 52], d: [140, 60, 46], rust: .2, edge: .2 }, cloth = { c: [92, 104, 84], d: [74, 84, 70], grain: .1 };
  { const c = cellAt(-4.75, CV + .15), y = c.hang ? c.hang[0] : 2.4, [x, z] = XZ(c.u, c.v); h.cable([x, y + .02, z], [x, y - .52, z], 0, .006, dark); lights[0].p = lantern(h, x, y - .58, z, 1.7, 2); }
  at(h, -3.95, CV + 1.42, .0, -.42).box(.52, .34, .40, wood, .024).in(-.02, .34, 0, .12).box(.40, .34, .34, cas, .020).in(0, .06, .173).box(.32, .23, .010, dark, .016).in(0, .015, .008); screen(h, .28, .195); h.out().out().out(); const s = h.world(-.2, .36, -.1); h.out();
  { const p = [[s.x, s.y, s.z]]; for (let i = 1; i <= 14; i++) { const t = i / 14, [x, z] = XZ(lerp(-4.0, -2.75, t), lerp(CV + 1.2, AV + .35, t) + .25 * Math.sin(t * 7)); p.push([x, height(x, z) + .015, z]); } const [x, z] = XZ(-2.5, AV + .1); p.push([x, -.7, z]); h.tube(p, .009, dark, .022); }
  at(h, -3.85, CV - 1.75, 0, .5).box(.44, .30, .34, red, .022).in(0, .30, 0).box(.47, .03, .37, dark, .024).out().out(); at(h, -3.35, CV + 1.75, .02, .3); for (const q of [-1, 1]) { h.seg([q * .19, 0, .16], [q * .19, .46, -.17], .012, .012, dark, .018, true); h.seg([q * .19, 0, -.16], [q * .19, .30, .17], .012, .012, dark, .018, true); } h.in(0, .27, 0).box(.38, .012, .30, cloth, .022).out().in(0, .33, -.15, 0, -.25).box(.38, .24, .012, cloth, .022).out().out(); yield;
  // 拱顶底下吊着一盏灯，照着涌浪
  { const c = cellAt(-1.25, AV + .1), y = c.hang ? c.hang[0] : 2.2, [x, z] = XZ(c.u, c.v); h.cable([x, y + .02, z], [x, y - .55, z], 0, .006, dark); lights[1].p = lantern(h, x, y - .61, z, 1.8, 1); }
  // 石拱顶上插着的一根测风杆
  { const c = cellAt(-1.65, AV - 1.0), [x, z] = XZ(c.u, c.v), y = topOf(c); h.in(x, y - .05, z).cyl(.014, .010, 1.15, cas, .022, 0).in(0, 1.13, 0).ball(.018, .018, .018, { c: [255, 70, 44], k: 4, a: 0 }, .013).out().in(0, .98, 0, .6).box(.34, .012, .012, dark, .018).out(); for (const q of [0, 2.1, 4.2]) h.in(.17 * Math.cos(.6) + .035 * Math.cos(q), .985, -.17 * Math.sin(.6) + .035 * Math.sin(q)).ball(.016, .016, .016, dark, .012).out(); h.out(); }
  for (const [u, v, r, k, n] of [[-3.3, C + 5.6, .24, .04, 60], [-2.9, C - 5.6, .22, .04, 50]]) { wrack(h, u, v, r, k, n); yield; }
  /* ---------- 长在石柱上的 ---------- */
  const R = [-4.4, 4.2, C - 6.4, C + 6.4], bare = (u, v) => Math.hypot((u - P.hex.u) / 1.1, (v - P.hex.v) / 1.3) < 1; yield* G.barnacles(h, R, 60000, 5200);
  yield* G.mussels(h, [1.0, 3.6, C - 6, C + 6.4], 50000, 900, (x, y, z) => pool(x, z) > -8 ? 0 : sm(-.12, -.04, y) * sm(.30, .22, y) * sm(.50, .56, fbm(x * 1.3 + 70, 2, z * 1.3)));
  yield* G.fucus(w, R, 16000, 260, bare, [88, 80, 42]); yield* G.ulva(w, R, 16000, 240, bare); yield* G.kelp(w, [1.5, 6, C - 6.4, C + 6.4], 9000, 90); yield* G.thrift(w, [[-4.2, C - .9, 1], [-4.1, C - 4.1, 1.1], [-4.15, C + .5, .8]]);
  yield* G.pebbles(h, [-5.4, -4, CV - 1, CV + 1], 3000, 70, G.inPool);
}
export default { id: 'arch', name: '石拱湾', rock: 1, start: [-.45, 2.6], raw, tint, own, spots, lights, build };
