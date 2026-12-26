// 河口：小溪到这里积成一片潟湖，前面横着一道沙坝，把它和海隔开。沙坝能挖开，挖开了湖水就流走，人走开以后再慢慢补回来。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, profile, mix, lerp, SOLID, reshape, relevel } from '../coast.js';
import * as G from '../growth.js';
import { at, YAW, lantern, sheet, digits, wrack } from '../props.js';
import { boardwalk, turf } from '../land.js';
import { sand, grain as ripple } from './beach.js';
import { LAG, low } from './creek.js';

const C = -42; // 这块地正中间的 v
export const FULL = .46, EMPTY = -.12; // 潟湖满的时候、流干以后的水面
/* ---------- 地形：潟湖的盆、沙坝，和沙坝底下那道沟 ---------- */
export const mid = u => lerp(.87, -.5, sm(-7, -3.4, u)), half = profile([[-7, 2.3], [-5.6, 2.9], [-4, 3.35], [-1.5, 3.45], [.4, 3.2], [1.8, 2.7]]);
const deep = profile([[-7, .02], [-5.5, -.10], [-4, -.28], [-1.8, -.44], [-.2, -.32], [.8, .06], [1.7, .50]]);
const berm = profile([[.4, .30], [1.2, .50], [1.9, .74], [2.6, .90], [3.1, .86], [3.9, .50], [4.8, -.08], [5.6, -.62], [6.4, -1.05], [7, -1.4], [8.4, -2.1]]);
export const CUT = [-.5, 5.3, C + 1.3 - 1.25, C + 1.3 + 1.25], line = u => 1.3 + .10 * Math.sin(u * 1.4 + .6); // 沟在哪：这一片，和它的中线
const ditch = profile([[-.5, -.22], [2, -.25], [4.4, -.32], [5.3, -.55]]);
const spots = [
  { id: 'bar', name: '沙坝最低的地方', u: 2.15, v: C + 1.3, ru: 1.5, rv: .85, dep: 0, rim: .60, h: 3.5, el: .92, stand: [2.35, C + 2.95] },
  { id: 'wedge', name: '分层水柱', u: -2.18, v: C + .10, ru: .30, rv: .42, dep: 0, rim: .92, h: .92, el: .46, stand: [-2.5, C + 1.05] },
  { id: 'goby', name: '玻璃缸', u: -.62, v: C + 4.62, ru: .26, rv: .40, dep: 0, rim: 1.35, h: .60, el: .52, stand: [-1.0, C + 3.72] },
  { id: 'scale', name: '量鱼板', u: .92, v: C + 4.62, ru: .28, rv: .46, dep: 0, rim: 1.20, h: .66, el: 1.05, stand: [.6, C + 3.72] },
  { id: 'cake', name: '彩色的沙', u: .72, v: C - 2.62, ru: .40, rv: .55, dep: 0, rim: .54, h: .62, el: .62, stand: [1.0, C - 1.6], fine: 3 },
  { id: 'root', name: '根箱', u: -5.05, v: C + 3.02, ru: .28, rv: .42, dep: 0, rim: .62, h: .84, el: .48, stand: [-5.3, C + 4.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
const plate = (h, u, b, id, y, a, c) => { const p = P[id]; return lerp(h, y, sm(1.5, .8, Math.hypot((u - p.u) / a, (b + C - p.v) / c))); }; // 把一小块地方摊平
function shape(x, z, u, b) { // 沙坝没挖开的样子
  const n = fbm(x * .5 + 31, 3, z * .5) - .5, q = noise(x * 1.7, 8, z * 1.7) - .5, d = Math.abs(b - mid(u)) / half(u) + q * .14 + n * .16;
  let h = lerp(deep(u) + .06 * d * d, .84 + n * .26 + q * .05 + .16 * sm(1.25, 1.7, d), sm(.42, 1.14, d));
  const f = berm(u + n * .7 + .22 * Math.sin(b * .9)) + q * .05 - .26 * Math.exp(-(((b - 1.3) / .8) ** 2)) * sm(1.3, 2.1, u) * sm(4.2, 3.2, u); h = lerp(h, f, sm(.6, 1.9, u + n * .5));
  h = plate(h, u, b, 'cake', .53, .75, .95); h = plate(h, u, b, 'root', .42, .6, .7); h = plate(h, u, b, 'goby', .84, .9, .8); return plate(h, u, b, 'scale', .84, .9, .8);
}
function raw(x, z, u, v) { // 真的地面是挖开了的；堵在沟里的沙另外算（见 mold）
  const b = v - C, h = shape(x, z, u, b); if (u < CUT[0] || u > CUT[1]) return h; const k = Math.abs(b - line(u)) + (noise(x * 2.2, 5, z * 2.2) - .5) * .16; return lerp(Math.min(h, ditch(u)), h, sm(.34, 1.02, k));
}
/* ---------- 堵着沟的那道沙：e(u, b) 是这里被冲掉了几分，0 完好，1 冲光了 ---------- */
let bottom = null; export const top = (u, v) => { const [x, z] = XZ(u, v); return shape(x, z, u, v - C); };
export function mold(e) { const first = !bottom; bottom ||= []; reshape(CUT, (u, v, h, k) => { if (first) bottom[k] = [h, Math.max(h, top(u, v))]; const [a, b] = bottom[k]; return b - a < .004 ? a : lerp(b, a, e(u, v - C)); }); }
export const RUN = { on: 0 }; // 沟里有没有水在往外流
export const slope = u => Math.max(lerp(LAG.y, -.20, sm(.2, 4.4, u)), ditch(u) + .055);
const fill = (u, v) => { const b = v - C; if (b < -4.1 || b > 4.4) return -9; if (u > .2 && RUN.on && Math.abs(b - line(u)) < 1.1) return u < 5 ? Math.round(slope(u) * 60) / 60 : -9; if (u < -3) return Math.max(LAG.y, Math.abs(b - mid(u)) < half(u) * .8 ? low(u) : -9); return u < 2.3 ? LAG.y : -9; };

/* ---------- 颜色 ---------- */
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, a = fbm(x * .8 + 6, 1, z * .8), m = noise(x * 2.7, 2, z * 2.7), s = noise(x * 11, 4, z * 11), beach = sm(.5, 1.7, u + (m - .5) * .9), d = Math.abs(b - mid(u)) / half(u) + (m - .5) * .18;
  let g = mix([140, 122, 88], [118, 104, 76], sm(.35, .65, a)); g = mix(g, [104, 112, 62], sm(.44, .62, fbm(x * .7 + 20, 3, z * .7)) * sm(1.0, 1.25, d) * .85); g = mix(g, [168, 146, 106], sm(.6, .8, s) * .35);
  if (y < FULL + .05) { let w = mix([132, 118, 88], [108, 100, 76], sm(.3, .7, a)); w = mix(w, [96, 104, 62], sm(.50, .66, noise(x * 1.5 + 9, 3, z * 1.5)) * .7); w = mix(w, [84, 78, 64], sm(.0, -.4, y) * .5); w = mix(w, [170, 150, 114], sm(.70, .82, s) * .4); g = mix(g, w, sm(FULL + .05, FULL - .03, y)); }
  if (beach <= 0) return g; let c = sand(x, y, z, u); c = mix(c, [150, 126, 94], sm(.05, .0, Math.abs(y - .70 - (noise(x * 1.1, 8, z * 1.1) - .5) * .12)) * sm(2.4, 3.2, u) * .4); c = mix(c, [150, 134, 104], sm(FULL + .06, FULL - .06, y) * sm(2.4, 1.6, u) * .7); // 坝顶外侧那道潮线
  return mix(g, c, beach);
};
const grain = (o, x, z, u, v, y) => { if (u > .9) return ripple(o, x, z, u, v, y); const q = noise(x * 8, 2, z * 8) - .5, r = noise(x * 8 + 30, 2, z * 8) - .5; o.bx = q * .32; o.bz = r * .32; o.su = 1.42; o.sv = 1.08; o.along = q > 0 ? 1 : 2; };
const lights = [{ p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 5.2, lamp: 1 }, { p: [0, 0, 0], c: [6.4, 3.7, 1.6], r: 4.8, lamp: 1 }];

/* ---------- 水边的高草：一丛丛深绿的灯芯草，和香蒲 ---------- */
function tule(w, x, z, H, n, cat = 0) {
  const y0 = height(x, z), T = rr(.88, 1.1); for (let i = 0; i < n; i++) {
    const a = rr(0, 6.28), r = Math.sqrt(rnd()) * .15, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, l = H * rr(.72, 1.08), S = Math.round(l / .052), t = rr(.02, .20), dead = rnd() < .16; for (let j = 0; j < S; j++) { const f = (j + .5) / S, k = T * (.58 + .52 * f), q = t * f * f * l, C = dead ? [170, 146, 98] : [62 + 40 * f, 96 + 42 * f, 50 + 16 * f]; w.push(X + Math.cos(a) * q, y0 + f * l, Z + Math.sin(a) * q, 0, 1, 0, Math.cos(a) * t * f, 1, Math.sin(a) * t * f, l / S * .62, (cat ? .0105 : .0072) * (1 - .45 * f), C[0] * k, C[1] * k, C[2] * k, 1, K.GRASS, Math.min(.99, f * l)); }
    const e = [X + Math.cos(a) * t * l, y0 + l, Z + Math.sin(a) * t * l]; if (cat && i % 3 === 0) for (let j = 0; j < 5; j++) w.push(e[0], e[1] - .02 - j * .026, e[2], 0, 1, 0, 0, 1, 0, .020, .0135, 112, 74, 48, 1, K.GRASS, .95); else if (!cat && i % 2) w.push(e[0], e[1] - .03, e[2], .3, .8, .3, 1, .2, 0, .016, .013, 138, 104, 66, 1, K.LEAF, .95);
  }
}
const YEL = { c: [206, 150, 48], d: [164, 112, 46], rust: .26, grain: .08, f: 1.8 }, DARK = { c: [36, 40, 40], d: [50, 52, 50] }, IRON = { c: [110, 88, 68], d: [80, 66, 56], rust: .5 }, WOOD = { c: [142, 124, 100], d: [106, 94, 78], grain: .16, f: 4 }, CONC = { c: [150, 144, 132], d: [118, 114, 106], grain: .14, f: 2.4, dirt: .2 }, WHITE = { c: [214, 208, 188], d: [180, 172, 150], rust: .12, grain: .06 };
// 校车：侧面朝着镜头，车头栽在水里。窗子天黑了会亮，车顶长出了草
function bus(h, w) {
  const L = 1.62, W = .62, y0 = .24; h.in(-.1, y0, 0).box(L * 2, .56, W * 2, YEL, .036, '+').out(); for (const y of [.40, .66]) for (const q of [-1, 1]) h.in(-.1, y, q * (W + .006)).box(L * 2, .026, .012, DARK, .024).out();
  for (let i = 0; i <= 8; i++) for (const q of [-1, 1]) h.in(-.1 - L + .03 + i * (L * 2 - .06) / 8, y0 + .56, q * (W - .02)).box(.052, .40, .04, YEL, .026).out(); for (let i = 0; i < 8; i++) for (const q of [-1, 1]) { const x = -.1 - L + .03 + (i + .5) * (L * 2 - .06) / 8, lit = [1, 2, 5].includes(i); if (i === 6) continue; h.in(x, y0 + .57, q * (W - .05)).box((L * 2 - .06) / 8 - .05, .37, .012, lit && q > 0 ? { c: [255, 196, 112], d: [240, 168, 84], k: K.GLOW, a: 1 } : { c: [54, 70, 72], d: [78, 92, 90], grain: .1 }, .026).out(); if (lit && q > 0) h.in(x, y0 + .74, W - .035).box((L * 2 - .06) / 8 - .05, .012, .012, DARK, .02).out(); }
  sheet(h, 92, 34, (a, t) => { const A = Math.PI * t; return [-.1 - L + a * L * 2, y0 + .96 + Math.sin(A) * .20, Math.cos(A) * W]; }, (a, t) => [noise(a * 16, t * 5, 3) > .60 ? { c: [112, 118, 70], d: [92, 96, 62] } : YEL, Math.abs((a * 8) % 1 - .5) > .46 ? .7 : 1], -1); for (const e of [-1, 1]) h.in(-.1 + e * L, y0 + .5, 0).box(.03, .64, W * 1.96, YEL, .036).out();
  h.in(L + .22, y0, 0).box(.72, .46, W * 1.7, YEL, .036).in(.37, .08, 0).box(.03, .28, .7, DARK, .03).out(); for (const q of [-1, 1]) h.in(.375, .30, q * .40, 0, 0, -Math.PI / 2).cyl(.075, .075, .03, WHITE, .022).out(); h.in(.42, -.02, 0).box(.07, .11, W * 1.9, DARK, .03).out().out(); for (const x of [-1.05, L + .12]) for (const q of [-1, 1]) h.in(x, .22, q * (W - .03), 0, Math.PI / 2).in(0, -.06, 0).cyl(.235, .235, .13, { c: [44, 42, 42], d: [60, 56, 54], grain: .12 }, .032).in(0, .131, 0).cyl(.11, .11, .012, IRON, .026).out().out().out();
  h.in(-1.0, y0 + 1.15, .05, .1, -.05).box(.62, .025, .42, { c: [38, 54, 86], d: [28, 40, 64], seam: .11, grain: .05 }, .024).out(); h.in(-.2, y0 + 1.13, -.1).cyl(.10, .10, .14, IRON, .026).out(); for (let i = 0; i < 90; i++) { const x = rr(-.1, 1.3), z = rr(-.36, .36), y = y0 + .98 + .20 * Math.sqrt(1 - (z / W) ** 2), l = rr(.08, .22), a = rr(0, 6.28); w.in(...h.world(x, y, z).toArray()); for (let j = 0; j < 3; j++) w.push(Math.cos(a) * j * .012, l * (j + .5) / 3, Math.sin(a) * j * .012, 0, 1, 0, Math.cos(a) * .3, 1, Math.sin(a) * .3, l / 3 * .6, .010, 128 + j * 16, 140 + j * 12, 74, 1, K.GRASS, l * (j + .5) / 3); w.out(); }
  h.in(.42, y0 + .40, W + .05, 0, 0, .1).box(.05, .05, .1, IRON, .02).in(.12, -.06, .06).box(.20, .20, .016, { c: [178, 60, 48], d: [140, 56, 46], rust: .2 }, .022).out().out(); // 伸出来的停车牌
}
export const TANK = { u: -2.34, b: .10, y: .66, w: .27, h: .52 }, GLASS = { u: -.78, b: 4.62, y: 1.20, w: .31, h: .32 }, BOX = { u: -5.18, b: 3.02, y: .36, w: .28, h: .44 }; // 三个玻璃箱子：在哪、底有多高、半宽、高。里头的东西由动物那边画
function* build(g, h, w) {
  mold(() => 0); relevel(this); // 沟里先填上沙
  /* ---------- 校车、断桥 ---------- */
  at(h, -5.15, C - 2.55, -.26, .10, .05, -.10); bus(h, w); lights[1].p = h.world(-.3, .95, .9).toArray(); h.out(); for (const q of [-1.2, -.4, .4, 1.2]) { const [x, z] = XZ(-5.15 + .1 * q, C - 2.55 + q); SOLID.push({ x, z, r: .62 }); } yield;
  { const [x, z] = XZ(-2.75, C - 3.75); at(h, -2.75, C - 3.75, -.5, .06, 0, .03); h.cyl(.26, .24, 1.9, CONC, .036, 0).in(0, 1.86, 0).box(1.7, .26, .62, CONC, .038, '+').in(.15, .27, .02, .03, 0, .05).box(1.9, .15, 1.30, CONC, .040, '+').in(0, .16, .56).box(1.86, .18, .10, CONC, .034).out(); for (const [a, y, b] of [[.95, .05, -.5], [.95, .08, -.2], [.95, .04, .12], [.95, .09, .4], [-.95, .06, .3], [-.95, .04, -.2]]) h.seg([a, y, b], [a + Math.sign(a) * rr(.16, .34), y + rr(-.16, .08), b + rr(-.06, .06)], .012, .012, IRON, .020, true); h.out().out(); h.out(); SOLID.push({ x, z, r: .34 }); yield; }
  /* ---------- 伸进潟湖的木栈桥，头上立着水柱箱 ---------- */
  yield* boardwalk(h, [-2.95, C + 3.95], [-2.42, C - .42], .36, .70, .62, [9], .95);
  const steel = { c: [150, 158, 150], d: [120, 126, 118], rust: .18, grain: .06 }, on = T => { const [x, z] = XZ(T.u, C + T.b); return [x, T.y, z]; }, frame = (T, D, back) => { h.in(...on(T), YAW); h.in(0, 0, -D).box(T.w * 2, T.h, .012, back, .022).out(); for (const q of [-1, 1]) for (const d of [0, -D]) h.in(q * T.w, 0, d).box(.016, T.h + .02, .016, steel, .014).out(); for (const y of [-.012, T.h]) for (const d of [0, -D]) h.in(0, y, d).box(T.w * 2 + .02, .014, .014, steel, .014).out(); h.out(); };
  frame(TANK, .07, { c: [206, 214, 200], d: [190, 200, 188], grain: .04 }); { const T = TANK; h.in(...on(T), YAW); h.in(0, -.05, -.035).box(T.w * 2 + .06, .034, .13, WOOD, .026).out(); for (let i = 0; i <= 10; i++) h.in(-T.w - .012, i * .05, .010).box(i % 5 ? .016 : .030, .004, .004, DARK, .008).out(); for (const q of [-1, 1]) h.in(q * (T.w + .10), -.03, .02).box(.10, .02, .10, WOOD, .018).out(); h.out(); const [x, z] = XZ(T.u, C + T.b); SOLID.push({ x, z, r: .26 }); } { const [x, z] = XZ(-2.50, C + 1.30), y = .64; h.seg([x, y - .3, z], [x, y + 1.05, z], .034, .030, WOOD, .028, true).seg([x, y + 1.0, z], [x + .20, y + 1.0, z - .10], .016, .016, IRON, .020, true); h.in(x, 0, z); lights[0].p = lantern(h, .20, y + .92, -.10, 1.6, 1); h.out(); } yield;
  /* ---------- 工作台：玻璃缸、量鱼板、两只桶 ---------- */
  { const y0 = height(...XZ(.1, C + 4.6)); for (const [U, W, D] of [[-.78, 1.02, .52], [.92, 1.12, .60]]) { const [x, z] = XZ(U, C + 4.62), y = 1.16; h.in(x, y - .036, z, YAW).box(W, .034, D, WOOD, .030, '+'); for (const q of [-1, 1]) for (const d of [-1, 1]) h.seg([q * (W / 2 - .06), 0, d * (D / 2 - .06)], [q * (W / 2 - .02), y0 - y - .1, d * (D / 2 - .02)], .034, .034, WOOD, .028, true); h.out(); for (const q of [-.3, .3]) { const [X, Z] = XZ(U, C + 4.62 + q); SOLID.push({ x: X, z: Z, r: .30 }); } }
    frame(GLASS, .13, { c: [168, 186, 176], d: [150, 170, 162], grain: .05 }); { const [x, z] = XZ(.92, C + 4.62); h.in(x, 1.162, z, YAW); h.in(.02, 0, .02).box(.50, .014, .20, { c: [172, 168, 150], d: [150, 146, 130], grain: .05 }, .016); for (let i = 0; i <= 24; i++) h.in(-.23 + i * .02, .0150, -.085).box(.0026, .002, i % 5 ? .012 : .024, DARK, .007).out(); h.out(); for (const [q, c] of [[-.42, [96, 132, 142]], [.46, [178, 92, 62]]]) { h.in(q, 0, -.14); sheet(h, 40, 12, (a, t) => { const A = a * 6.2832, r = .088 + .022 * t; return [Math.cos(A) * r, t * .17, Math.sin(A) * r]; }, { c, d: c.map(v => v * .78), grain: .08, rust: .1 }, -1); for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 90) * .100; h.push(Math.cos(a) * r, .148, Math.sin(a) * r, 0, 1, 0, 1, 0, 0, .017, .015, 92, 122, 118, 0, K.HARD, 0); } h.out(); } h.out(); } yield; }
  /* ---------- 根箱：一块玻璃竖在水边的泥里，后面长着草 ---------- */
  frame(BOX, .04, { c: [38, 34, 32], d: [52, 46, 42], grain: .06 }); { const [x, z] = XZ(BOX.u, C + BOX.b); SOLID.push({ x, z, r: .26 }); h.in(x, BOX.y, z, YAW); for (const q of [-1, 1]) h.in(q * (BOX.w + .03), -.3, -.02).box(.03, .82, .04, WOOD, .024).out(); h.out(); }
  /* ---------- 沙坝上：漂流木、海草堆、一块歪了的公路牌 ---------- */
  for (const [u, b, a, L, r] of [[2.75, -2.7, .25, 1.9, .12], [3.05, -3.5, -.5, 1.2, .08], [2.55, 3.5, 1.9, 1.4, .10], [3.25, 4.2, .4, 1.0, .07], [2.9, -.75, 2.6, .8, .06], [-6.2, 4.9, 1.2, 1.3, .09]]) { at(h, u, C + b, r * .5, a, 0, rr(-.05, .05)); const o = rr(0, 9); sheet(h, Math.round(L / .040), Math.round(r * 6.3 / .034), (s, t) => { const A = t * 6.2832, R = r * (1 - .35 * s) * (1 + .10 * Math.sin(A * 5 + o)); return [(s - .5) * L, Math.sin(A) * R + .05 * Math.sin(s * 5 + o), Math.cos(A) * R]; }, (s, t) => [{ c: [168, 156, 138], d: [128, 118, 104], grain: .14, f: 5 }, noise(s * 8, t * 14, o) > .66 ? .66 : 1], 1); if (r > .09) h.seg([L * .2, .04, 0], [L * .34, .34, .08], .032, .014, { c: [160, 148, 130], d: [124, 114, 100] }, .030, true); h.out(); const [x, z] = XZ(u, C + b); if (r > .09) SOLID.push({ x, z, r: .3 }); } yield;
  for (const [u, b, R] of [[3.35, -2.1, .34], [3.4, 2.7, .30], [3.3, -4.0, .26], [3.45, .2, .22]]) { wrack(w, u, C + b, R, .07, 60); yield; }
  at(h, 3.0, C - 1.55, -.3, .35, .08, -.16); h.box(.05, 1.5, .05, IRON, .030).in(0, 1.12, .035).box(.44, .50, .018, { c: [52, 104, 78], d: [44, 86, 68], rust: .2, grain: .06 }, .026).in(0, .07, .012).box(.30, .34, .010, WHITE, .022).in(-.045, .06, .010); digits(h, '1', .22, [38, 74, 60]); h.out().out().out().out(); { const [x, z] = XZ(3.0, C - 1.55); SOLID.push({ x, z, r: .12 }); }
  // 晾在桩子上的拖网
  { const a = [-4.35, 5.0], b = [-3.5, 5.35], q = [a, b].map(([u, v]) => { const [x, z] = XZ(u, C + v), y = height(x, z) - .2; h.seg([x, y, z], [x, y + 1.35, z], .036, .030, WOOD, .030, true); SOLID.push({ x, z, r: .1 }); return [x, y + 1.3, z]; }); h.cable(q[0], q[1], .10, .008, DARK); for (let i = 0; i <= 14; i++) { const t = i / 14, X = lerp(q[0][0], q[1][0], t), Z = lerp(q[0][2], q[1][2], t), Y = lerp(q[0][1], q[1][1], t) - .10 * Math.sin(t * 3.14), l = .62 + .10 * Math.sin(i * 1.7); h.seg([X, Y, Z], [X + .03 * Math.sin(i), Y - l, Z + .04], .005, .005, { c: [128, 142, 128], d: [100, 114, 104] }, .022, true); if (i < 14) for (let j = 1; j < 7; j++) { const X2 = lerp(q[0][0], q[1][0], (i + 1) / 14), Z2 = lerp(q[0][2], q[1][2], (i + 1) / 14); h.seg([X, Y - j * .10, Z + .01], [X2, Y - j * .10 - .02 * Math.sin(i * 2 + j), Z2 + .01], .004, .004, { c: [128, 142, 128], d: [100, 114, 104] }, .024, true); } if (i % 2) h.in(X, Y, Z).ball(.024, .032, .024, { c: [206, 122, 66], d: [180, 96, 54] }, .014).out(); } yield; }
  /* ---------- 地上长的 ---------- */
  const D = (u, b) => Math.abs(b - mid(u)) / half(u), free = (u, b) => !spots.some(p => Math.hypot(u - p.stand[0], C + b - p.stand[1]) < .5 || Math.hypot(u - p.u, C + b - p.v) < .55) && Math.abs(u + 2.7) > .62;
  yield* G.scatter([-6.8, 1.2, C - 4.5, C + 4.2], 1500, 62, (x, z, y, u, v) => { const b = v - C; if (y > .52 || y < .10 || !free(u, b) || (b > 0 && u > -4.2) || noise(x * .9 + 4, 2, z * .9) < .40 || Math.hypot(u + 5.1, (b + 1.6) * .6) < 1.2 || (Math.abs(b - BOX.b) < .75 && u > -5.6 && u < -3.4)) return 0; tule(w, x, z, rr(.95, 1.45) * (b > 0 ? .72 : 1), 13 + rnd() * 9 | 0, rnd() < .22); return 1; });
  { const [x, z] = XZ(BOX.u - .10, C + BOX.b); for (const q of [-.14, 0, .13]) tule(w, x + q * .707, z - q * .707, .62, 9); }
  yield* turf(w, [-6.8, 1.6, C - 4.6, C + 5.6], 5200, 1500, (x, z, y, u, v) => y > .60 && D(u, v - C) > 1.12 && u < 1.7 && free(u, v - C) && noise(x * 1.1 + 2, 4, z * 1.1) > .42, { L: .13, n: 8, r: .06, c0: [84, 100, 52], c1: [166, 162, 96] });
  yield* G.scatter([1.4, 3.4, C - 4.6, C + 5.4], 900, 34, (x, z, y, u, v) => { if (y < .74 || !free(u, v - C) || noise(x * .8 + 9, 1, z * .8) < .5) return 0; for (let i = 0; i < 24; i++) { const a = rr(0, 6.28), l = rr(.22, .42), t = rr(.2, .6); for (let j = 0; j < 5; j++) { const f = (j + .5) / 5; w.push(x + Math.cos(a) * (t * f * f * l + .03), y + f * l, z + Math.sin(a) * (t * f * f * l + .03), 0, 1, 0, Math.cos(a) * t * f * 2, 1, Math.sin(a) * t * f * 2, l / 5 * .62, .0062, 150 + 50 * f, 156 + 32 * f, 92 + 26 * f, 1, K.GRASS, f * l); } } return 1; }); // 坝顶上的沙丘草
  yield* G.pebbles(h, [-7, -4.6, C - 1.6, C + 3.2], 1600, 210, (x, z, y) => y < .5); yield* G.pebbles(h, [2.8, 6.2, C - 4.4, C + 5.2], 900, 90, () => 1);
  for (let i = 0; i < 70; i++) { const u = rr(-7, -4.8), b = mid(u) + rr(-.7, .7) * half(u) * .7, [x, z] = XZ(u, C + b); w.push(x, FULL, z, 0, 1, 0, .707, 0, .707, rr(.04, .11), rr(.0026, .005), 180, 200, 198, 0, K.FLOW, rr(.25, .5)); }
}
export default { id: 'mouth', name: '河口', wade: .3, start: [2.7, -.35], raw, tint, grain, spots, lights, build, fill, soft: [150, 126, 92] };
