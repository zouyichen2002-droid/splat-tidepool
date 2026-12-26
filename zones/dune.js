// 沙丘：风把沙滩上的沙吹到这里堆起来。迎风的一面缓，背风的一面陡，中间是一道刀口似的沙脊。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, UV, height, mix, lerp, SOLID } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, digits, sheet, wrack } from '../props.js';
import { bush, mat, flower, turf, fence } from '../land.js';

const C = V0 + ZW * 1.5; // 这块地正中间的 v
/* ---------- 地形：风从左边来，沿着岸往右吹 ---------- */
// 大沙丘的脊：u 处的脊在哪、有多高。脊的右边是滑落面，沙子能站住的最陡的坡
export const ridge = u => -2.9 + 4.9 * sm(-20.5, -12.6, u) + .42 * Math.sin(u * .75 + 1), top = u => lerp(4.0, 1.5, sm(-18.6, -12.2, u)) + .12 * Math.sin(u * 1.3), STEEP = .66;
const base = (u, b) => 1.42 + .12 * Math.sin(b * .8 + u * .5) + .55 * sm(-16.5, -20, u);
const gap = b => sm(.75, 1.7, Math.abs(b + .1)); // 前面那道沙堤上踩出来的一个口子
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .4 + 21, 3, z * .4) - .5, k = base(u, b) + n * .22; let h = lerp(k, 1.62 + n * .3, sm(-9.0, -7.6, u));
  const f = (u + 9.75 + .5 * Math.sin(b * .8 + 2)) / 1.12; h += (.95 + .5 * n) * Math.exp(-f * f) * gap(b); // 前面的沙堤，长着草
  const s = b - ridge(u) - n * .8, H = top(u) + n * .25; if (H > k) h = Math.max(h, s < 0 ? k + (H - k) * Math.pow(sm(-6.8, .12, s), 1.15) : H - STEEP * s);
  h += .30 * sm(1.5, .2, Math.hypot((u + 16.9) / 1.5, (b - 5.6) / 1.2)) + .34 * sm(1.3, .3, Math.hypot((u + 15.7) / .7, (b - 4.2) / 1.0)); // 掩体半埋在沙里
  for (const [pu, pb, r] of PITS) { const d = Math.hypot(u - pu, v - pb) / r; if (d < 1.5) h += r * (.62 * Math.min(1, d) - .62 + .10 * sm(1.5, 1, d) * sm(.75, 1, d)); }
  return h;
}
const spots = [
  { id: 'slip', name: '沙坡', u: -16.0, v: C + ridge(-16.0) + 1.0, ru: .7, rv: .75, dep: 0, rim: 2.42, h: 2.5, el: .70, stand: [-14.9, C + ridge(-16.0) + 2.5] },
  { id: 'mat', name: '沙马鞭草', u: -11.75, v: C + 3.3, ru: .55, rv: .75, dep: 0, rim: 1.52, h: 1.25, el: 1.0, stand: [-11.35, C + 2.25] },
  { id: 'lion', name: '沙漏一样的小坑', u: -14.15, v: C + 5.45, ru: .42, rv: .60, dep: 0, rim: 1.38, h: 1.0, el: 1.0, stand: [-13.4, C + 4.75] },
  { id: 'plank', name: '半埋的木板', u: -12.0, v: C - .55, ru: .38, rv: .65, dep: 0, rim: 1.50, h: 1.2, el: .95, stand: [-11.45, C + .55] },
  { id: 'cup', name: '月见草', u: -11.55, v: C - 3.1, ru: .45, rv: .65, dep: 0, rim: 1.36, h: 1.15, el: 1.0, stand: [-11.15, C - 2.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
export const PITS = [[-.16, -.30, .098], [.20, -.12, .070], [-.05, .08, .110], [.22, .28, .085], [-.22, .40, .078], [.02, -.56, .062]].map(([a, b, r]) => [P.lion.u + a, P.lion.v + b, r]);
export const NEST = { u: -12.9, v: C - 5.1 }; // 雪鸻的窝

/* ---------- 沙：风吹出来的细纹，和风的方向垂直 ---------- */
const rip = (x, z, u, v, y) => { const s = v - C - ridge(u), lee = s > -.1 && s < 3.4 && u < -12.8 && y > 1.55, k = lee ? 0 : sm(.30, .52, noise(x * .5 + 8, 1, z * .5)) * .9; return k < .02 ? [0, 0] : [k, (v + .9 * (fbm(x * .6, 5, z * .6) - .5) + .06 * noise(x * 2.2, 4, z * 2.2)) * 41]; };
const tint = (x, y, z, ny, lv, u, v) => {
  let c = mix([208, 186, 146], [184, 158, 118], sm(.34, .7, fbm(x * .45, 1, z * .45))); const [k, p] = rip(x, z, u, v, y); if (k) { const s = Math.sin(p); c = mix(c, s > 0 ? [226, 206, 166] : [146, 120, 88], Math.abs(s) * k * .34); }
  const s = v - C - ridge(u); if (s > 0 && s < 3.2 && u < -13 && y > 1.6) { const q = noise((v - C) * .7 + 3, 2, u * 5.5); c = mix(c, [222, 202, 164], .5); c = mix(c, [176, 150, 112], sm(.60, .74, q) * .30); } // 滑落面上一道道往下淌的印子
  return mix(c, [150, 136, 96], sm(.52, .68, fbm(x * .7 + 50, 2, z * .7)) * sm(1.9, 1.5, y) * .35);
};
const grain = (o, x, z, u, v, y) => { const [k, p] = rip(x, z, u, v, y), d = -Math.cos(p) * k * .30, q = noise(x * 6, 2, z * 6) - .5; o.bx = d * .707 + q * .08; o.bz = -d * .707 + q * .08; o.along = 2; o.su = 1.45; o.sv = 1.16; };
const lights = [{ p: [0, 0, 0], c: [5.6, 2.9, 1.0], r: 5.0, on: (n, t) => .05 + (.7 + .3 * Math.sin(t * 7) * Math.sin(t * 3.1)) * n }];
export const BUNK = { u: -16.6, v: C + 5.35, yaw: -.42 };

function bunker(h) {
  const con = { c: [150, 146, 134], d: [116, 114, 106], grain: .10, f: 1.3, moss: .16, edge: .12 }, dark = { c: [22, 24, 26], d: [30, 32, 34], grain: .05 }, iron = { c: [112, 82, 60], d: [82, 62, 52], rust: .62 }, bar = { c: [126, 78, 54], d: [90, 62, 50], rust: .5 };
  const { u, v, yaw } = BUNK; at(h, u, v, 0, yaw, .05, -.06); h.m.elements[13] = 1.32;
  // 弧形的正面，中间一道长长的射击口
  const W = 2.9, H = 1.42, cur = a => .34 * Math.cos((a - .5) * 2.5) - .1; sheet(h, 92, 46, (a, b) => [(a - .5) * W, b * H, .78 + cur(a)], (a, b) => { const e = Math.abs(a - .5), y = b * H; if (e < .37 && y > .80 && y < 1.06) return null; return [con, (e < .385 && y > .77 && y < 1.09) ? 1.18 : (y * 3.1 % 1 < .06 || a * 6 % 1 < .02) ? .72 : 1]; }, -1);
  h.in(0, .78, .62).box(W * .80, .02, .62, con, .04).in(0, .31, 0).box(W * .80, .02, .5, dark, .05, '+').out().out(); h.in(0, .74, .32).box(W * .80, .40, .02, dark, .05).out(); // 射击口里头是黑的
  sheet(h, 96, 58, (a, b) => [(a - .5) * (W + .26), H + .10 * Math.cos((a - .5) * 2.6) + .06 * Math.sin(b * 3.1), lerp(-1.05, .96 + cur(a), b)], (a, b) => noise(a * 7, b * 5, 8) > .84 ? null : [con, (a * 5 % 1 < .02) ? .7 : 1], -1); sheet(h, 96, 6, (a, b) => [(a - .5) * (W + .26), H - .16 + b * .18 + .10 * Math.cos((a - .5) * 2.6), .97 + cur(a)], con, -1);
  for (const q of [-1, 1]) sheet(h, 40, 34, (a, b) => [q * (W + .1) / 2, b * (H + .02), lerp(-1.0, .80 + cur(q > 0 ? 1 : 0), a)], (a, b) => [con, (b * H * 3.1 % 1 < .06) ? .72 : 1], q > 0 ? 1 : -1);
  // 露出来的钢筋、锈掉的通气管、天线、旧编号
  for (const [a, b, c] of [[-1.38, 1.44, .5], [-1.22, 1.46, .7], [-1.05, 1.47, .4]]) h.tube([[a, b, c], [a - .04, b + .18, c + .03], [a - .16, b + .30, c + .12]], .010, bar, .020); h.in(.55, H + .04, -.35).cyl(.09, .09, .30, iron, .026).in(0, .32, 0).cyl(.17, .05, .10, iron, .024).out().out(); h.in(1.05, H + .04, -.2).cyl(.012, .006, 1.35, dark, .022, 0).in(0, 1.36, 0).ball(.018, .018, .018, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .013).out().out();
  h.in(-1.05, .26, .90, -.33); digits(h, '15', .30, [204, 196, 176]); h.out(); h.in(.10, .86, .56).ball(.05, .05, .05, { c: [255, 178, 92], k: K.GLOW, a: 3 }, .016).out(); lights[0].p = h.world(.05, .96, 1.35).toArray(); h.out();
  for (const [a, b] of [[-1.2, .1], [-.6, .2], [0, .25], [.6, .2], [1.2, .1], [-1, -.6], [0, -.6], [1, -.6]]) { const du = b * Math.cos(yaw) - a * -Math.sin(yaw), dv = a * Math.cos(yaw) + b * Math.sin(yaw) * -1, [x, z] = XZ(u + du, v + dv); SOLID.push({ x, z, r: .46 }); }
}
function* build(g, h, w) {
  bunker(h); yield;
  yield* fence(h, [[-10.3, C - 6.3], [-9.9, C - 4.9], [-9.7, C - 3.5], [-9.9, C - 2.1]], .78, .11); yield* fence(h, [[-9.6, C + 2.0], [-10.0, C + 3.4], [-9.8, C + 4.8], [-9.3, C + 6.1]], .78, .11);
  // 口子里铺着一溜木板，好走
  { const plank = { c: [150, 130, 102], d: [110, 94, 76], grain: .16, f: 4 }, rope = { c: [150, 132, 96], d: [116, 100, 72] }; for (let u = -7.3; u > -11.0; u -= .27) { const v = C - .1 + .22 * Math.sin(u * 1.1); at(h, u + rr(-.02, .02), v, -.012, rr(-.08, .08), rr(-.04, .04), rr(-.03, .03)).box(.92, .032, .13, plank, .030).out(); } for (const q of [-.40, .40]) { const p = []; for (let u = -7.2; u > -11.1; u -= .4) { const [x, z] = XZ(u, C - .1 + .22 * Math.sin(u * 1.1) + q); p.push([x, height(x, z) + .026, z]); } h.tube(p, .010, rope, .024); } yield; }
  // 雪鸻的窝边上围了一圈绳子，立着块牌子
  { const post = { c: [150, 128, 96], d: [112, 94, 74], grain: .14, f: 4 }, rope = { c: [196, 176, 128], d: [150, 130, 92] }, T = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .4, [x, z] = XZ(NEST.u + Math.cos(a) * 1.15, NEST.v + Math.sin(a) * 1.35), y = height(x, z); h.in(x, y - .1, z, 0, rr(-.05, .05), rr(-.05, .05)).cyl(.022, .018, .62, post, .022, 2).out(); T.push([x, y + .44, z]); } for (let i = 0; i < 6; i++) if (i !== 1) h.cable(T[i], T[(i + 1) % 6], .07, .007, rope); at(h, NEST.u + 1.25, NEST.v + .65, 0, .1, -.06, .04); h.cyl(.024, .020, .74, post, .022, 2).in(0, .46, .028).box(.44, .30, .018, { c: [222, 214, 190], d: [196, 186, 160], grain: .05, edge: .1 }, .020).in(0, .06, .016); const ink = [66, 74, 70]; for (let i = 0; i < 60; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 60), X = Math.cos(a) * q * .062, Y = .10 + Math.sin(a) * q * .040; h.push(X - .02, Y, 0, 0, 0, 1, 1, 0, 0, .008, .008, ...ink, 0, K.HARD, 0); } for (let i = 0; i < 14; i++) { h.push(.052 + (i % 4) * .006, .128 + (i >> 2) * .007, 0, 0, 0, 1, 1, 0, 0, .006, .006, ...ink, 0, K.HARD, 0); h.push(-.03 + (i % 2) * .028, .055 - (i >> 1) * .007, 0, 0, 0, 1, 1, 0, 0, .004, .005, ...ink, 0, K.HARD, 0); } h.out().out().out(); yield; }
  // 冲上来又被风埋住的浮木、一截断桅、浮子
  { const old = { c: [168, 154, 130], d: [130, 118, 100], grain: .14, f: 5 }; for (const [u, b, l, y, r, t] of [[-13.0, 1.5, 1.5, .5, .075, .05], [-12.6, 2.1, .8, 1.9, .05, .1], [-13.6, -2.9, 1.1, -.4, .06, .07], [-8.3, 4.3, 1.3, .2, .08, .03]]) { const [x, z] = XZ(u, C + b), [dx, dz] = [Math.cos(y) * l / 2, Math.sin(y) * l / 2]; h.seg([x - dx, height(x - dx, z - dz) + r * .5, z - dz], [x + dx, height(x + dx, z + dz) + r * .5 + t, z + dz], r, r * .6, old, .028, true); } for (const [u, b, r] of [[-12.7, 1.0, .09], [-8.0, -4.6, .08]]) at(h, u, C + b, r * .4, rr(0, 3), .4).ball(r, r, r, { c: [214, 104, 48], d: [186, 88, 46], rust: .1 }, .018).out(); yield; }
  /* ---------- 长在沙上的 ---------- */
  const clear = (u, v, m = 1.5) => spots.some(p => p.id !== 'slip' && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m) || Math.hypot(u - NEST.u, v - NEST.v) < 1.3 || (Math.abs(v - C + .1) < .75 && u > -11.4) || Math.hypot((u - BUNK.u) / 1.3, (v - BUNK.v) / 1.7) < 1;
  yield* G.grass(w, [-11.0, -7.2, C - 7.4, C + 7.4], 9000, 330, (x, z, y, u, v) => !clear(u, v) && fbm(x * .8 + 9, 4, z * .8) > .57 - .16 * sm(1.7, 2.3, y), { L0: .30, L1: .58, n: 30, r: .12 });
  yield* G.grass(w, [-20.4, -13, C - 7.4, C + 7.4], 7000, 170, (x, z, y, u, v) => { const s = v - C - ridge(u); return !clear(u, v) && (s < -2.4 || s > 4.2 || u < -18.4) && fbm(x * .7 + 33, 4, z * .7) > .54 - .10 * sm(-17.5, -19, u); }, { L0: .26, L1: .52, n: 26, r: .11 });
  // 沙马鞭草：贴着沙长的一大片，叶子上粘满沙；蹲下看的那一丛由动物那边做
  for (const [u, b, R] of [[-12.6, 4.3, .55], [-10.9, 4.4, .40], [-13.6, 3.0, .48], [-14.2, -4.4, .5], [-8.2, 1.9, .42], [-8.6, -2.2, .5]]) { const [x, z] = XZ(u, C + b); mat(w, x, z, R, 900 * R / .5 | 0, .07, (t, q) => mix([88, 112, 66], [176, 158, 116], sm(.38, .6, q))); for (let i = 0; i < 16 * R; i++) { const a = rr(0, 6.28), q = Math.sqrt(rnd()) * R * .9, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; for (let j = 0; j < 7; j++) { const t = rr(0, 6.28), e = rr(0, .026); w.push(X + Math.cos(t) * e, height(X, Z) + .085 + rr(-.004, .012), Z + Math.sin(t) * e, Math.cos(t) * .4, .9, Math.sin(t) * .4, 1, 0, 0, .013, .011, rr(206, 232), rr(92, 118), rr(150, 178), 1, K.LEAF, .12); } } yield; }
  // 黄花的沙丘羽扇豆、低处的矮草
  for (const [u, b, r, H] of [[-13.4, 6.4, .55, .44], [-18.7, 3.2, .75, .6], [-19.4, -5.8, .9, .7], [-19.6, 5.2, .9, .72], [-11.6, 6.3, .5, .42], [-19.7, .4, .7, .55], [-17.6, -6.2, .6, .5]]) { const [x, z] = XZ(u, C + b), y = height(x, z); bush(w, x, y + H * .40, z, r, H, r * .92, 1500 * r * H + 220 | 0, .032, (t, q) => mix([82, 100, 62], q > .5 ? [150, 160, 108] : [116, 134, 82], sm(-.2, .7, t)), .2, -.4); for (let i = 0; i < 26 * r; i++) { const a = rr(0, 6.28), t = rr(.25, .95), q = Math.sqrt(1 - t * t); const X = x + Math.cos(a) * q * r * .95, Y = y + H * .4 + t * H * .96, Z = z + Math.sin(a) * q * r * .88; for (let j = 0; j < 6; j++) w.push(X + rr(-.008, .008), Y + j * .016, Z + rr(-.008, .008), Math.cos(a) * .5, .7, Math.sin(a) * .5, 1, 0, 0, .013, .011, rr(224, 240), rr(188, 206), rr(74, 96), 1, K.LEAF, .3); } SOLID.push({ x, z, r: r * .72 }); yield; }
  yield* turf(w, [-14.4, -10.8, C - 7, C + 7.2], 3200, 170, (x, z, y, u, v) => y < 1.66 && !clear(u, v, 1.3) && fbm(x * .9 + 60, 2, z * .9) > .5, { L: .10, n: 8, c0: [96, 104, 60], c1: [184, 170, 108] });
  yield* G.scatter([-13.8, -8, C - 7, C + 7], 900, 60, (x, z, y, u, v) => { if (y > 1.95 || clear(u, v, 1.2)) return 0; flower(w, x, z, rr(.05, .10), rnd() < .6 ? [236, 206, 84] : [226, 122, 170], .013, 4); return 1; });
  yield* G.pebbles(h, [-14, -8, C - 7, C + 7], 2600, 70, (x, z, y) => y < 1.7 && rnd() < .2);
}
export default { id: 'dune', name: '沙丘', start: [-10.6, .5], dry: 1, raw, tint, grain, spots, lights, build, soft: [186, 162, 124] };
