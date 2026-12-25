// 旧栈桥：卵石滩上一间小屋，一道木栈桥伸进海里，桥头还挂着蟹笼。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, profile, height, mix, bands, SOLID, deck, rockAt, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, lantern, screen, digits, piling, dish, wrack } from '../props.js';
import { basin, sand, grain as ripples } from './beach.js';

const C = V0 + ZW * 4.5; // 这块地正中间的 v
export const PV = C + .6, DY = 1.15; // 栈桥的中线和桥面高度
const prof = profile([[-7.4, -1.6], [-6.8, .95], [-6.0, 1.36], [-5.0, 1.24], [-4.2, 1.02], [-3.0, .74], [-1.8, .46], [-.6, .22], [.6, .05], [1.8, -.09], [2.8, -.36], [3.8, -.74], [5.2, -1.2], [7, -1.8]]);
const spots = [
  { id: 'stump', name: '断桩水坑', u: 1.0, v: C - 3.3, ru: .72, rv: 1.15, dep: .36, rim: .02, h: 2.3, el: .92, stand: [-.25, C - 3.1] },
  { id: 'pot', name: '桥头', u: 4.75, v: PV, ru: .55, rv: .6, dep: 0, rim: DY + .22, h: 2.4, el: .70, stand: [3.75, PV - .1] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
/* ---------- 卵石：和石柱一样的办法，只是小得多，每颗鼓起来一点 ---------- */
const S = .20, hash = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const COB = [[128, 130, 126], [96, 104, 112], [138, 120, 100], [172, 164, 148], [74, 78, 84], [140, 96, 82], [112, 116, 104]];
function cobble(u, v) { const i0 = Math.floor(u / S), j0 = Math.floor(v / S); let b = 9, bi = 0, bj = 0, s = 9; for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) { const d = Math.hypot((i + .5 + (hash(i, j) - .5) * .7) * S - u, ((j + .5 + (hash(i, j, 1) - .5) * .7) * S - v) * .82); if (d < b) { s = b; b = d; bi = i; bj = j; } else if (d < s) s = d; } return [Math.min(1, (s - b) / .085), bi, bj]; } // [离石头边多远, 哪一颗]
const stony = (x, z, u) => sm(.40, .54, fbm(x * .55 + 60, 2, z * .55) + .22 * sm(-.4, -2.4, u) - .06 * sm(.6, 2, u));
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .4 + 7, 3, z * .4) - .5; let h = prof(u + n * 1.2 + .22 * Math.sin(b * .8 + 2)) + (fbm(x * .8, 5, z * .8) - .5) * .12; h = basin(h, P.stump, x, z, u, v);
  const k = stony(x, z, u); if (k > .02 && h > -1.1) { const [e, i, j] = cobble(u, v); h += k * (.052 * Math.pow(e, .6) * (.55 + .8 * hash(i, j, 2)) - .012); } return h;
}
const tint = (x, y, z, ny, lv, u, v) => {
  let c = mix(sand(x, y, z, u, [128, 122, 112], [104, 100, 94]), [84, 84, 80], .25); const k = stony(x, z, u); if (k > .02) { const [e, i, j] = cobble(u, v), q = COB[hash(i, j, 3) * 7 | 0], s = .82 + .34 * hash(i, j, 4); let d = [q[0] * s, q[1] * s, q[2] * s]; if (hash(i, j, 5) > .8 && Math.abs(e - .5) < .16) d = mix(d, [206, 200, 186], .6); d = mix(d, [92, 104, 52], sm(.12, -.1, y + (hash(i, j, 6) - .5) * .3) * .55); c = mix(c, mix([48, 46, 44], d, sm(.02, .28, e)), k); }
  if (lv > -8 && y < lv) c = mix(c, [92, 104, 66], sm(.02, .25, lv - y) * .35); return c;
};
const grain = (o, x, z, u, v, y) => { if (stony(x, z, u) < .3) return ripples(o, x, z, u, v, y); const q = noise(x * 9, 2, z * 9) - .5; o.bx = q * .2; o.bz = -q * .2; o.su = o.sv = 1.08; o.along = 0; };
const stone = (x, y, z, ny, lv) => { const a = fbm(x * 1.4, y * 1.4, z * 1.4); return bands(mix([96, 98, 100], [128, 118, 106], sm(.35, .65, a)), x, y, z, ny, lv, a); };
const lights = [{ p: [0, 0, 0], c: [6.0, 3.1, 1.15], r: 5.5, lamp: 1 }, { p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 5.5, lamp: 1 }];
export const HUT = { u: -5.05, v: C - 2.75 }, RAFT = { u: 4.75, v: C + 4.35 };

const plank = { c: [138, 120, 96], d: [102, 90, 74], grain: .16, f: 4 }, post = { c: [92, 76, 60], d: [68, 58, 50], grain: .14, f: 4 }, iron = { c: [104, 84, 68], d: [76, 64, 56], rust: .5 }, dark = { c: [30, 34, 34], d: [40, 44, 42] }, rope = { c: [156, 138, 98], d: [120, 102, 74] };
function hut(h) {
  const wall = { c: [104, 124, 122], d: [122, 116, 98], grain: .12, f: 1.4, dirt: .2 }, trim = { c: [196, 188, 166], d: [160, 150, 130], grain: .08, rust: .1 }, roof = { c: [134, 72, 52], d: [106, 62, 48], rust: .36, edge: .2 }, W = 2.1, D = 1.35, H0 = 1.42, H1 = 1.86;
  at(h, HUT.u, HUT.v, 0, .05); const g = h.world(0, 0, 0).y; h.st.push(h.m.clone()); h.m.elements[13] = Math.max(g, 1.18) + .10; h.in(0, -.32, 0).box(W + .10, .34, D + .10, post, .040).out();
  // 四面木板墙：屋顶前高后低
  const board = (a, b) => (b * 100 % 1, a * 12 % 1) < .10 ? .55 : .9 + .16 * hash(a * 12 | 0, 3); for (const [f, nu, nv, k] of [[(a, b) => [(a - .5) * W, b * H1, D / 2], 1, 1, 1], [(a, b) => [(a - .5) * W, b * H0, -D / 2], 1, 1, -1], [(a, b) => [W / 2, b * lerp(H0, H1, a), (a - .5) * D], .64, 1, -1], [(a, b) => [-W / 2, b * lerp(H0, H1, a), (a - .5) * D], .64, 1, 1]]) { const N = Math.round(W * nu / .036), M = Math.round(H1 * nv / .036); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = (i + rr(.3, .7)) / N, b = (j + rr(.3, .7)) / M, p = f(a, b), side = Math.abs(p[0]) > W / 2 - .001; h.put(p[0], p[1], p[2], side ? k * -1 : 0, 0, side ? 0 : k, 0, 1, 0, H1 / M * 1.08, W * nu / N * 1.08, wall, 9, board(a, b) * (side ? .95 : 1)); } }
  // 屋顶：一道道的铁皮瓦
  { const N = 66, M = 46; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = (i + .5) / N, b = (j + .5) / M, w = Math.cos(a * 6.2832 * 15), s = (H1 - H0) / D, l = Math.hypot(1, s, w * .5); h.put((a - .5) * (W + .34), lerp(H0, H1, b) + .05 + (b - .5) * .12 + .016 * Math.sin(a * 6.2832 * 15), (b - .5) * (D + .42), -w * .5 / l, 1 / l, -s / l, 1, 0, 0, .042, .042, roof, 9, j < 1 || j > M - 2 ? .7 : 1); } h.in(0, H1 + .035, D / 2 + .21).box(W + .36, .055, .03, trim, .036).out(); }
  // 门、窗、窗里的灯
  h.in(-.62, 0, D / 2 + .012).box(.56, 1.28, .03, { c: [150, 84, 58], d: [122, 70, 52], grain: .1, rust: .15 }, .032).in(.19, .62, .02).ball(.02, .02, .02, iron, .014).out().out(); for (const x of [-.93, -.31]) h.in(x, 0, D / 2 + .02).box(.06, 1.36, .05, trim, .032).out(); h.in(-.62, 1.32, D / 2 + .02).box(.68, .06, .05, trim, .032).out();
  h.in(.36, .62, D / 2 + .012).box(.62, .50, .016, { c: [255, 186, 104], k: K.GLOW, a: 3 }, .030).out(); for (const [x, y, w, t] of [[.36, .58, .72, .05], [.36, 1.12, .72, .05], [.04, .60, .05, .54], [.68, .60, .05, .54], [.36, .60, .03, .54], [.36, .85, .62, .03]]) h.in(x, y, D / 2 + .030).box(w, t, .04, trim, .028).out();
  h.in(.36, .50, D / 2 + .12).box(.74, .03, .2, plank, .03).out(); for (const [x, c] of [[.16, [196, 96, 58]], [.36, [226, 214, 186]], [.56, [92, 132, 128]]]) h.in(x, .53, D / 2 + .13).cyl(.035, .042, .09, { c }, .018).out();
  // 屋檐下的灯、烟囱、天线、门牌
  h.seg([-.12, 1.52, D / 2], [-.12, 1.56, D / 2 + .30], .014, .012, iron, .02, true); lights[0].p = lantern(h, -.12, 1.44, D / 2 + .32, 1.7, 1); h.in(.62, H0 + .1, -.3).cyl(.055, .055, .62, iron, .026).in(0, .62, 0).cyl(.085, .03, .07, iron, .02).out().out(); h.in(-.84, H1 - .08, .2).cyl(.012, .007, 1.25, dark, .024, 0).in(0, 1.25, 0).ball(.02, .02, .02, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .013).out(); for (const [y, w] of [[.7, .42], [.86, .34], [1.0, .26]]) h.in(0, y, 0, .5).box(w, .010, .010, dark, .018).out(); h.out(); h.in(-1.03, 1.02, D / 2 + .022); digits(h, '5', .16, [214, 206, 188]); h.out();
  // 墙上挂的浮子、渔网和潮位屏
  for (const [x, y, c] of [[.86, 1.30, [214, 104, 48]], [.93, 1.06, [222, 214, 190]], [.84, .84, [214, 104, 48]]]) { h.seg([x, y + .16, D / 2 + .02], [x, y, D / 2 + .05], .006, .006, rope, .016, true); h.in(x, y, D / 2 + .07).ball(.05, .085, .05, { c, d: c.map(v => v * .8), rust: .1 }, .018).out(); }
  h.in(W / 2 + .02, .72, .1, Math.PI / 2).box(.40, .32, .05, { c: [168, 158, 134], d: [138, 130, 112], edge: .2, rust: .14 }, .024).in(0, .05, .028); screen(h, .32, .21); h.out().out(); h.out().out();
}
// 蟹笼：两个铁圈，上下拉着网。桥头那只能拉上来的也用它
export function cage(h, open) {
  for (const a of [0, .16]) { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 6.2832; p.push([Math.cos(t) * .27, .02 + a, Math.sin(t) * .27]); } h.tube(p, .013, iron, .024); } for (let i = 0; i < 12; i++) { const t = i / 12 * 6.2832; h.seg([Math.cos(t) * .27, .02, Math.sin(t) * .27], [Math.cos(t) * .27, .18, Math.sin(t) * .27], .007, .007, iron, .018, true); } for (let i = -4; i < 5; i++) { const k = Math.sqrt(1 - (i / 4.6) ** 2) * .27; for (const a of open ? [.02] : [.02, .18]) { h.seg([i * .058, a, -k], [i * .058, a, k], .005, .005, dark, .018, true); h.seg([-k, a, i * .058], [k, a, i * .058], .005, .005, dark, .018, true); } }
}
function* build(g, h, w) {
  for (const a of [[-4.7, C - 5.4, .46, .32, .4, .04, 401], [2.9, C - 5.2, .44, .3, .38, .03, 407], [3.3, C + 2.9, .46, .26, .40, -.02, 413], [-1.2, C + 5.6, .36, .24, .3, .03, 419], [.2, C - 5.4, .28, .18, .24, .02, 425], [-3.6, C + 5.5, .3, .2, .26, .02, 431]]) { rockAt(g, ...a); yield; }
  hut(h); yield; for (const dv of [-.75, -.25, .25, .75]) for (const du of [-.35, .3]) { const [x, z] = XZ(HUT.u + du, HUT.v + dv); SOLID.push({ x, z, r: .42 }); }
  /* ---------- 栈桥 ---------- */
  const A = -4.75, B = 5.55; deck([A, PV], [B, PV], .74, DY); const [x0, z0] = XZ(0, PV); h.in(x0, DY, z0, YAW); // 局部 z 就是 u
  for (let u = A, i = 0; u < B - .06; i++) { const d = rr(.13, .165), gone = [17, 31, 44, 45].includes(i); if (!gone) h.in(rr(-.03, .03), -.045 + rr(-.004, .004), u + d / 2, rr(-.02, .02), rr(-.02, .02)).box(1.50 + rr(-.10, .08), .042, d - .014, plank, .034).out(); u += d; if (i % 12 === 0) yield; }
  for (const q of [-.55, .55]) h.in(q, -.20, (A + B) / 2 + .2).box(.09, .15, B - A - .5, post, .042, '+').out(); h.out(); yield;
  for (let i = 0; i < 8; i++) { const u = -3.6 + i * 1.28; for (const q of [-.62, .62]) { const [x, z] = XZ(u, PV + q), y = height(x, z), tall = (i + (q > 0)) % 2 ? DY + .34 + .12 * hash(i, 9) : DY - .05; piling(h, x, z, y - .15, tall, .075); if (y > -1) SOLID.push({ x, z, r: .1 }); } { const [a, b] = XZ(u, PV - .62), [c, d] = XZ(u, PV + .62); h.seg([a, DY - .16, b], [c, DY - .16, d], .05, .05, post, .034, true); if (i > 1 && i % 2 === 0) h.seg([a, height(a, b) + .15, b], [c, DY - .3, d], .035, .035, post, .034, true); } yield; }
  // 扶手只剩一边的几段，绳子垂着
  { const p = []; for (let i = 0; i < 8; i++) { const u = -3.6 + i * 1.28, q = .62 * (i % 2 ? -1 : 1), [x, z] = XZ(u, PV + q); p.push([x, DY + .36 + .12 * hash(i, 9), z, q]); } for (const s of [1, -1]) { const L = p.filter(a => Math.sign(a[3]) === s); for (let k = 0; k < L.length - 1; k++) if (!(s < 0 && k === 1)) h.cable(L[k], L[k + 1], .20, .014, rope); } }
  // 路灯和桥头的吊杆
  const lampAt = (u, q, s) => { const [x, z] = XZ(u, PV + q); h.in(x, DY - .05, z, YAW); h.cyl(.035, .028, 1.95, iron, .028, 0); h.seg([0, 1.86, 0], [-.34 * s, 2.0, 0], .018, .014, iron, .02, true); const p = lantern(h, -.36 * s, 1.88, 0, 1.9, 1); h.out(); return p; };
  lampAt(-.9, .66, 1); lights[1].p = lampAt(4.0, .66, 1); { const [x, z] = XZ(5.35, PV - .45); h.in(x, DY - .02, z, YAW).box(.16, .18, .16, iron, .03).cyl(.045, .038, 1.45, iron, .03).seg([0, 1.38, 0], [.38, 1.86, .34], .026, .022, iron, .024, true); h.in(.40, 1.80, .36).ball(.05, .05, .025, iron, .018).out(); h.in(0, .62, .06).cyl(.05, .05, .10, dark, .02).out(); h.cable([0, .66, .05], [.40, 1.78, .36], 0, .007, rope); h.out(); }
  // 叠着的旧蟹笼、浮子和一圈圈的绳子
  const pot = (u, v, y, yaw) => { const [x, z] = XZ(u, v); h.in(x, y, z, YAW + yaw); cage(h); h.out(); };
  for (const [u, dv, k] of [[2.3, .42, 0], [2.34, .40, 1], [2.86, .44, 0]]) { pot(u, PV + dv, DY + k * .2, k); yield; } { const [x, z] = XZ(2.35, PV + .42); SOLID.push({ x, z, r: .22 }); const [a, b] = XZ(2.86, PV + .44); SOLID.push({ x: a, z: b, r: .22 }); }
  for (const [u, v, r] of [[3.25, PV + .52, .085], [3.38, PV + .40, .075]]) { const [x, z] = XZ(u, v); h.in(x, DY + r, z).ball(r, r, r, { c: [214, 104, 48], d: [186, 88, 46] }, .018).out(); } { const [x, z] = XZ(1.5, PV - .42), p = []; for (let i = 0; i < 34; i++) { const a = i * .6, r = .10 + .11 * Math.abs(Math.sin(i * .19)); p.push([x + Math.cos(a) * r, DY + .015 + .0025 * i, z + Math.sin(a) * r]); } h.tube(p, .013, rope, .022); } yield;
  /* ---------- 旁边断掉的一排桩子、半埋的碟形天线 ---------- */
  for (const [u, v, y, r, a, b] of [[.72, -3.85, .42, .085, .10, .02], [1.18, -2.72, .26, .08, -.06, .08], [1.42, -3.70, .12, .078, .04, -.10], [.55, -2.75, .60, .085, -.08, -.05], [2.4, -3.2, .32, .08, .06, .05], [2.6, -2.5, -.05, .08, 0, 0], [3.6, -3.4, .05, .08, .08, -.08], [-.9, -3.5, .95, .08, .05, .03], [-1.0, -2.6, .72, .08, -.04, .06]]) { const [x, z] = XZ(u, C + v), y0 = height(x, z) - .1; piling(h, x, z, y0, y, r, [a, b]); SOLID.push({ x, z, r: .1 }); yield; }
  { const cas = { c: [186, 182, 168], d: [156, 150, 138], rust: .28, edge: .1, grain: .08 }, inn = { c: [204, 200, 186], d: [170, 164, 150], rust: .22, grain: .08 }; at(h, -2.3, C + 4.0, .16, .35, .95, .22); dish(h, .95, .30, cas, inn); h.in(0, .74, 0).ball(.022, .022, .022, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .014).out(); h.out(); for (const [a, b] of [[-2.2, 4.0], [-1.75, 4.45], [-2.0, 3.5], [-2.6, 4.4]]) { const [x, z] = XZ(a, C + b); SOLID.push({ x, z, r: .42 }); } }
  { const [x, z] = XZ(-2.5, C + 3.3), [a, b] = XZ(-4.6, C - 1.6), p = []; for (let i = 0; i <= 10; i++) { const t = i / 10, X = lerp(x, a, t) + .2 * Math.sin(t * 9), Z = lerp(z, b, t); p.push([X, height(X, Z) + .016, Z]); } h.tube(p, .011, dark, .026); }
  // 木箱、圆木、干海草
  for (const [u, v, s, y] of [[-3.95, -4.35, .38, .3], [-4.05, -4.78, .30, .9], [-3.98, -4.40, .26, .1]]) { at(h, u, C + v, s === .26 ? .38 : 0, y).box(s * 1.2, s, s, plank, .028).out(); if (s > .3) { const [x, z] = XZ(u, C + v); SOLID.push({ x, z, r: .28 }); } } { const [x, z] = XZ(-2.1, C - 4.6), [a, b] = XZ(-2.7, C - 2.2); h.seg([x, height(x, z) + .07, z], [a, height(a, b) + .07, b], .10, .075, { c: [150, 136, 114], d: [116, 104, 88], grain: .14, f: 5 }, .030, true); }
  for (const [u, v, r, k, n] of [[-2.7, -.9, .30, .05, 80], [-2.3, 2.3, .26, .05, 70], [-2.9, 5.9, .24, .04, 60], [-2.5, -5.9, .24, .04, 60]]) { wrack(h, u, C + v, r, k, n); yield; }
  yield* G.grass(w, [-6.6, -4.2, C - 6, C + 6.6], 4000, 120, (x, z, y, u, v) => y > 1.0 && fbm(x * .8 + 19, 4, z * .8) > .48 && Math.abs(v - PV) > .9 && !(Math.abs(v - HUT.v) < 1.3 && u > -6.2), { L0: .18, L1: .34, n: 26, r: .09, c0: [72, 92, 56], c1: [164, 160, 98] });
  yield* G.barnacles(h, [-1, 4, C - 6, C + 6], 6000, 600); yield* G.ulva(w, [-.5, 4, C - 6, C + 6], 9000, 90, (u, v) => Math.hypot(u - P.stump.u, v - P.stump.v) < 1.1);
}
export default { id: 'pier', name: '旧栈桥', start: [-3.0, 1.6], raw, tint, grain, stone, spots, lights, build };
