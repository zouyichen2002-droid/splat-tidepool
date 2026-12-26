// 牡蛎滩：河口外面的浅泥滩。有人在这儿放过水泥礁球和一袋袋壳，想把本地的小牡蛎请回来；人走了，牡蛎还在长。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, lerp, SOLID } from '../coast.js';
import { pebbles } from '../growth.js';
import { at, YAW, sheet, digits } from '../props.js';
import { floor, grain as ripples, eelgrass, snow } from './sea.js';

const C = -42; // 这块地正中间的 v
const spots = [
  { id: 'bell', name: '两只玻璃罩', u: 9.3, v: C + 3.75, ru: .3, rv: .5, rim: -1.02, h: .86, el: .52, stand: [9.5, C + 2.45] },
  { id: 'pipe', name: '玻璃箱里的洞', u: 10.2, v: C - .95, ru: .3, rv: .5, rim: -1.16, h: .82, el: .46, stand: [10.4, C + .30] },
  { id: 'glint', name: '水下的灯', u: 12.9, v: C - 2.2, ru: .5, rv: .7, rim: -.86, h: 1.05, el: .48, stand: [13.2, C - .80] },
  { id: 'rope', name: '养殖绳', u: 15.6, v: C - 2.8, ru: .3, rv: .4, rim: -1.0, h: .50, el: .44, stand: [15.9, C - 1.80] },
  { id: 'slat', name: '船边的石头底下', u: 14.05, v: C + 3.45, ru: .4, rv: .6, rim: -1.30, h: .92, el: .70, stand: [15.0, C + 2.35] }
];
export const JARS = { u: 9.3, b: [3.47, 4.03], y: -1.20, r: .165, h: .30 }, PIPE = { u: 10.2, b: -.95, y: -1.37, w: .44, h: .42 }, LAMP = { u: 12.75, b: -2.62, y: -.98, on: 1 }, ROPE = { u: 15.6, b: -2.8, y0: -1.38, y1: -.76 }, SLAT = { u: 13.86, b: 3.45 }, HULL = { u: 12.2, b: 2.55, yaw: .16 };
const BALLS = [[9.3, -3.7, .46], [10.75, -4.75, .40], [11.35, -3.45, .36]];
const shelly = (x, z, u, b) => Math.max(...BALLS.map(([p, q, r]) => sm(r + .85, r + .1, Math.hypot(u - p, b - q))), sm(1.3, .4, Math.hypot((u - 8.4) * 1.5, (b + 1.3) * .5))) * sm(.36, .56, noise(x * 1.8, 4, z * 1.8) + .12);
function raw(x, z, u, v) {
  const b = v - C, n = noise(x * 1.4, 5, z * 1.4) - .5; let h = floor(x, z, -1.41) + n * .05; h -= .16 * Math.exp(-(((b - 1.2) / 1.5) ** 2)) * sm(10.5, 7, u); // 河水冲出来的一道浅槽
  for (const [p, q, r] of BALLS) h += .10 * sm(r + .5, r, Math.hypot(u - p, b - q)); h += .05 * shelly(x, z, u, b) * noise(x * 8, 2, z * 8);
  for (const [p, q, a] of [[9.3, 3.75, .75], [10.2, -.95, .7], [14.05, 3.45, .8]]) h = lerp(h, -1.40, sm(a + .5, a, Math.hypot(u - p, b - q))); return h - .85 * sm(-5.3, -7, b);
}
const tint = (x, y, z, ny, lv, u, v) => {
  const a = fbm(x * .6 + 11, 1, z * .6), m = noise(x * 2.3, 3, z * 2.3), s = shelly(x, z, u, v - C); let c = mix([128, 118, 94], [98, 94, 76], sm(.34, .66, a)); c = mix(c, [150, 126, 78], sm(.56, .74, noise(x * 1.1 + 30, 2, z * 1.1)) * .55); c = mix(c, [84, 92, 62], sm(.60, .80, m) * .45);
  return mix(c, m > .5 ? [176, 170, 156] : [132, 128, 120], s * .62);
};
const grain = (o, x, z, u, v, y) => { const s = shelly(x, z, u, v - C); if (s < .2) { ripples(o, x, z, u); o.bx *= .55; o.bz *= .55; return; } o.bx = (noise(x * 14, 3, z * 14) - .5) * .8; o.bz = (noise(x * 14 + 40, 3, z * 14) - .5) * .8; o.su = o.sv = 1.05; o.along = 0; };
const stone = () => [120, 116, 108];
const lights = [{ p: [0, 0, 0], c: [4.6, 5.2, 4.6], r: 3.4, on: n => LAMP.on * (.40 + .9 * n) }, { p: [0, 0, 0], c: [6.4, 2.3, 3.0], r: 4.6, on: n => .22 + .85 * n }];

/* ---------- 牡蛎 ---------- */
// 一只：前头圆、后头尖，一圈圈的边。L 长，up 拱起多高
const COL = [[[136, 132, 122], [92, 88, 96]], [[158, 150, 132], [112, 104, 100]], [[112, 116, 102], [78, 82, 78]], [[176, 166, 150], [128, 108, 112]]];
export function oy(c, L, sp = Math.max(.008, L * .17), up = .22, col = COL[rnd() * 4 | 0]) {
  const S = rr(0, 9), n = Math.max(3, Math.round(.62 * L * L / sp / sp)), [A, B] = col; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n), a = i * 2.39996, R = 1 + .18 * Math.cos(a) + .07 * Math.sin(a * 3 + S) + .05 * Math.sin(a * 7 + S * 2), r = q * R * L, x = Math.sin(a) * r * .40, z = Math.cos(a) * r * .47, e = .3 * Math.sin(a * 5 + S) * q * q, w = Math.sin(q * 11 + S) > .1 ? 1 : 0, C = q > .88 ? [206, 198, 184] : w ? A : B, k = rr(.90, 1.08); c.push(x, up * L * (1 - q * q) + e * .06 * L, z, Math.sin(a) * q * .8, 1, Math.cos(a) * q * .8, 1, 0, 0, sp * 1.05, sp * 1.0, C[0] * k, C[1] * k, C[2] * k, 0, K.BODY, 0); }
}
// 一丛：好多只挤着，朝各个方向翘
export function clump(c, R, n, L0 = .055, L1 = .085) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + rr(-.4, .4), q = Math.sqrt((i + .5) / n), y = R * .62 * (1 - q * q); c.in(Math.cos(a) * R * q, y, Math.sin(a) * R * q, a + rr(-.8, .8), rr(-.2, .9) * q, rr(-.7, .7)); oy(c, rr(L0, L1)); c.out(); } }
const CEM = { c: [138, 132, 120], d: [104, 102, 96], grain: .16, f: 3, dirt: .3, moss: .3 }, HOLE = { c: [36, 40, 40], d: [28, 32, 32] }, IRON = { c: [118, 88, 64], d: [84, 66, 54], rust: .5 }, DARK = { c: [34, 38, 38], d: [46, 50, 48] }, WOOD = { c: [124, 106, 84], d: [86, 76, 64], grain: .16, f: 4 }, PVC = { c: [186, 186, 172], d: [138, 144, 128], grain: .1, moss: .35 }, ROP = { c: [150, 136, 98], d: [108, 100, 76] };
function ball(g, w, r) { // 礁球：空心的水泥球，上面几个洞，顶上长满牡蛎
  const H = [[.7, .42], [2.1, .25], [3.4, .5], [4.6, .3], [5.7, .15], [1.5, .72]]; g.in(0, r * .52, 0).ball(r, r * .82, r, 0, .030, (x, y, z) => { const a = Math.atan2(z, x); return H.some(([p, q]) => Math.hypot(((a - p + 9.4248) % 6.2832) - 3.1416, (y - q) * 1.7) < .30) || y > .93 ? HOLE : noise(x * 4 + 9, y * 4, z * 4) > .62 ? { c: [150, 104, 100], d: [122, 86, 86] } : CEM; }).out();
  for (let i = 0; i < 120 * r / .4; i++) { const a = i * 2.39996, y = rr(-.1, .92), a2 = a % 6.2832; if (H.some(([p, q]) => Math.hypot(((a2 - p + 9.4248) % 6.2832) - 3.1416, (y - q) * 1.7) < .33) || noise(Math.cos(a) * 2 + 4, y * 3, Math.sin(a) * 2) < .42) continue; const k = Math.sqrt(1 - y * y), x = Math.cos(a) * k, z = Math.sin(a) * k; g.in(x * r, r * .52 + y * r * .82, z * r, Math.atan2(x, z), Math.acos(Math.min(1, Math.max(-1, y))) * .8, 0).in(0, .004, 0, rr(0, 6), rr(-.4, .4), rr(-.3, .3)); oy(g, rr(.055, .09)); g.out().out(); }
}
const bag = c => c.ball(.27, .085, .155, 0, .021, (x, y, z) => { const n = noise(x * 9 + 3, y * 5, z * 6), d = Math.abs(((x * 7 + z * 4) % 1 + 1) % 1 - .5) > .43 || Math.abs(((x * 7 - z * 4) % 1 + 1) % 1 - .5) > .43; return d ? { c: [62, 82, 72], d: [48, 66, 60] } : n > .58 ? { c: [204, 196, 180], d: [168, 156, 146] } : n < .4 ? { c: [112, 106, 106], d: [88, 84, 88] } : { c: [160, 150, 134], d: [130, 122, 112] }; }); // 一袋壳：网眼里露出来的
/* ---------- 沉了的平底船 ---------- */
function barge(h, w) { // 局部 x 是船身，z 朝镜头
  const L = 1.45, W = .56, PL = { c: [92, 116, 112], d: [132, 108, 84], rust: .34, grain: .14, f: 2.4, moss: .25 }, RIM = { c: [196, 184, 156], d: [150, 130, 104], rust: .2, grain: .1 }, CAB = { c: [186, 174, 146], d: [146, 138, 118], grain: .12, f: 1.8, rust: .22, moss: .15 };
  h.in(0, .02, 0).box(L * 2, .05, W * 2, WOOD, .036).out(); for (const q of [-1, 1]) { h.in(0, .04, q * W).box(L * 2 + .1, .33, .05, PL, .034, '+').out(); h.in(0, .37, q * W).box(L * 2 + .16, .035, .09, RIM, .032).out(); } for (const e of [-1, 1]) { h.in(e * (L + .08), .06, 0, 0, 0, -e * .42).box(.05, .37, W * 2, PL, .034, '+').out(); h.in(e * (L + .21), .37, 0).box(.09, .035, W * 2 + .1, RIM, .032).out(); }
  for (let i = -3; i < 4; i++) h.in(i * .4, .07, 0).box(.045, .05, W * 1.96, WOOD, .032).out();
  // 船舱：窗子还亮着，顶上掀了一角
  h.in(-.82, .07, -.06); h.box(.94, .54, .80, CAB, .036, '+'); h.in(0, .54, .02, 0, .04, -.05).box(1.10, .035, .98, { c: [150, 74, 56], d: [116, 62, 50], rust: .3, moss: .2 }, .034, '+').out(); h.in(.12, .20, .408).box(.44, .26, .012, { c: [255, 208, 138], d: [246, 176, 100], k: K.GLOW, a: 1 }, .026).out(); for (const [x, y, a, b] of [[.12, .18, .50, .03], [.12, .45, .50, .03], [-.12, .19, .03, .28], [.36, .19, .03, .28], [.12, .20, .022, .26]]) h.in(x, y, .418).box(a, b, .022, RIM, .022).out(); h.in(-.31, .02, .406).box(.22, .47, .016, HOLE, .026).out(); h.out();
  // 甲板上立着一只牡蛎形状的霓虹：夜里一闪一闪
  for (const q of [-.17, .17]) h.seg([.16 + q, .06, -.12], [.16 + q, .34, -.12], .014, .013, IRON, .020, true); h.in(.16, .50, -.10, -.05); { const R = a => 1 + .22 * Math.cos(a + .5) + .06 * Math.sin(a * 3), P = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.2832; P.push([Math.cos(a) * .27 * R(a), Math.sin(a) * .17 * R(a), 0]); } h.tube(P, .0105, { c: [255, 124, 160], k: K.GLOW, a: 0 }, .015); const Q = []; for (let i = 0; i <= 14; i++) { const a = .3 + i / 14 * 2.6; Q.push([Math.cos(a) * .17, Math.sin(a) * .095 - .01, 0]); } h.tube(Q, .008, { c: [255, 150, 176], k: K.GLOW, a: 0 }, .014); h.in(.03, -.035, .012).ball(.036, .036, .02, { c: [255, 244, 226], k: K.GLOW, a: 2 }, .013).out(); h.in(0, -.18, -.02).box(.50, .022, .022, IRON, .018).out(); lights[1].p = h.world(0, -.02, .42).toArray(); } h.out();
  // 吊杆，和一筐没来得及放下去的壳
  h.seg([.62, .06, -.36], [.70, .64, -.32], .030, .024, IRON, .026, true).seg([.70, .61, -.32], [1.30, .66, .16], .022, .016, IRON, .024, true).cable([1.26, .65, .14], [1.26, .40, .14], 0, .006, DARK); h.in(1.26, .16, .14); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; h.seg([Math.cos(a) * .12, 0, Math.sin(a) * .12], [Math.cos(a) * .16, .24, Math.sin(a) * .16], .005, .005, DARK, .016, true); } for (const [y, r] of [[.01, .12], [.12, .14], [.24, .16]]) h.tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * 6.2832) * r, y, Math.sin(i / 12 * 6.2832) * r]), .008, DARK, .018); h.in(0, .13, 0); clump(h, .12, 26); h.out(); h.in(0, .05, 0).ball(.10, .07, .10, { c: [96, 92, 90], d: [122, 114, 106] }, .022).out().out();
  for (const [x, z, R, n] of [[.12, .26, .22, 34], [.72, .20, .20, 30], [.98, -.25, .16, 20]]) { h.in(x, .08, z); h.ball(R * .9, R * .5, R * .9, { c: [116, 110, 104], d: [92, 88, 88] }, .030); clump(h, R, n, .06, .10); h.out(); }
  h.in(1.02, .19, W + .034); digits(h, '27', .13, [206, 196, 170]); h.out();
}
function* build(g, h, w) {
  for (const [u, b, r] of BALLS) { at(g, u, C + b, -.03, rr(0, 6)); ball(g, w, r); g.out(); const [x, z] = XZ(u, C + b); SOLID.push({ x, z, r: r + .06 }); yield; }
  // 礁球旁边撒着的壳，和一溜壳袋子
  for (const [u, b, R, n] of [[9.95, -3.0, .16, 16], [10.0, -4.3, .14, 14], [8.7, -3.0, .15, 14], [12.0, -4.3, .14, 14], [16.9, -4.7, .18, 18], [17.6, -3.3, .15, 14], [11.6, 5.0, .16, 16], [16.8, 5.4, .16, 16]]) { at(h, u, C + b, -.01); clump(h, R, n); h.out(); }
  for (const [u, b, a, y] of [[8.25, -2.9, .08, 0], [8.35, -2.3, -.05, 0], [8.25, -1.7, .1, 0], [8.32, -1.1, -.08, 0], [8.22, -.5, .05, 0], [8.30, .1, .12, 0], [8.28, -2.0, .06, .13], [8.30, -1.4, -.1, .13], [8.27, -.8, .04, .13]]) { at(h, u, C + b, .06 + y, a, rr(-.08, .08), rr(-.06, .06)); bag(h); if (rnd() < .8) { h.in(rr(-.12, .12), .07, rr(-.03, .05)); clump(h, .09, 7); h.out(); } h.out(); } yield;
  /* 平底船 */
  at(h, HULL.u, C + HULL.b, -.05, HULL.yaw, -.05, .055); barge(h, w); h.out(); { const c = Math.cos(HULL.yaw), s = Math.sin(HULL.yaw); for (const t of [-1.35, -.8, -.25, .3, .85, 1.35]) { const [x, z] = XZ(HULL.u - t * s, C + HULL.b + t * c); SOLID.push({ x, z, r: .58 }); } } yield;
  /* 养殖架：两排管子，中间绷着绳，绳上一串串牡蛎垂下来 */
  for (const [u, b0, b1, n] of [[15.6, -5.0, -1.5, 5], [17.0, -5.4, -2.2, 4]]) {
    const P = Array.from({ length: n }, (_, i) => { const b = lerp(b0, b1, i / (n - 1)), [x, z] = XZ(u, C + b), y = height(x, z), t = rr(-.06, .06), top = [x + t, -.72 + rr(-.03, .04), z + t * .5]; h.seg([x, y - .1, z], top, .032, .030, PVC, .028, true); SOLID.push({ x, z, r: .08 }); return top; }); for (let i = 1; i < n; i++) h.cable(P[i - 1], P[i], .05, .011, ROP);
    for (let i = 1; i < n; i++) for (const t of [.3, .7]) { const x = lerp(P[i - 1][0], P[i][0], t), z = lerp(P[i - 1][2], P[i][2], t), y = lerp(P[i - 1][1], P[i][1], t) - .05, l = rr(.34, .50), [U, V] = [(x + z) * .70711, (x - z) * .70711 - C]; if (Math.hypot(U - ROPE.u, V - ROPE.b) < .36) continue; h.seg([x, y, z], [x, y - l, z], .008, .008, ROP, .018, true); for (let q = .07; q < l; q += .060) { h.in(x, y - q, z, rr(0, 6)); for (let k = 0; k < 4; k++) { h.in(0, 0, 0, k * 1.5708 + rr(-.4, .4)).in(0, 0, .018, rr(-.4, .4), 1.1 + rr(-.4, .4)); oy(h, rr(.055, .095)); h.out().out(); } h.out(); } } yield;
  }
  { const [x, z] = XZ(ROPE.u, C + ROPE.b); h.seg([x, ROPE.y0, z], [x, ROPE.y1, z], .013, .013, ROP, .010, true); for (const [y, n] of [[-1.34, 6], [-1.27, 7], [-1.20, 6], [-.80, 6]]) for (let k = 0; k < n; k++) { h.in(x, y + rr(-.03, .03), z, k * 6.2832 / n + rr(-.2, .2)).in(0, 0, .026, rr(-.4, .4), 1.1 + rr(-.3, .3)); oy(h, rr(.055, .080), .0085); h.out().out(); } } // 凑近看的那根绳
  /* 玻璃罩底下的木箱、玻璃箱的架子、灯柱 */
  { const [x, z] = XZ(JARS.u, C + 3.75); h.in(x, -1.42, z, YAW); h.box(1.24, .20, .44, WOOD, .030, '+'); for (const q of [-.6, 0, .6]) h.in(q, .01, .226).box(.05, .18, .02, { c: [96, 82, 66], d: [76, 66, 56] }, .024).out(); h.out(); SOLID.push({ x, z, r: .30 }); for (const q of [-.35, .35]) { const [X, Z] = XZ(JARS.u, C + 3.75 + q); SOLID.push({ x: X, z: Z, r: .26 }); } }
  { const T = PIPE, [x, z] = XZ(T.u, C + T.b), steel = { c: [142, 150, 142], d: [112, 118, 110], rust: .22, grain: .06, moss: .2 }; h.in(x, T.y, z, YAW); h.in(0, 0, -.09).box(T.w * 2, T.h, .012, { c: [66, 58, 48], d: [54, 48, 40], grain: .1 }, .022).out(); for (const q of [-1, 1]) for (const d of [.004, -.09]) h.in(q * T.w, -.05, d).box(.018, T.h + .30, .018, steel, .014).out(); for (const y of [-.014, T.h + .22]) for (const d of [.004, -.09]) h.in(0, y, d).box(T.w * 2 + .02, .014, .014, steel, .014).out(); h.out(); SOLID.push({ x, z, r: .28 }); for (const q of [-.3, .3]) { const [X, Z] = XZ(T.u, C + T.b + q); SOLID.push({ x: X, z: Z, r: .2 }); } }
  { const T = LAMP, [x, z] = XZ(T.u, C + T.b), y = height(x, z); h.seg([x, y - .1, z], [x, T.y - .05, z], .020, .018, IRON, .022, true); h.in(x, T.y, z, YAW + 1.0); h.box(.16, .13, .10, { c: [206, 164, 62], d: [160, 124, 58], rust: .2, edge: .3 }, .018); h.in(0, .065, .052, 0, Math.PI / 2).cyl(.062, .066, .03, DARK, .014, 0).out(); h.in(0, .145, 0).box(.10, .018, .03, DARK, .014).out(); lights[0].p = h.world(0, .10, .55).toArray(); h.out(); h.cable([x, T.y, z], [x - .5, y + .02, z - .9], .1, .008, DARK); SOLID.push({ x, z, r: .1 }); }
  /* 靠在船边的石板：下面住着意大利面虫 */
  at(h, SLAT.u, C + SLAT.b, .085, 0, -.16); for (let i = 0; i < 1300; i++) { const q = Math.sqrt((i + .5) / 1300), a = i * 2.39996, r = 1 + .10 * Math.sin(a * 3 + 2) + .06 * Math.sin(a * 5), x = Math.cos(a) * .52 * r * q, z = Math.sin(a) * .25 * r * q, e = q > .93, n = noise(x * 9 + 2, 3, z * 9), c = n > .66 ? [150, 108, 108] : n < .40 ? [92, 98, 76] : [128, 122, 108], k = (e ? .72 : 1) * rr(.92, 1.06); h.push(x, .045 * (1 - q ** 8) + (n - .5) * .02, z, (noise(x * 13, 3, z * 13) - .5) * .5 + Math.cos(a) * q ** 6, 1, (noise(x * 13, 9, z * 13) - .5) * .5 + Math.sin(a) * q ** 6, 1, 0, 0, .021, .020, c[0] * k, c[1] * k, c[2] * k, 0, K.HARD, 0); } for (let i = 0; i < 150; i++) for (let j = 0; j < 5; j++) { const a = (i + rr(0, .5)) / 150 * 6.2832, r = 1 + .10 * Math.sin(a * 3 + 2) + .06 * Math.sin(a * 5), k = rr(.60, .78) + .05 * j; h.push(Math.cos(a) * .52 * r, -.052 + j * .020, Math.sin(a) * .25 * r, Math.cos(a) * .6, .35, Math.sin(a), -Math.sin(a), 0, Math.cos(a), .026, .018, 126 * k, 118 * k, 104 * k, 0, K.HARD, 0); } h.in(-.16, .05, .02); clump(h, .09, 9); h.out(); h.out(); { const [x, z] = XZ(SLAT.u, C + SLAT.b); SOLID.push({ x, z, r: .24 }); } yield;
  // 泥里成对的洞口：底下住着胖客栈虫
  for (const [u, b, a, d] of [[11.4, .3, .4, .5], [14.6, .9, 1.3, .6], [16.4, 1.6, -.3, .7], [15.4, -.4, .9, .45], [17.6, .3, .2, .6], [16.8, 3.9, 1.7, .5], [12.2, -.4, 2.2, .55], [9.6, 1.5, .6, .5]]) for (const q of [-1, 1]) { at(h, u + q * d * .5 * Math.sin(a), C + b + q * d * .5 * Math.cos(a)); for (let i = 0; i < 70; i++) { const t = Math.sqrt((i + .5) / 70), A = i * 2.39996, r = .075 * t, H = t < .34, k = rr(.92, 1.08); h.push(Math.cos(A) * r, H ? .012 : .028 * Math.sin(Math.min(1, (1 - t) * 1.6) * 3.14 * .8), Math.sin(A) * r, Math.cos(A) * .5, .9, Math.sin(A) * .5, 1, 0, 0, .0125, .0115, (H ? 38 : 122) * k, (H ? 34 : 112) * k, (H ? 28 : 88) * k, 0, K.HARD, 0); } h.out(); }
  yield* eelgrass(w, [7.4, 19, C + 4.4, C + 7], 3000, 330, (x, z, y, u, v) => sm(4.6, 6.4, v - C + (noise(x * .9, 2, z * .9) - .5) * 2.4) * .8);
  yield* pebbles(h, [7, 19, C - 6.4, C + 7], 4200, 360, (x, z, y, u, v) => rnd() < .06 + .8 * shelly(x, z, u, v - C)); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 }, 640);
}
export default { id: 'oyster', name: '牡蛎滩', start: [14.0, .45], raw, tint, grain, stone, spots, lights, build, soft: [116, 106, 84] };
