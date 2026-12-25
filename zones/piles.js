// 桥桩下：栈桥外面塌掉的那一截，只剩两排桩子。桩子中间沉着一辆旧车，车灯没灭。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, rockAt, SOLID } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { pebbles } from '../growth.js';
import { at, piling, car, lantern } from '../props.js';
import { floor, sand, grain as ripples, reefy, turf, snow } from './sea.js';
import { PV } from './pier.js';

const C = V0 + ZW * 4.5; // 这块地正中间的 v
const spots = [
  { id: 'post', name: '长满东西的桩子', u: 10.6, v: PV + .72, ru: .4, rv: .6, rim: -.90, h: 1.45, el: .46, stand: [11.2, PV + 2.0] },
  { id: 'bottle', name: '车边的酒瓶', u: 14.3, v: C - 2.3, ru: .6, rv: .85, rim: -1.36, h: 1.45, el: .72, stand: [14.7, C - 1.0] },
  { id: 'nest2', name: '石板底下', u: 9.2, v: C - 3.6, ru: .6, rv: .85, rim: -1.32, h: 1.35, el: .52, stand: [8.2, C - 3.0] }
];
export const CAR = { u: 12.9, v: C - 3.0, y: -.25, yaw: -.52 };
// 蟾鱼住的石板：前面这条边垫高了
export const SLAB = { u: 9.02, v: C - 3.62 };
const gravel = (x, z) => sm(.44, .60, fbm(x * .6 + 60, 2, z * .6));
function raw(x, z, u, v) { return floor(x, z, -1.41) - .10 * sm(1.4, .5, Math.hypot((u - CAR.u) / .9, (v - CAR.v) / 1.7)) + .05 * gravel(x, z) * noise(x * 7, 2, z * 7) + .10 * sm(1.3, .2, Math.hypot((u - 16.4) / 2.2, (v - C - 4.4) / 1.8)); }
const tint = (x, y, z, ny, lv, u, v) => { const c = sand(x, y, z, u, [166, 158, 136], [126, 120, 104]), g = gravel(x, z); return mix(mix(c, [94, 96, 86], sm(.42, .66, fbm(x * .7 + 5, 1, z * .7)) * .5), mix([112, 104, 92], [70, 74, 78], noise(x * 9, 2, z * 9)), g * .7); };
const grain = (o, x, z, u, v, y) => { ripples(o, x, z, u); const g = gravel(x, z); if (g > .3) { o.bx = (noise(x * 12, 3, z * 12) - .5) * .7 * g; o.bz = (noise(x * 12 + 40, 3, z * 12) - .5) * .7 * g; o.su = o.sv = 1.05; o.along = 0; } };
const stone = (x, y, z, ny) => reefy([104, 104, 104], x, y, z, ny, .8);
const lights = [{ p: [0, 0, 0], c: [5.6, 4.4, 2.6], r: 3.6, on: n => .45 + .8 * n }, { p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 3.4, on: n => .3 + .8 * n }];
// 桩子：[第几对, 左右, 顶上多高]。没写的就是整根断掉了
export const POSTS = [[0, -1, 1.12], [0, 1, .95], [1, -1, .40], [1, 1, 1.10], [2, -1, 1.02], [2, 1, -.22], [3, -1, -.42], [3, 1, .72], [4, -1, .20], [5, -1, .55], [5, 1, -.60], [6, -1, -.85], [6, 1, .10], [7, 1, -.30], [8, -1, -.75]].map(([i, q, y]) => ({ u: 6.64 + i * 1.28, v: PV + q * .62, y, i, q }));
const log = { c: [104, 88, 70], d: [74, 64, 54], grain: .16, f: 3 }, iron = { c: [120, 92, 70], d: [84, 68, 58], rust: .5 }, dark = { c: [30, 34, 34], d: [42, 46, 44] };
function* build(g, h, w) {
  for (const p of POSTS) { const [x, z] = XZ(p.u, p.v); piling(h, x, z, height(x, z) - .12, p.y, p === POSTS[7] ? .095 : .082, [rr(-.05, .05), rr(-.05, .05)]); SOLID.push({ x, z, r: .11 }); yield; }
  // 还搭着的几根横梁、掉下来的梁和板子
  { const T = (a, b, y0, y1, r = .06) => { const [x, z] = XZ(a.u, a.v), [X, Z] = XZ(b.u, b.v); h.seg([x, y0, z], [X, y1, Z], r, r, log, .034, true); }; T(POSTS[0], POSTS[1], .84, .84); T(POSTS[0], POSTS[2], .98, .36); T(POSTS[1], POSTS[3], .92, .98); T(POSTS[4], POSTS[5], -.10, -.30); } yield;
  for (const [u, v, yaw, rx, L] of [[10.2, C - .7, .4, 1.50, 2.3], [14.9, C + 1.7, -1.1, 1.46, 2.0], [8.3, C + 2.9, 1.9, 1.52, 1.7], [16.2, C - .2, .9, 1.50, 1.6]]) { at(h, u, v, .06, yaw, rx).cyl(.075, .070, L, log, .032).out(); const c = Math.cos(yaw), s = Math.sin(yaw); for (const t of [.25, .5, .75]) { const [x, z] = XZ(u + c * L * t, v + s * L * t); SOLID.push({ x, z, r: .10 }); } yield; }
  { const plank = { c: [138, 120, 96], d: [98, 86, 72], grain: .16, f: 4 }; for (const [u, v, a, b] of [[7.6, C + .2, .5, .06], [7.9, C + .5, -.3, .10], [11.6, C + 1.9, 1.2, .05], [12.4, C + 1.5, .2, .08], [13.4, C + .8, .8, .04], [9.0, C + 1.2, 2.0, .06]]) at(h, u, v, .012, a, b, rr(-.05, .05)).box(1.35, .040, .15, plank, .032).out(); } yield;
  /* 旧车 */
  at(h, CAR.u, CAR.v, CAR.y, CAR.yaw, -.05, .07); const L = car(h); h.out(); lights[0].p = [(L[0][0] + L[1][0]) / 2, L[0][1] + .1, (L[0][2] + L[1][2]) / 2]; { const c = Math.cos(CAR.yaw), s = Math.sin(CAR.yaw); for (const t of [-1.15, -.6, 0, .6, 1.15]) for (const q of [-.32, .32]) { const [x, z] = XZ(CAR.u - t * s + q * c, CAR.v + t * c + q * s); SOLID.push({ x, z, r: .42 }); } } yield;
  // 倒在海底的路灯，灯泡还亮着；轮胎、旧蟹笼的铁圈
  { at(h, 14.6, C + 3.6, .05, 2.5, 1.50); h.cyl(.045, .034, 2.3, iron, .030).in(0, 2.28, 0).seg([0, 0, 0], [.30, .10, 0], .020, .016, iron, .022, true); lights[1].p = lantern(h, .32, .04, 0, 1.9, 2); h.out().out(); }
  for (const [u, v, a, r] of [[11.2, C + 4.2, .2, .1], [15.9, C - 4.6, 1.2, .5]]) { at(h, u, v, .07, a, r); const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * 6.2832; p.push([Math.cos(t) * .24, 0, Math.sin(t) * .24]); } h.tube(p, .085, dark, .030); h.out(); const [x, z] = XZ(u, v); SOLID.push({ x, z, r: .24 }); } yield;
  { const { u, v } = SLAB, r = (a, b) => 1 + .10 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5 + b), top = (a, q) => { const k = r(a, 0) * q; return [Math.cos(a) * .36 * k, Math.sin(a) * .54 * k]; }; at(h, u, v, .150, 0, -.10); for (const s of [1, -1]) for (let i = 0; i < 1500; i++) { const q = Math.sqrt((i + .5) / 1500), a = i * 2.39996, [z, x] = top(a, q), y = s * .038 + (noise(x * 7, 3, z * 7) - .5) * .022, W = h.world(x, y, z), c = reefy([112, 108, 102], W.x, W.y, W.z, s > 0 ? 1 : .2), k = s > 0 ? 1 : .6; h.push(x, y, z, (noise(x * 13, 3, z * 13) - .5) * .5, s, (noise(x * 13, 9, z * 13) - .5) * .5, 1, 0, 0, .0215, .0205, c[0] * k, c[1] * k, c[2] * k, 0, K.HARD, 0); } for (let i = 0; i < 150; i++) for (let j = 0; j < 4; j++) { const a = (i + rr(0, .5)) / 150 * 6.2832, [z, x] = top(a, 1.0), y = -.036 + (j + .5) / 4 * .072, W = h.world(x, y, z), c = reefy([112, 108, 102], W.x, W.y, W.z, .3), l = Math.hypot(x, z), k = rr(.76, .96); h.push(x, y, z, x / l, .15, z / l, -z / l, 0, x / l, .0200, .0125, c[0] * k, c[1] * k, c[2] * k, 0, K.HARD, 0); } h.out(); const [X, Z] = XZ(u, v); SOLID.push({ x: X, z: Z, r: .42 }); for (const [a, b, s] of [[.16, -.50, .085], [.18, .47, .090], [-.26, .05, .07]]) { const [x, z] = XZ(u + a, v + b); h.in(x, height(x, z) + s * .5, z, rr(0, 6)).ball(s * 1.05, s, s * .9, { c: [120, 112, 104], d: [164, 104, 112], f: 9 }, .018).out(); } } yield;
  for (const a of [[8.4, C - 5.1, .42, .28, .36, .05, 901], [17.3, C + 3.7, .56, .42, .5, .08, 907], [16.6, C + 5.4, .4, .28, .36, .05, 911], [7.8, C + 5.0, .34, .24, .3, .04, 917]]) { rockAt(g, ...a); yield; }
  yield* turf(w, [6.6, 19, C - 7, C + 7], 5000, 190, (x, z, y, u, v) => gravel(x, z) > .55 && Math.hypot((u - CAR.u) / 1.2, (v - CAR.v) / 2) > 1);
  yield* pebbles(h, [6.6, 19, C - 7, C + 7], 6000, 620, (x, z, y, u, v) => rnd() < .1 + gravel(x, z)); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 }, 600);
}
export default { id: 'piles', name: '桥桩下', start: [13.6, -.6], raw, tint, grain, stone, spots, lights, build, soft: [140, 132, 114] };
