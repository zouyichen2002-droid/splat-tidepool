// 石拱湾：岩浆冷下来裂成的六角石柱。一道石拱跨在涌浪沟上，后面的崖壁里有个海蚀洞。
import { noise, fbm, sm } from '../splat.js';
import { XZ, profile, height, pool, near, blend, mix, lerp, bands, rockAt } from '../coast.js';
import { hash, cellAt, poly, pillars } from './columns.js';
import * as G from '../growth.js';
import { at, lantern, screen, wrack } from '../props.js';
import { V0, ZW } from '../grid.js';

const C = 14; // 这块地正中间的 v
export const AV = C - 2.1, CV = C + 3.5; // 石拱、海蚀洞的正中
const spots = [
  { id: 'cave', name: '海蚀洞', u: -4.62, v: CV, ru: .62, rv: .95, dep: .34, rim: .86, h: 2.5, el: .78, stand: [-3.5, CV - 1.0] },
  { id: 'hex', name: '六角水洼', u: .25, v: C + .9, ru: .95, rv: 1.25, dep: 0, rim: .40, h: 2.6, el: .98, stand: [-1.05, C + 1.0] },
  { id: 'surf', name: '浪头上的石柱', u: 2.55, v: C + 2.5, ru: .7, rv: 1.15, dep: 0, rim: .34, h: 2.5, el: .72, stand: [1.45, C + 2.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));

/* ---------- 石柱 ---------- */
const prof = profile([[-8.4, 3.2], [-6.1, 3.1], [-5.0, 2.75], [-4.72, 1.35], [-4.3, .92], [-3.2, .82], [-1.6, .64], [-.4, .50], [.8, .33], [1.9, .13], [2.9, -.14], [3.6, -.62], [4.6, -1.2], [6.4, -1.9]]);
const bed = profile([[-3.4, -.45], [-2.2, -.78], [0, -1.0], [3, -1.25], [6, -1.8]]);
const under = v => { const t = (v - AV) / 1.95; return Math.abs(t) >= 1 ? -9 : 2.0 * Math.sqrt(1 - t * t) + .2; }, over = v => { const t = Math.abs(v - AV); return 3.0 - .07 * t * t - 1.75 * sm(2.2, 3.7, t); };
// 一根柱子有多高。先按坡来，再让出涌浪沟、海蚀洞，立起石拱的两条腿。悬着的那一截记在 c.hang 里
function base(c) {
  if (c.b !== undefined) return c.b; const { u, v, q } = c, [x, z] = XZ(u, v), n = fbm(x * .5 + 2, 4, z * .5) - .5; let h = prof(u + n * 1.3 + .25 * Math.sin((v - C) * .8)) + (q - .5) * (u < -4.8 ? .7 : u > 2 ? .34 : .13);
  const w = Math.abs(v - AV - .22 * Math.sin(u * 1.1)) / (1.12 + .06 * Math.max(0, u + 1)); if (u > -3.25 && w < 1) h = Math.min(h, bed(u) + (q - .5) * .25); else if (u > -1 && w < 1.45) h -= .16;
  const e = Math.hypot((u + 5.0) / 1.25, (v - CV) / 1.5); if (u < -4 && e < 1) { const d = Math.hypot((u - P.cave.u) / P.cave.ru, (v - CV) / P.cave.rv); c.hang = [P.cave.rim + 1.72 * Math.sqrt(1 - ((v - CV) / 1.5) ** 2) * (1 - .22 * sm(-4.6, -5.8, u)) + (hash(c.i, c.j, 3) - .5) * .28, Math.max(h, 3.08) + (q - .5) * .4]; h = d < 1 ? P.cave.rim - P.cave.dep * (.62 + .38 * q) : P.cave.rim + .08 + .10 * q; if (u > -4.32) c.hang = null; }
  if (u > -2.45 && u < -.72 && Math.abs(v - AV) < 3.5) { const t = over(v) + (q - .5) * .42 - .25 * Math.abs(u + 1.6), b = under(v) + (hash(c.i, c.j, 3) - .5) * .3; if (b < Math.max(h, -.3) + .42) { if (t > h) h = t; } else c.hang = [b, t]; }
  // 海里零星立着的几根
  const k = Math.min(Math.hypot((u - 3.9) / .8, (v - C - 4.6) / .75), Math.hypot((u - 3.2) / .6, (v - C + 1.9 - 3.2 + 6.6) / .62)); if (k < 1) h = Math.max(h, .46 - .5 * k + (q - .5) * .34);
  return c.b = h;
}
// 六角水洼：比周围一圈都低的柱子，雨水和潮水就留在顶上
const top = c => { if (c.t !== undefined) return c.t; const b = base(c), d = Math.hypot((c.u - P.hex.u) / (P.hex.ru + .2), (c.v - P.hex.v) / (P.hex.rv + .3)); return c.t = d > 1.25 ? b : d < .84 && noise(c.u * 1.75 + 5.3, 2, c.v * 1.75) > .54 ? P.hex.rim - .15 - .09 * c.q : Math.max(b, P.hex.rim + .03 + .05 * c.q); };
const hang = c => (base(c), c.hang);
export { cellAt }; export const topOf = c => hang(c) ? c.hang[1] : top(c);
const raw = (x, z, u, v) => top(cellAt(u, v));

/* ---------- 颜色 ---------- */
const basalt = (x, y, z) => { const a = fbm(x * 1.1, y * 1.1, z * 1.1), b = fbm(x * 2.6 + 9, y * 4, z * 2.6); let c = mix([76, 78, 86], [112, 104, 98], sm(.35, .68, a)); return [mix(c, [54, 56, 66], sm(.5, .7, b) * .6), b]; };
const tint = (x, y, z, ny, lv) => { const [c, b] = basalt(x, y, z), k = bands(c, x, y, z, ny, lv, b); return y > .95 ? mix(k, c, ny > .8 ? .30 : .62) : k; }; // 高处的地衣淡一点，侧面更淡

// 整根都在这块地里的才归这里画。u 过了 4.7 就是海底，归浅海那块地铺
const whole = (u, v) => { const [X, Z] = XZ(u, v), [k, t] = blend(X, Z, v); return !t && V0 + ZW * (k + .5) === C; }, close = (c, p) => Math.hypot(c.u - p.u, c.v - p.v) < 1.3;
const { own, draw } = pillars({ top, hang, tint, low: -1.42, mine: c => c.u > -7 && c.u < 4.7 && whole(c.u, c.v) && poly(c).every(p => whole(p[0], p[1])), step: (c, y) => near(c.x, c.z, 1.35) || close(c, P.hex) || close(c, P.surf) ? .0215 : y < -.85 ? .052 : .033, wall: c => near(c.x, c.z, 1.35) ? .023 : .034 });

const lights = [{ p: [0, 0, 0], c: [6.2, 3.1, 1.1], r: 5.2, on: n => .5 + .55 * n }, { p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 5.0, lamp: 1 }];
function* build(g, h, w) {
  yield* draw(g, h, -7.3, 6.9, C - 9, C + 9);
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
