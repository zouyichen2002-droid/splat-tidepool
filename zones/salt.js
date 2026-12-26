// 老盐田：海水从右边提上来，一格一格往左晒，越晒越咸，颜色跟着换。中间那道堤上的铁轨正对着旧栈桥，当年晒好的盐就从那儿装船。
// 右下角那一格的堤已经挖开了，潮水又回来了，盐沼的草也跟着回来了。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, lerp, SOLID, deck, rockAt } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, lantern, digits, sheet } from '../props.js';
import { bush, turf } from '../land.js';

const C = V0 + ZW * 4.5; // 这块地正中间的 v
export const TOP = 1.06, RAIL = .6; // 堤顶多高；铁轨铺在哪道堤上
/* ---------- 一格一格的池子：u 的两头、b 的两头（b 是离正中多远）、池底、水面、水的颜色和浓度 ---------- */
export const PAN = {
  green: { u: [-16.35, -12.72], b: [1.06, 3.5], f: .48, y: .955, dye: [92, 142, 74, 150] },
  orange: { u: [-16.35, -12.72], b: [-4.75, .14], f: .56, y: .925, dye: [236, 116, 40, 215] },
  pink: { u: [-11.88, -8.62], b: [-1.98, .14], f: .64, y: .895, dye: [232, 92, 122, 225] },
  white: { u: [-11.88, -8.62], b: [-4.75, -2.52], f: .825, y: .855, dye: [246, 188, 196, 150] },
  open: { u: [-11.88, -8.62], b: [1.06, 3.5], f: .24 }
};
export const pan = (u, b) => u < -16.9 || u > -8.2 || b < -5.2 || b > 4 ? null : u < -12.3 ? b < RAIL ? PAN.orange : PAN.green : b < -2.25 ? PAN.white : b < RAIL ? PAN.pink : PAN.open;
export const PUMP = { top: [-13.70, C + 3.02, 1.92], end: [-15.05, C + 5.75, -.52] }; // 螺旋水车的轴：上头装风车，下头伸进海里
const spots = [
  { id: 'sluice', name: '闸门', u: -11.75, v: C - 1.0, ru: .5, rv: .6, dep: 0, rim: 1.02, h: 2.1, el: .74, stand: [-12.3, C - 2.0] },
  { id: 'crust', name: '结晶池', u: -9.4, v: C - 3.55, ru: .55, rv: .85, dep: 0, rim: .87, h: 1.35, el: .94, stand: [-9.15, C - 2.25] },
  { id: 'shrimp', name: '橙色的池子', u: -13.12, v: C - 3.4, ru: .5, rv: 1.0, dep: 0, rim: .94, h: 1.45, el: .90, stand: [-12.3, C - 4.45] },
  { id: 'pump', name: '螺旋水车', u: -13.5, v: C + 3.85, ru: .7, rv: .7, dep: 0, rim: 1.35, h: 3.3, el: .52, stand: [-15.35, C + 3.7] },
  { id: 'islet', name: '水中间的土堆', u: -13.62, v: C + 2.2, ru: .42, rv: .55, dep: 0, rim: 1.02, h: 1.4, el: .76, stand: [-12.35, C + 3.25] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
/* ---------- 闸门底下的水沟：[沿 u 还是沿 b, 中心 u, 中心 b, 半宽, 半长, 沟底] ---------- */
export const CUT = { rail: ['u', -14.6, RAIL, .17, .62, .60], main: ['b', -12.3, -1.0, .19, .60, .62], thin: ['u', -10.3, -2.25, .13, .42, .72] };
const creek = b => -10.3 + .62 * Math.sin((3.9 - b) * 1.5); // 挖开以后，潮水自己冲出来的小沟
const cell = (u, b) => { const S = .30, i0 = Math.floor(u / S), j0 = Math.floor(b / S), H = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }; let p = 9, q = 9; for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) { const d = Math.hypot((i + .5 + (H(i, j, 0) - .5) * .8) * S - u, (j + .5 + (H(i, j, 1) - .5) * .8) * S - b); if (d < p) { q = p; p = d; } else if (d < q) q = d; } return Math.min(1, (q - p) / .07); }; // 盐壳干了裂成一块块多边形，返回离裂缝多远
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .5 + 17, 3, z * .5) - .5, q = noise(x * 2.4, 8, z * 2.4) - .5, r = Math.abs(b - RAIL); let h = TOP + (n * .14 + q * .035) * sm(.25, .7, r);
  h += (.20 + n * .5) * sm(-17.0, -18.2, u) + .95 * sm(-5.2, -7.0, b) - .9 * sm(4.42, 5.4, b + q * .3 + .74 * sm(-16.3, -15.5, u) * sm(-13.2, -13.9, u)); // 里面是旱地，左边接着灯塔崖的坡，右边下到海里
  const p = pan(u, b); if (p) {
    const d = Math.min(u - p.u[0], p.u[1] - u, b - p.b[0], p.b[1] - b) + q * .14, wide = p === PAN.open ? .85 : p === PAN.white ? .26 : p === PAN.orange ? .32 : .46; let f = p.f + q * .03; if (p === PAN.orange) f = lerp(f, .858 + q * .01, sm(.84, .50, p.u[1] - u)); // 靠闸门这一边先是一截浅滩，蹲着看得见底
    if (p === PAN.white) f += .075 * (sm(.45, .72, fbm(u * .9 + 5, 2, b * .9)) - .35) + .022 * (1 - cell(u, b)) - .12 * sm(1.05, .55, Math.hypot((u - P.crust.u) / .60, (v - P.crust.v) / .95) + q * .5); if (p === PAN.open) f = lerp(f + n * .16, -.30 + .07 * (3.9 - b), sm(.52, .14, Math.abs(u - creek(b))));
    h = lerp(h, f, sm(0, wide, d));
  }
  { const e = Math.abs(u - creek(3.9)) + q * .3; h = lerp(h, Math.min(h, -.32), sm(.98, .42, e) * sm(2.6, 3.4, b)); } // 挖开的那个口子
  for (const k in CUT) { const [ax, a, c, w, l, y] = CUT[k], s = ax === 'u' ? Math.abs(u - a) : Math.abs(b - c), t = ax === 'u' ? Math.abs(b - c) : Math.abs(u - a); if (s < w + .1 && t < l + .1) h = lerp(h, Math.min(h, y), sm(w + .06, w - .03, s) * sm(l + .1, l - .06, t)); }
  { const e = Math.hypot((u - P.islet.u) / .95, (v - P.islet.v) / 1.15) + q * .22; h = Math.max(h, lerp(.40, 1.015 + q * .05, sm(.62, .24, e))); }
  return h;
}
const fill = (u, v) => pan(u, v - C)?.y ?? -9;
const dye = (u, v) => pan(u, v - C)?.dye || [0, 0, 0, 0];
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, p = pan(u, b), a = fbm(x * .9, 1, z * .9), m = noise(x * 3.2 + 3, 1, z * 3.2), s = noise(x * 9, y * 9, z * 9); let c = mix([152, 134, 106], [126, 112, 90], sm(.35, .65, a));
  if (u < -17) c = mix(c, [136, 126, 82], sm(-17, -18, u) * sm(.4, .6, a) * .7); if (b < -5) c = mix(c, [122, 122, 72], sm(-5, -6.2, b + (a - .5) * 1.4)); if (Math.abs(b - RAIL) < .5 && u < -7) c = mix(c, [118, 104, 92], .6); // 铁轨两边是压实的碎石
  if (p === PAN.open || (b > 2.6 && y < .7)) { const k = sm(.86, .60, y); c = mix(c, mix([100, 90, 70], [70, 66, 56], sm(.35, .65, m)), k); return mix(c, [96, 106, 60], sm(.5, .64, noise(x * 1.5 + 9, 2, z * 1.5)) * k * sm(-.1, .1, y) * .5); }
  if (p) {
    if (p === PAN.white && y < TOP - .10) { const e = cell(u, b); c = mix([236, 230, 218], [226, 202, 194], sm(.4, .65, a)); c = mix([252, 250, 244], c, sm(.0, .5, e)); return mix(mix(c, [206, 150, 146], sm(.02, .05, p.y - y) * .3), [150, 80, 98], sm(.03, .09, p.y - y) * .9); }
    const under = p === PAN.green ? [86, 92, 58] : p === PAN.orange ? [128, 74, 40] : [158, 84, 92]; c = mix(c, under, sm(p.y + .01, p.y - .10, y)); c = mix(c, [238, 232, 220], sm(.085, .02, Math.abs(y - p.y - .012) + (s - .5) * .05) * sm(.30, .52, m) * (p === PAN.green ? .45 : .92)); // 水边结的一圈盐
  }
  return c;
};
const grain = (o, x, z, u, v) => { const q = noise(x * 6, 2, z * 6) - .5, r = noise(x * 6 + 30, 2, z * 6) - .5, w = pan(u, v - C) === PAN.white; o.bx = q * (w ? .18 : .30); o.bz = r * (w ? .18 : .30); o.along = 1; o.su = w ? 1.12 : 1.38; o.sv = w ? 1.08 : 1.18; };
const lights = [{ p: [0, 0, 0], c: [6.0, 3.1, 1.15], r: 5.5, lamp: 1 }, { p: [0, 0, 0], c: [5.4, 3.0, 1.2], r: 4.6, lamp: 1 }];

const wood = { c: [148, 130, 106], d: [110, 98, 82], grain: .16, f: 4 }, post = { c: [104, 88, 70], d: [74, 64, 54], grain: .14, f: 4 }, iron = { c: [112, 86, 68], d: [80, 64, 56], rust: .5 }, rail = { c: [138, 92, 66], d: [104, 74, 58], rust: .5, edge: .3 }, salt = { c: [246, 242, 232], d: [220, 212, 204], grain: .08, f: 5 };
// 一堆盐：圆锥，顶上圆一点
const heap = (h, u, v, R, H, dy = -.02, sp = .03) => { const [x, z] = XZ(u, v), y = height(x, z) + dy, o = rr(0, 9); h.in(x, y, z); sheet(h, Math.round(6.283 * R * .7 / sp), Math.round(Math.hypot(R, H) / sp), (a, t) => { const an = a * 6.2832, k = R * (1 - t * .985) * (.90 + .20 * noise(Math.cos(an) * 1.6 + o, t * 2, Math.sin(an) * 1.6)); return [Math.cos(an) * k, H * Math.pow(t, 1.08) * (1 - .10 * sm(.8, 1, t)), Math.sin(an) * k]; }, (a, t) => [salt, .90 + .12 * noise(a * 40, t * 30, o)], -1); h.out(); };
// 闸门的木框：两根立柱、一道横梁。闸板和手轮会动，由动物那边做
const gate = (h, ax, u, b, w) => { const [x, z] = XZ(u, C + b); h.in(x, .60, z, YAW + (ax === 'u' ? Math.PI / 2 : 0)); for (const q of [-1, 1]) h.in(q * (w + .06), 0, 0).box(.08, 1.02, .09, post, .030).out(); h.in(0, .94, 0).box(w * 2 + .34, .07, .11, wood, .030).out(); for (const q of [-1, 1]) h.in(q * (w + .10), .10, 0).box(.10, .42, .50, wood, .034).out(); h.out(); for (const q of [-1, 1]) { const [X, Z] = ax === 'u' ? XZ(u + q * (w + .06), C + b) : XZ(u, C + b + q * (w + .06)); SOLID.push({ x: X, z: Z, r: .05 }); } };
function mill(h, u, b, H, yaw) { // 塌了半边的老风车：木架子和剩下的两片半叶子
  at(h, u, C + b, -.1, yaw); const S = .62, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = (i, y) => { const k = lerp(S, .16, y / H); return [q[i % 4][0] * k, y, q[i % 4][1] * k]; }; for (let i = 0; i < 4; i++) { h.seg(p(i, 0), p(i, H), .052, .046, post, .032, true); for (const [a, c] of [[.35, .95], [.95, 1.5]]) if (!(i === 1 && a > .5)) { h.seg(p(i, a), p(i + 1, c), .026, .026, post, .028, true); h.seg(p(i, c), p(i + 1, c), .034, .034, post, .030, true); } }
  h.in(0, H + .02, 0, .35).box(.30, .22, .52, wood, .032).in(0, .11, .40, 0, Math.PI / 2).cyl(.035, .035, .16, iron, .024).out(); h.in(0, .11, .44); for (const [a, L] of [[.5, 1.0], [2.07, 1.0], [3.64, .46], [5.21, .92]]) { h.in(0, 0, 0, 0, 0, a); h.in(L / 2, 0, 0).box(L, .045, .03, post, .028).out(); for (let i = 2; i < L / .12; i++) if (rnd() > .22) h.in(i * .12, .11 + rr(-.01, .01), .01, 0, 0, rr(-.06, .06)).box(.10, .24 - i * .008, .012, wood, .028).out(); h.out(); } h.out().out().out(); const [x, z] = XZ(u, C + b); SOLID.push({ x, z, r: .66 });
}
function* build(g, h, w) {
  for (const a of [[-8.9, C + 4.55, .30, .20, .26, .0, 701], [-11.9, C + 4.7, .34, .22, .28, -.02, 707], [-13.3, C + 4.95, .30, .22, .26, .0, 713], [-15.9, C + 4.75, .32, .24, .28, .0, 719], [-17.4, C + 4.6, .36, .26, .30, .02, 725]]) { rockAt(g, ...a); yield; }
  /* ---------- 铁轨：从棚子门口一直铺到岸边。闸门那儿架一座小木桥 ---------- */
  { const [x, z] = XZ(0, C + RAIL), y = TOP; h.in(x, y, z, YAW); for (let u = -17.9; u < -6.3; u += .30) { if (Math.abs(u + 14.6) < .30 || (u > -7.6 && rnd() < .4)) continue; h.in(rr(-.02, .02), -.025, u, rr(-.05, .05)).box(.60, .045, .10, post, .034).out(); } for (const q of [-.19, .19]) { h.in(q, .020, -12.45).box(.030, .040, 10.9, rail, .030).out(); h.in(q + rr(-.02, .02), .020, -6.55, rr(-.06, .06)).box(.030, .040, .72, rail, .030).out(); } for (const q of [-.40, -.24, -.08, .08, .24, .40]) h.in(q, -.055, -14.6).box(.145, .035, .74, wood, .032).out(); h.out(); deck([-14.98, C + RAIL], [-14.22, C + RAIL], .47, TOP + .0); yield; }
  // 一辆运盐的小车，停在盐堆跟前
  { const [x, z] = XZ(-17.15, C + RAIL); h.in(x, TOP + .06, z, YAW); for (const a of [-.24, .24]) { h.in(0, .085, a, 0, 0, Math.PI / 2).in(0, -.24, 0).cyl(.018, .018, .48, iron, .020, 0).out().out(); for (const q of [-.19, .19]) h.in(q, .085, a, 0, 0, Math.PI / 2).in(0, -.018, 0).cyl(.085, .085, .036, iron, .020).out().out(); } h.in(0, .14, 0).box(.46, .05, .80, post, .030).out(); for (const [a, b, W, D, ry, t] of [[-.25, 0, .03, .80, 0, .16], [.25, 0, .03, .80, 0, -.16], [0, -.40, .52, .03, 0, 0], [0, .40, .52, .03, 0, 0]]) h.in(a, .18, b, ry, 0, t).box(W, .30, D, wood, .030).out(); h.in(0, .40, 0); sheet(h, 26, 16, (a, t) => { const an = a * 6.2832, k = 1 - t; return [Math.cos(an) * .26 * k, .20 * t, Math.sin(an) * .38 * k]; }, (a, t) => [salt, 1], -1); h.out().out(); SOLID.push({ x, z, r: .36 }); yield; }
  /* ---------- 大盐堆、敞口的棚子 ---------- */
  heap(h, -18.35, C - 1.15, 1.22, 1.12); { const [x, z] = XZ(-18.35, C - 1.15); SOLID.push({ x, z, r: 1.02 }); } heap(h, -17.35, C - 2.25, .42, .34); yield;
  { const U = -18.5, B = -3.75, W = 2.2, D = 1.25, tin = { c: [150, 96, 66], d: [120, 104, 88], rust: .4, edge: .2 }; at(h, U, C + B, 0, .06); h.m.elements[13] = 1.24; for (const [a, b, H] of [[-W / 2, D / 2, 1.62], [0, D / 2, 1.62], [W / 2, D / 2, 1.62], [-W / 2, -D / 2, 1.30], [W / 2, -D / 2, 1.30]]) h.in(a, -.25, b).cyl(.046, .042, H + .25, post, .032, 0).out();
    for (const [a, b, L, H, q] of [[0, -D / 2, W, 1.28, 0], [-W / 2, 0, D, 1.38, Math.PI / 2], [W / 2, 0, D, 1.38, Math.PI / 2]]) for (let i = 0; i < L / .15; i++) if (rnd() > .07) h.in(a, 0, b, q).in(-L / 2 + (i + .5) * .15, 0, 0, 0, 0, rr(-.02, .02)).box(.138, H * rr(.92, 1.02), .022, wood, .036).out().out();
    sheet(h, 68, 48, (a, b) => [(a - .5) * (W + .4), 1.36 + .32 * b + .014 * Math.sin(a * 6.2832 * 14), (b - .5) * (D + .5)], (a, b) => noise(a * 7, b * 4, 2) > .80 ? null : [tin, .86 + .14 * Math.cos(a * 6.2832 * 14)], -1); h.in(-.56, 0, -.12).box(.62, .44, .40, wood, .034).out(); for (const [a, t] of [[.42, .16], [.60, -.10], [.80, .05]]) { h.seg([a, 0, -.30 + t], [a + t * .4, 1.12, -.50], .016, .016, post, .022, true); h.in(a, .02, -.30 + t, 0, .2).box(.17, .22, .018, iron, .026).out(); } // 三把盐铲
    h.in(-.62, .44, -.1); sheet(h, 20, 10, (a, t) => { const an = a * 6.2832; return [Math.cos(an) * .22 * (1 - t), .12 * t, Math.sin(an) * .15 * (1 - t)]; }, () => [salt, 1], -1); h.out(); lights[0].p = lantern(h, 0, 1.42, D / 2 + .10, 1.7, 1); h.out(); for (const a of [-.9, -.45, 0, .45, .9]) { const [x, z] = XZ(U - .4, C + B + a); SOLID.push({ x, z, r: .28 }); } { const [x, z] = XZ(U + .1, C + B - .55); SOLID.push({ x, z, r: .34 }); } yield; }
  mill(h, -18.5, 2.5, 1.95, .5); yield;
  /* ---------- 三道闸门 ---------- */
  gate(h, 'u', CUT.rail[1], CUT.rail[2] + .62, CUT.rail[3]); gate(h, 'b', CUT.main[1], CUT.main[2], CUT.main[3]); gate(h, 'u', CUT.thin[1], CUT.thin[2], CUT.thin[3]); yield;
  { const [x, z] = XZ(-12.3, C - 1.0); for (const q of [-.24, .24]) h.in(x, TOP - .02, z, YAW).in(0, 0, q * 1.35).box(.80, .036, .19, wood, .032).out().out(); deck([-12.3, C - 1.36], [-12.3, C - .64], .42, TOP + .02); }
  /* ---------- 螺旋水车：一根斜斜的木槽，下头泡在海里，上头架在两条腿上 ---------- */
  { const [a, b] = [PUMP.top, PUMP.end].map(([u, v, y]) => { const [x, z] = XZ(u, v); return [x, y, z]; }), L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), at3 = t => a.map((q, i) => lerp(q, b[i], t)), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = Math.asin((a[1] - b[1]) / L); h.in(...a, yaw, pitch); // 局部的 z 顺着轴往下
    const s0 = L * .30, s1 = L * .985, R = .215; sheet(h, 24, Math.round((s1 - s0) / .034), (q, t) => { const an = Math.PI * (1.02 + .96 * q); return [Math.cos(an) * R, Math.sin(an) * R, lerp(s0, s1, t)]; }, (q, t) => [wood, q * 7 % 1 < .13 ? .6 : 1], 1); sheet(h, 24, Math.round((s1 - s0) / .036), (q, t) => { const an = Math.PI * (1.02 + .96 * q); return [Math.cos(an) * (R + .03), Math.sin(an) * (R + .03), lerp(s0, s1, t)]; }, (q, t) => [post, q * 7 % 1 < .13 ? .6 : 1], -1);
    for (const t of [.32, .52, .74, .95]) { const p = []; for (let i = 0; i <= 10; i++) { const an = Math.PI * (1 + i / 10); p.push([Math.cos(an) * (R + .045), Math.sin(an) * (R + .045), L * t]); } h.tube(p, .018, iron, .024); } for (const q of [-1, 1]) h.in(q * (R + .02), .0, (s0 + s1) / 2).box(.05, .05, s1 - s0, post, .034).out(); h.out();
    const leg = (t, sp, dy = -.05) => { const p = at3(t), [du, dv] = [Math.cos(yaw), -Math.sin(yaw)]; for (const q of [-1, 1]) { const X = p[0] + du * q * sp, Z = p[2] + dv * q * sp, y = height(X, Z) - .12; h.seg([X, y, Z], [p[0] + du * q * .07, p[1] + dy, p[2] + dv * q * .07], .042, .036, post, .032, true); } }; leg(.09, .50); leg(.30, .34, -.24); leg(.62, .30, -.24); for (const t of [.09, .31, .6]) { const p = at3(t); SOLID.push({ x: p[0], z: p[2], r: t < .2 ? .30 : .26 }); }
    // 水从槽口出来，顺着一段木溜槽流进绿池子
    { const p = at3(.30), [x, z] = XZ(-14.32, C + 3.22); h.seg([p[0], p[1] - .19, p[2]], [x, 1.00, z], .20, .024, wood, .032); } yield; }
  { const [x, z] = XZ(-12.75, C + 4.05), y = height(x, z); h.in(x, y - .1, z, YAW).cyl(.036, .030, 1.30, post, .028, 2).seg([0, 1.24, 0], [-.22, 1.30, 0], .014, .012, iron, .02, true); lights[1].p = lantern(h, -.23, 1.22, 0, 1.6, 1); h.out(); SOLID.push({ x, z, r: .08 }); }
  /* ---------- 每格一块号牌；粉池边一排短木桩；晒好的盐扒成一小堆一小堆 ---------- */
  for (const [n, u, b, t] of [['1', -12.62, 1.25, 0], ['2', -12.60, -4.35, .03], ['3', -8.42, -1.55, -.04], ['4', -8.40, -2.75, .02], ['5', -8.42, 1.5, .16]]) { at(h, u, C + b, -.12, 0, 0, t); h.cyl(.026, .022, .62, post, .024, 2).in(0, .42, .030).box(.19, .19, .016, { c: [214, 206, 184], d: [176, 166, 144], rust: .16, edge: .2 }, .022).in(-.030, .035, .010); digits(h, n, .12, [66, 72, 74]); h.out().out().out(); }
  for (let u = -11.8; u < -8.6; u += .19) { if (Math.abs(u + 10.3) < .24) continue; const [x, z] = XZ(u, C - 2.02 + rr(-.015, .015)); h.in(x, .74, z, rr(0, 3), rr(-.05, .05), rr(-.05, .05)).cyl(.030, .026, rr(.33, .42), post, .026, 2).out(); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (i === 3 && j < 2) continue; heap(h, -11.45 + i * .46 + rr(-.05, .05), C - 4.35 + j * .52 + rr(-.05, .05), rr(.15, .19), rr(.15, .20), -.015, .024); if (j === 3) yield; }
  { const [x, z] = XZ(-11.0, C - 2.30), [a, b] = XZ(-9.85, C - 2.62); h.seg([x, 1.13, z], [a, .90, b], .016, .016, wood, .022, true); h.in(a, .87, b, YAW + .3).box(.42, .05, .07, wood, .026).out(); } // 搭在埂上的木耙
  /* ---------- 草木：堤边的盐角草，挖开的那一格里回来的盐沼 ---------- */
  const spot = (u, v, m = 1.15) => spots.some(p => Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m);
  yield* G.scatter([-17, -7.6, C - 5.4, C + 4.7], 16000, 520, (x, z, y, u, v) => {
    const b = v - C, p = pan(u, b), open = p === PAN.open; if (spot(u, v) || Math.abs(b - RAIL) < .55 || (open ? y < .10 || y > .62 : !p || p === PAN.white || y < p.y + .035 || y > TOP - .015) || noise(x * 1.3 + 7, 2, z * 1.3) < (open ? .34 : .50)) return 0; const q = fbm(x * .9 + 40, 4, z * .9), c = q > .55 ? [178, 66, 62] : q > .47 ? [172, 112, 64] : [102, 122, 64], T = rr(.86, 1.12), H = open ? rr(.09, .16) : rr(.05, .10);
    for (let k = 0; k < 20; k++) { const a = rr(0, 6.28), e = Math.sqrt(rnd()) * .10, X = x + Math.cos(a) * e, Z = z + Math.sin(a) * e, l = H * rr(.5, 1.1) * (1.15 - e / .10 * .5); for (let i = 0; i < 2; i++) { const f = (i + .5) / 2, s = T * rr(.8, 1.1) * (.62 + .5 * f); w.push(X + Math.cos(a) * l * f * .3, height(X, Z) + l * f, Z + Math.sin(a) * l * f * .3, Math.cos(a) * .4, .85, Math.sin(a) * .4, Math.cos(a) * .3, .95, Math.sin(a) * .3, l * .42, .0105, c[0] * s, c[1] * s, c[2] * s, 1, K.LEAF, f * l * 1.2); } } return 1;
  });
  yield* G.grass(w, [-11.6, -8.8, C + 1.2, C + 3.6], 1600, 46, (x, z, y, u, v) => y > .02 && y < .42 && Math.abs(u - creek(v - C)) > .34 && noise(x * 1.4 + 3, 5, z * 1.4) > .45, { L0: .32, L1: .54, n: 22, r: .11, c0: [80, 102, 46], c1: [176, 176, 92] });
  yield* turf(w, [-20.2, -17.0, C - 7, C + 4.6], 4200, 460, (x, z, y, u, v) => { const b = v - C; return fbm(x * .8 + 9, 3, z * .8) > .40 && Math.hypot(u + 18.35, b + 1.15) > 1.35 && !(Math.abs(b - RAIL) < .5 && u > -18) && !(Math.abs(b + 3.75) < 1.25 && u > -19.2 && u < -17.9) && 1 + noise(x, 3, z) * .5; }, { L: .16, n: 10, r: .07, c0: [96, 100, 56], c1: [190, 174, 108] });
  yield* turf(w, [-17, -7.2, C - 7, C - 5.0], 3000, 330, (x, z, y, u, v) => fbm(x * .8 + 9, 3, z * .8) > .36, { L: .12, n: 9, c0: [84, 98, 48], c1: [184, 176, 100] });
  // 堤肩上零零星星的矮草
  yield* turf(w, [-16.9, -7.4, C - 5.2, C + 4.4], 9000, 260, (x, z, y, u, v) => { const b = v - C; return y > TOP - .07 && y < TOP + .16 && Math.abs(b - RAIL) > .62 && !spot(u, v, 1.0) && noise(x * 1.7 + 3, 2, z * 1.7) > .52 && .7 + .6 * rnd(); }, { L: .095, n: 9, r: .06, c0: [104, 104, 58], c1: [196, 178, 112] });
  for (const [u, b, r, H] of [[-19.3, -5.8, .85, .62], [-19.7, -4.9, .7, .55], [-19.8, .6, .7, .5], [-19.6, 3.9, .75, .55], [-16.2, -6.2, .55, .42], [-9.6, -6.3, .5, .36]]) { const [x, z] = XZ(u, C + b), y = height(x, z); bush(w, x, y + H * .40, z, r, H, r * .9, 1450 * r * H + 220 | 0, .033, (t, q) => mix([62, 78, 48], q > .55 ? [150, 146, 92] : [104, 116, 66], sm(-.2, .7, t)), .2, -.4); SOLID.push({ x, z, r: r * .75 }); yield; }
}
export default { id: 'salt', name: '老盐田', start: [-10.6, .6], raw, tint, grain, spots, lights, build, fill, dye, soft: [120, 104, 82] };
