// 硫磺滩：一条断层从坡上一直裂到海里，退潮的时候，石缝和沙子里往外渗热水，带着硫。上头是一百多年前那种海边浴场，只剩池子和半截墙。
// 和坡上那口热泉不是同一股水：那边是碱性带硅的，这边带硫。真的地方两样不一定挨着，这里是拼起来的。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, LOW, height, pool, profile, mix, lerp, clamp, SOLID, bands, barn, rockAt, stick } from '../coast.js';
import * as G from '../growth.js';
import { YAW, lantern, sheet } from '../props.js';
import { strata, dig } from './reef.js';

const C = 42, spots = [
  { id: 'soak', name: '热沙子', u: 1.75, v: C - 1.55, ru: .52, rv: .68, dep: .24, rim: -.20, h: 1.75, el: .90, stand: [.95, C - 2.55] },
  { id: 'vein', name: '冒热水的石缝', u: 2.05, v: C + 1.35, ru: .52, rv: .74, dep: .20, rim: -.10, h: 1.22, el: .92, stand: [1.85, C + 2.55], fine: 3 },
  { id: 'far', name: '离热水远的石坑', u: .55, v: C - 4.35, ru: .42, rv: .52, dep: .18, rim: .22, h: 1.05, el: .92, stand: [-.35, C - 4.1], fine: 3 },
  { id: 'castle', name: '沙子粘成的房子', u: 1.05, v: C + 3.70, ru: .4, rv: .55, dep: 0, rim: .46, h: .86, el: .56, stand: [.55, C + 2.45] },
  { id: 'farm', name: '一块擦得干干净净的石头', u: -.75, v: C + .22, ru: .48, rv: .55, dep: 0, rim: .46, h: 1.0, el: .92, stand: [-1.15, C - .85], fine: 3 },
  { id: 'heap', name: '贻贝堆', u: .35, v: C - 2.75, ru: .45, rv: .56, dep: 0, rim: .34, h: .92, el: .66, stand: [-.55, C - 2.35] },
  { id: 'slab', name: '旧浴场的墙头', u: -3.35, v: C - 2.35, ru: .4, rv: .5, dep: 0, rim: 1.30, h: .74, el: .80, stand: [-3.05, C - 1.35] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
export const crack = u => C + 1.35 + .34 * Math.sin((u - 2.05) * 1.1), SLAB = { u: -3.35, b: -2.35, y: 1.30, w: 1.06, d: .44 }, HEAP = { u: .35, b: -2.75, a: .46, c: .60, y: .10, H: .27, robo: [.60, -2.66] }, CASTLE = { u: .95, b: 3.55, y: .20 };
const TUB = { u: -4.35, b: 2.0, w: 2.9, d: 1.8, y: 1.20, t: .15 }, SAND = [1.75, -1.55, 1.55, 1.75];
export const heap = (u, b) => Math.hypot((u - HEAP.u) / HEAP.a, (b - HEAP.b) / HEAP.c);
const tub = (u, b) => Math.max(Math.abs(u - TUB.u) - TUB.d / 2, Math.abs(b - TUB.b) - TUB.w / 2), sandy = (u, b) => { const a = Math.atan2(b - SAND[1], u - SAND[0]); return Math.hypot((u - SAND[0]) / SAND[2], (b - SAND[1]) / SAND[3]) + .08 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5); };
// 离裂缝多近：1 就在缝上，0 够不着
export const hot = (x, z, u, v) => u < -1.7 || u > 4.6 ? 0 : sm(.62, .10, Math.abs(v - crack(u)) + (noise(x * 3.4, 6, z * 3.4) - .5) * .30) * sm(-1.7, -.7, u) * sm(4.6, 3.6, u);
const prof = profile([[-8.6, 1.3], [-7, 1.10], [-5.4, 1.02], [-3.6, .90], [-2.0, .66], [-.6, .42], [.7, .18], [2.0, -.10], [3.1, -.38], [4.3, -.85], [5.6, -1.35], [7, -1.9], [8.4, -2.25]]);
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .42 + 60, 1, z * .42) - .5, q = noise(x * 1.1 + 9, 5, z * 1.1) - .5; let h = strata(prof(u + n * 1.5) + q * .15, x, z, u, v + 3 * u); // 页岩，层理斜得厉害
  h = lerp(h, prof(u) + .03 * q, sm(-3.2, -5, u) * .8); { const s = sandy(u, b); h = lerp(h, prof(u) - .02 + .02 * q, sm(1.06, .84, s)); }
  h -= .13 * sm(.10, .02, Math.abs(v - crack(u)) + (noise(x * 5, 2, z * 5) - .5) * .05) * sm(-1.9, -.9, u) * sm(4.4, 3.6, u);
  for (const p of spots) if (p.id !== 'slab' && p.id !== 'castle' && p.id !== 'heap') h = dig(h, p, x, z, u, v, p.id === 'farm' ? 0 : q);
  { const r = heap(u, b); if (r < 1.7) h = lerp(h, HEAP.y + HEAP.H * Math.max(0, 1 - r * r), sm(1.7, 1.0, r)); } { const e = tub(u, b); if (e < .9) h = lerp(h, e > TUB.t ? .94 : e > 0 ? TUB.y : TUB.y - .52, e > TUB.t ? sm(.9, .3, e) : 1); }
  { const e = Math.max(Math.abs(u - SLAB.u) - SLAB.d / 2, Math.abs(b - SLAB.b) - SLAB.w / 2); if (e < .5) h = lerp(h, .86, sm(.5, .1, e)); } return h;
}
/* ---------- 颜色：灰一道、赭一道的页岩；缝边上一圈黑，缝上是白的 ---------- */
const shale = (x, y, z, ny, u, v) => { const l = (y * 9 + (v + u * 3) * .50 + noise(x * 1.4, y, z * 1.4) * 1.3), k = l - Math.floor(l), a = fbm(x * .9, 2, z * .9); let c = k < .30 ? [150, 122, 84] : k < .55 ? [96, 88, 80] : k < .80 ? [124, 112, 94] : [72, 68, 68]; c = mix(c, [112, 100, 86], .45); c = mix(c, [168, 118, 66], sm(.56, .72, a) * .35); return mix(c, [52, 48, 48], sm(.10, .36, 1 - ny) * .6); };
export const white = (x, z, u, v) => hot(x, z, u, v) * sm(.38, .56, noise(x * 5.2 + 8, 3, z * 5.2) * .7 + noise(x * 13, 5, z * 13) * .3 + hot(x, z, u, v) * .22);
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, m = noise(x * 6, 3, z * 6), s = sandy(u, b), t = tub(u, b); if (t < 0) return mix([146, 172, 164], [96, 126, 118], sm(.35, .7, noise(x * 2.4, 1, z * 2.4))); const s0 = shale(x, y, z, ny, u, v); let c = mix(bands(s0, x, y, z, ny, lv, undefined, 0), s0, .75 * sm(.3, .6, barn(x, y, z)) * sm(-.4, -1.4, u));
  if (heap(u, b) < 1.06) c = mix(c, [22, 22, 32], .92); if (s < 1.02) { const g = mix([146, 130, 104], [118, 106, 88], sm(.35, .65, noise(x * 1.6, 7, z * 1.6))); c = mix(c, mix(g, [52, 50, 50], sm(.55, .74, noise(x * 1.9 + 5, 1, z * 1.9) + .25 * sm(.9, .3, s)) * .75), sm(1.02, .90, s)); }
  if (Math.hypot((u - P.farm.u) / P.farm.ru, (v - P.farm.v) / P.farm.rv) < 1.1) c = mix([92, 104, 66], [112, 118, 78], m); const w = hot(x, z, u, v); if (w > .02) { c = mix(c, [44, 44, 44], sm(.05, .4, w) * .85); c = mix(c, m > .5 ? [204, 202, 188] : [168, 170, 158], sm(.3, .6, white(x, z, u, v))); }
  return mix(c, [150, 134, 104], sm(-3.4, -5, u) * sm(.3, .6, noise(x * 1.3, 8, z * 1.3)) * .7);
};
const grain = (o, x, z, u, v) => { const s = sandy(u, v - C) < .95 ? .22 : .56; o.bx = (noise(x * 14, 3, z * 14) - .5) * s; o.bz = (noise(x * 14 + 40, 3, z * 14) - .5) * s; };
const own = (x, z, u, v) => { const e = tub(u, v - C); return e >= 0 && e < TUB.t; };
const lights = [{ p: [0, 0, 0], c: [6.4, 3.2, 1.1], r: 5.4, lamp: 1 }, { p: [0, 0, 0], c: [.5, 1.4, .8], r: 2.6, on: n => .4 + .6 * n }];

/* ---------- 摆设 ---------- */
const conc = { c: [156, 150, 136], d: [122, 118, 108], grain: .12, f: 3 }, tile = { c: [176, 206, 198], d: [142, 178, 174], grain: .10, f: 5 }, brick = { c: [150, 96, 74], d: [120, 82, 68], grain: .16, f: 4 }, iron = { c: [112, 82, 62], d: [84, 66, 56], rust: .5 }, wood = { c: [132, 112, 88], d: [100, 84, 68], grain: .18, f: 4 }, dark = { c: [32, 34, 38], d: [44, 46, 48] };
function* bath(h) { // 池子：一圈水泥墙，里头贴着瓷砖
  const { u, b, w, d, y, t } = TUB, [X, Z] = XZ(u, C + b); h.in(X, y - .62, Z, YAW); for (const [x, z, a, c] of [[0, d / 2 + t / 2, w + t * 2, t], [0, -d / 2 - t / 2, w + t * 2, t], [w / 2 + t / 2, 0, t, d], [-w / 2 - t / 2, 0, t, d]]) { h.in(x, 0, z).box(a, .60, c, conc, .044).in(0, .60, 0).box(a + .04, .045, c + .05, tile, .042).out().out(); yield; }
  h.in(w * .2, .10, -d / 2 + .2).box(1.0, .16, .4, tile, .042).in(0, .16, -.08).box(1.0, .16, .24, tile, .042).out().out(); // 池子里的台阶
  h.in(-w / 2 - t - .22, .28, .3).box(.44, .16, .8, conc, .044).in(-.0, .16, 0).box(.44, .02, .8, tile, .044).out().out(); h.out(); // 池子外头的一级
  // 后头的墙，只剩两截，留着一个窗洞
  for (const [bb, W, H, k] of [[-.35, 1.5, 1.15, 0], [2.35, 1.9, 1.75, 1]]) { const [x, z] = XZ(-5.95, C + bb), gy = height(x, z) - .1; h.in(x, gy, z, YAW + .02); const nx = Math.round(W / .15), ny = Math.round(H / .085); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X1 = (i + .5 + (j % 2) * .5) / nx * W - W / 2, Y1 = j * .085, e = noise(i * .5 + k * 9, 3, 1) * .55 + Math.abs(X1 / W * 2 + (k ? -.3 : .4)) * .35; if (Y1 > H * (1.12 - e) || (k && Math.abs(X1 - .15) < .30 && Y1 > .62 && Y1 < 1.28)) continue; h.in(X1, Y1, 0, 0, 0, rr(-.01, .01)).box(.142, .078, .13, noise(i * .4, j * .4, k + 4) > .56 ? conc : brick, .038).out(); } h.out(); for (let q = -W / 2; q <= W / 2; q += .3) { const [a, c] = XZ(-5.95, C + bb + q); SOLID.push({ x: a, z: c, r: .16 }); } yield; }
}
function* build(g, h, w) {
  for (const a of [[-2.6, -4.6, .62, .46, .5, .06, 921], [-1.5, 3.9, .54, .44, .48, .04, 923], [CASTLE.u - .34, 3.62, .42, .50, .56, -.06, 925], [3.4, -3.7, .44, .30, .4, .0, 927], [3.6, 3.1, .5, .34, .44, .0, 929], [-5.8, -3.9, .5, .4, .5, .06, 931], [2.9, .15, .26, .20, .28, .0, 933], [-.2, 2.55, .24, .18, .26, .0, 935]]) { rockAt(g, a[0], C + a[1], ...a.slice(2)); yield; }
  yield* bath(h);
  { const K0 = CASTLE, [x, z] = XZ(K0.u, C + K0.b), s = { c: [172, 146, 108], d: [140, 116, 86], grain: .14, f: 8 }; h.in(x, K0.y - .06, z, YAW); h.ball(.44, .40, .27, s, .026); for (let i = 0; i < 230; i++) { const e = Math.acos(1 - (i + .5) / 230 * 1.02), a = i * 2.39996, d = [Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), Math.cos(e)]; if (d[1] < .02) continue; const X = d[0] * .45, Y = d[1] * .41, Z = d[2] * .28, r = rr(.017, .022), l = Math.hypot(d[0], d[2]) || 1, t = [d[2] / l, 0, -d[0] / l], b = [-d[1] * d[0] / l, l, -d[1] * d[2] / l], o = rr(.006, .020); for (let j = 0; j < 11; j++) { const q = j / 11 * 6.2832, A = Math.cos(q) * r, B = Math.sin(q) * r, k = rr(.82, 1.14); h.push(X + d[0] * o + t[0] * A + b[0] * B, Y + d[1] * o + b[1] * B, Z + d[2] * o + t[2] * A + b[2] * B, d[0] + t[0] * Math.cos(q) * .6, d[1] + .3, d[2], t[0], t[1], t[2], .0092, .0082, 196 * k, 166 * k, 122 * k, 0, K.BODY, 0); } h.push(X + d[0] * o * .8, Y + d[1] * o * .8, Z + d[2] * o * .8, ...d, ...t, r * .82, r * .82, 46, 34, 32, 0, K.BODY, 0); if (i % 40 === 0) yield; } h.out(); } // 沙堡蠕虫的房子：一根根沙管子，口都朝外
  { const S = SLAB, [x, z] = XZ(S.u, C + S.b); h.in(x, S.y - .60, z, YAW); h.box(S.w, .56, S.d, conc, .040).in(0, .56, 0).box(S.w + .02, .04, S.d + .02, { ...conc, c: [168, 162, 148] }, .030).out(); h.in(-S.w / 2 - .30, 0, .02, 0, 0, .12).box(.55, .34, S.d * .9, conc, .042).out(); for (const q of [-.3, .28]) h.in(q, .5, S.d / 2 + .01).box(.02, .16, .02, iron, .022).out(); h.out(); for (const q of [-.75, -.4, 0, .4]) { const [a, c] = XZ(S.u, C + S.b + q); SOLID.push({ x: a, z: c, r: .26 }); } } yield; // 倒剩下的矮墙
  { const p = (u, b, dy) => { const [x, z] = XZ(u, C + b); return [x, height(x, z) + dy, z]; }, e = XZ(-5.12, C + 1.15), f = [e[0], TUB.y + .22, e[1]]; h.tube([p(-7.1, .75, .12), p(-6.4, .85, .20), p(-5.75, 1.05, .30), [f[0] - .10, f[1] + .02, f[2] - .10], f], .042, iron, .034); for (const [u, b] of [[-6.7, .8], [-5.9, 1.0]]) { const q = p(u, b, -.05); h.in(...q).cyl(.05, .05, .26, conc, .034, 2).out(); }
    for (let i = 0; i < 60; i++) { const s = rnd(), [a, c] = XZ(.24 + .10 * s, 0); h.push(f[0] + a * s + rr(-.022, .022), f[1] - .24 * s * s + .01, f[2] + c * s + rr(-.022, .022), .4, .6, .4, .28, -.86, .28, rr(.022, .04), rr(.004, .007), 214, 226, 220, 0, K.FLOW, rr(.05, .10)); } } yield; // 从坡上引下来的旧水管，还在往池子里淌
  { const [x, z] = XZ(-2.55, C + 3.95), y = height(x, z); h.in(x, y - .1, z, YAW).cyl(.045, .038, 1.9, wood, .032, 2).seg([0, 1.80, 0], [-.34, 1.86, .10], .016, .013, iron, .022, true); lights[0].p = lantern(h, -.34, 1.76, .10, 1.7, 1); h.out(); SOLID.push({ x, z, r: .1 }); } yield;
  { const [x, z] = XZ(-.45, C - 3.72), y = height(x, z); h.in(x, y - .06, z, YAW + .25).box(.34, .24, .26, { c: [196, 178, 74], d: [160, 146, 72], rust: .18, edge: .2 }, .026).in(0, .24, 0).box(.36, .03, .28, dark, .026).out().in(.06, .08, .135).box(.14, .09, .012, dark, .018).out(); for (let i = 0; i < 3; i++) h.push(.015 + i * .04, .125, .148, 0, 0, 1, 1, 0, 0, .008, .008, 90, 255, 130, 1, K.GLOW, 0); h.in(-.12, .26, -.06).cyl(.007, .005, .62, iron, .018, 0).out().in(.10, .27, .0, 0, -.7).box(.26, .012, .20, { c: [36, 46, 78], d: [44, 58, 96], grain: .1 }, .022).out(); lights[1].p = h.world(.05, .3, .3).toArray(); h.out(); SOLID.push({ x, z, r: .22 }); const [a, c] = XZ(HEAP.robo[0] - .1, C + HEAP.robo[1] + .16); h.cable([x + .1, y + .05, z], [a, height(a, c) + .02, c], .06, .006, dark); } yield; // 记温度的箱子，一根线通到贻贝堆里
  { const [x, z] = XZ(-1.9, C - 4.0); h.in(x, height(x, z) - .02, z, .5, 0, .1).cyl(.15, .19, .30, { c: [156, 160, 150], d: [118, 116, 104], rust: .3 }, .026, 1).out(); SOLID.push({ x, z, r: .2 }); } // 桶
  { const R = [-3.4, 4.6, C - 6, C + 5.2], heat = (u, v) => hot(...XZ(u, v), u, v) > .05 || sandy(u, v - C) < 1.06 || heap(u, v - C) < 1.1 || Math.hypot((u - P.farm.u) / P.farm.ru, (v - P.farm.v) / P.farm.rv) < 1.25; yield* G.barnacles(h, [-1.2, 4.6, C - 6, C + 5.2], 30000, 2400); for (let i = 0; i < 430; i++) { if (i % 20 === 0) yield; const r = Math.sqrt((i + .5) / 430) * 1.04, a = i * 2.39996, u = HEAP.u + Math.cos(a) * r * HEAP.a, v = C + HEAP.b + Math.sin(a) * r * HEAP.c, L = rr(.082, .112), [x, z] = XZ(u, v), n0 = h.n; if (Math.hypot(u - HEAP.robo[0], v - C - HEAP.robo[1]) < .062) continue; stick(h, x, z, L * .20, Math.PI / 4 + rr(-.7, .7), c => { c.in(0, 0, 0, 0, -rr(.4, .9), rr(-.45, .45)); G.shell(c, L, 1, .0100); c.out(); }); for (let j = n0; j < h.n; j++) { h.f[j * 18 + 9] *= 1.4; h.f[j * 18 + 10] *= 1.2; } } yield* G.fucus(w, R, 20000, 300, heat); yield* G.ulva(w, R, 20000, 230, heat); yield* G.kelp(w, [2.5, 6, C - 6, C + 5], 8000, 80); yield* G.pebbles(h, R, 16000, 300, (x, z, y, u, v) => G.inPool(x, z, y) && tub(u, v - C) > .3 && hot(x, z, u, v) < .1); }
  // 白飘带：硫细菌一根根长在缝边上，有水就漂起来
  yield* G.scatter([-1.2, 4.2, C + .4, C + 2.3], 5200, 420, (x, z, y, u, v) => { if (white(x, z, u, v) < .5) return 0; const L = rr(.05, .12), wet = G.inPool(x, z, y) ? .55 : .12; for (let i = 0; i < 6; i++) { const a = Math.PI / 4 + rr(-.5, .5), ph = rr(0, 6.28); let X = x + rr(-.03, .03), Z = z + rr(-.03, .03), Y = y + .005; for (let q = 0; q < 6; q++) { const g = a + .7 * Math.sin(q * 1.3 + ph), k = rr(.90, 1.02) * (.86 + .03 * q), s = L / 6, dx = Math.cos(g), dz = Math.sin(g); w.push(X + dx * s / 2, Y + wet * s / 2, Z + dz * s / 2, 0, 1, 0, dx, wet, dz, s * 1.15, .0062, 206 * k, 206 * k, 192 * k, 0, K.GRASS, q * s * wet * 3); X += dx * s; Y += wet * s; Z += dz * s; } } return 1; });
  { const S = (u, v, y, s, H) => { const [x, z] = XZ(u, v), [a, c] = XZ(rr(-.4, .1), rr(.3, 1)); h.push(x, y, z, 0, 1, 0, a, 0, c, s, s * .9, 234, 234, 228, 0, K.STEAM, H / 3); }; for (let i = 0; i < 15; i++) { const u = lerp(-1.1, 3.6, (i + rnd()) / 15), v = crack(u); S(u, v, Math.max(height(...XZ(u, v)), pool(...XZ(u, v))) + .03, rr(.12, .24), rr(.35, .8)); } for (let i = 0; i < 13; i++) S(TUB.u + rr(-.7, .7), C + TUB.b + rr(-1.2, 1.2), TUB.y - .02, rr(.18, .34), rr(.4, .9)); // 热气
    for (let i = 0; i < 60; i++) { const u = P.vein.u + rr(-.36, .36), v = crack(u) + rr(-.05, .05), [x, z] = XZ(u, v), y = height(x, z), l = pool(x, z); if (l - y < .06) continue; h.push(x, y, z, 0, 1, 0, 0, 0, 1, rr(.004, .008), rr(.004, .008), 220, 236, 232, 1, K.STEAM, (l - y) / 3); } } yield; // 缝里一串串的小气泡
}
const dry = (u, v) => sandy(u, v - C) < 1 && Math.hypot((u - P.soak.u) / P.soak.ru, (v - P.soak.v) / P.soak.rv) > 1.5;
export function sound(E, z) { if (E.t < (z.next ??= E.t + .5)) return; z.next = E.t + rr(.25, .9); E.blip(rr(140, 300), rr(.04, .08), rr(300, 520), rr(.05, .14)); }
export default { id: 'seep', name: '硫磺滩', rock: 1, start: [-2.2, 1.9], raw, tint, grain, own, dry, spots, lights, build, sound };
