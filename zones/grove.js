// 柏树林：几棵被海风吹歪的老柏树，树底下一辆长了青苔的拖车，一汪从石头缝里渗出来的泉水。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, pool, mix, lerp, SOLID, rockAt, sandstone, stick } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, round, sheet, lantern, screen } from '../props.js';
import { bush, mat, flower, turf, limb, cypress } from '../land.js';
import { basin } from './beach.js';

const C = V0 + ZW * 2.5; // 这块地正中间的 v
const spots = [
  { id: 'spring', name: '泉水坑', u: -10.3, v: C + 2.9, ru: .62, rv: .95, dep: .30, rim: 2.0, h: 1.5, el: .92, stand: [-9.3, C + 1.7] },
  { id: 'log', name: '倒下的树', u: -11.7, v: C - 2.2, ru: .45, rv: 1.0, dep: 0, rim: 2.38, h: 1.05, el: .74, stand: [-11.0, C - 3.05] },
  { id: 'pellet', name: '老树根底下', u: -14.2, v: C + 1.7, ru: .40, rv: .6, dep: 0, rim: 2.22, h: 1.0, el: .92, stand: [-13.45, C + 2.45] },
  { id: 'cluster', name: '挂满枯叶的树枝', up: 1, u: -13.7, v: C - 4.6, ru: .5, rv: .75, dep: 0, rim: 3.38, h: 1.4, el: .44, stand: [-13.0, C - 3.5] },
  { id: 'acorn', name: '啄木鸟的电线杆', up: 1, u: -11.9, v: C + 5.3, ru: .4, rv: .4, dep: 0, rim: 3.12, h: 1.2, el: .42, stand: [-11.2, C + 4.45] },
  { id: 'drip', name: '滴水的树枝', up: 1, u: -13.0, v: C + .2, ru: .5, rv: .6, dep: 0, rim: 3.2, h: 1.7, el: .48, stand: [-12.3, C + 1.4] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .42 + 31, 3, z * .42) - .5, q = noise(x * 1.5, 8, z * 1.5) - .5; let h = 2.14 + n * .42 + q * .07 + .05 * Math.sin(b * .9);
  h += .85 * sm(-16.4, -19.4, u + n) + .22 * sm(4.5, 7, b); // 里面高一点，右边往海崖上去
  for (const [tu, tb, k] of ROOTS) h += k * .20 * sm(1.25, .3, Math.hypot(u - tu, b - tb)); // 树根把土拱起来
  h = basin(h, P.spring, x, z, u, v); if (u > -9.95 && u < -6.6) h = Math.min(h, lerp(h, lerp(1.98, 1.80, (u + 9.95) / 2.6), sm(.40, .14, Math.abs(b - 2.9 - .3 * Math.sin((u + 9.95) * 1.7))))); return h; // 溢出来的水往礁石那边流，冲出一道小沟
}
// 树在哪、多高、往哪边歪，伞盖一层层伸向哪里
const TREES = [
  [-15.9, -4.9, 3.9, [.5, .9], [[.60, .9, -.1, 1.15, 1.35], [.72, 1.7, .4, 1.0, 1.25], [.82, -.6, -.9, 1.1, 1.2], [.92, .4, .9, 1.35, 1.6], [1.0, -.3, .1, 1.05, 1.25]], .24],
  [-14.6, 1.5, 4.3, [-.3, 1.2], [[.58, 1.3, -1.3, .85, 1.05], [.70, -.8, .9, 1.1, 1.3], [.80, .8, 1.3, 1.2, 1.4], [.92, -.4, -.5, 1.4, 1.6], [1.02, .1, .6, 1.1, 1.3]], .27],
  [-17.9, -1.4, 4.4, [.2, .8], [[.62, .8, -.8, 1.2, 1.5], [.78, -.5, .9, 1.3, 1.5], [.92, .5, .2, 1.5, 1.7], [1.03, -.2, .5, 1.0, 1.3]], .24],
  [-17.4, 4.8, 4.2, [.3, .9], [[.60, .9, .5, 1.2, 1.4], [.76, -.4, -.9, 1.3, 1.5], [.90, .4, .8, 1.5, 1.7], [1.02, 0, 0, 1.0, 1.3]], .23],
  [-18.8, -6.0, 3.9, [.2, .9], [[.66, .6, .6, 1.2, 1.5], [.86, 0, -.4, 1.4, 1.6], [1.0, .1, .5, 1.0, 1.3]], .20],
  [-19.4, 1.8, 3.8, [.2, .7], [[.66, .5, -.6, 1.2, 1.5], [.88, 0, .5, 1.5, 1.8], [1.02, .1, 0, 1.0, 1.2]], .20]
], ROOTS = TREES.map(t => [t[0], t[1], 1]);
// 靠海那边的几棵被风压得抬不起头，只有一人高
const LOW = [[-9.0, -6.2, 1.25, [-.5, .7], [[.62, .3, -.5, .62, .72, .20], [.84, -.2, .3, .80, .95, .24], [1.0, -.5, .7, .62, .75, .22]]], [-10.6, 6.4, 1.5, [-.7, .4], [[.55, .4, .3, .62, .70, .20], [.80, -.3, -.2, .85, .95, .26], [1.0, -.7, .3, .66, .8, .24]]], [-13.2, -6.3, 1.7, [-.4, .8], [[.55, .5, -.3, .70, .8, .22], [.82, -.2, .3, .95, 1.1, .28], [1.02, -.3, .8, .7, .8, .24]]]];
export const POST = { u: P.acorn.u, v: P.acorn.v, r: .125, y0: 0, H: 2.55 }, LOG = { a: [-12.1, C - 3.7], b: [-11.55, C - .75], r: .235 }, VAN = { u: -16.6, v: C + 2.75 };
/* ---------- 地上：一层落下来的针叶，底下是沙土 ---------- */
const tint = (x, y, z, ny, lv, u, v) => {
  const a = fbm(x * .8, 1, z * .8), m = noise(x * 3.1, 2, z * 3.1); let c = mix([112, 94, 68], [94, 80, 60], sm(.3, .7, a)); c = mix(c, [130, 108, 78], sm(.50, .80, m) * .45); c = mix(c, [90, 98, 56], sm(.44, .60, fbm(x * .7 + 20, 3, z * .7)) * .8); c = mix(c, [158, 142, 104], sm(-8.8, -7.4, u + (m - .5)) * .7);
  const w = Math.hypot((u - P.spring.u) / P.spring.ru, (v - P.spring.v) / P.spring.rv); c = mix(c, [68, 84, 44], sm(2.0, 1.2, w) * .8); if (lv > -8 && y < lv) c = mix(c, mix([92, 82, 60], [60, 66, 44], sm(.4, .6, m)), .75); return c;
};
const grain = (o, x, z) => { const q = noise(x * 7, 2, z * 7) - .5, r = noise(x * 7 + 30, 2, z * 7) - .5; o.bx = q * .34; o.bz = r * .34; o.along = 1; o.su = 1.42; o.sv = 1.18; };
const stone = (x, y, z, ny) => { const [c] = sandstone(x, y, z, ny); return mix(mix(c, [118, 116, 106], .35), [84, 100, 52], sm(.45, .62, fbm(x * 1.6 + 7, y * 2, z * 1.6)) * sm(.5, .9, ny) * .85); };
const lights = [{ p: [0, 0, 0], c: [6.0, 3.3, 1.3], r: 5.0, on: n => .08 + 1.1 * n }, { p: [0, 0, 0], c: [5.6, 3.0, 1.2], r: 5.0, lamp: 1 }];

// 圆头圆脑的小拖车：半边长了青苔，窗里还亮着灯
function caravan(h, w) {
  const { u, v } = VAN, cream = { c: [206, 198, 172], d: [176, 166, 138], rust: .26, moss: .30, grain: .07, f: 1.4 }, teal = { c: [96, 142, 134], d: [124, 142, 120], rust: .28, moss: .22, grain: .07, f: 1.6 }, iron = { c: [120, 104, 88], d: [84, 72, 62], rust: .5 }, dark = { c: [30, 32, 34], d: [40, 42, 42] }, glow = { c: [255, 192, 112], k: K.GLOW, a: 3 }, trim = { c: [178, 172, 156], d: [140, 132, 118], rust: .3 };
  at(h, u, v, 0, .14); const L = 2.7, H = 1.42, D = 1.36; h.in(0, .34 + H / 2, 0);
  round(h, L / 2, H / 2, D / 2, .42, .40, (a, b) => { const A = a * 6.283, front = Math.sin(A) * -1 < -.55, X = Math.cos(A), y = b; if (front && y > .56 && y < .80 && Math.abs(X - .52) < .20) return null; return [y > .42 && y < .47 ? trim : y < .45 ? teal : cream, y > .47 && Math.abs((X * 6) % 1) < .03 ? .8 : 1]; }, .032); h.out();
  h.in(.72, .92, D / 2 - .03).box(.62, .36, .014, glow, .030).out(); for (const [x, y, a, b] of [[.72, .89, .70, .04], [.72, 1.28, .70, .04], [.38, .90, .04, .40], [1.06, .90, .04, .40], [.72, .90, .03, .38]]) h.in(x, y, D / 2 + .012).box(a, b, .03, trim, .026).out(); // 亮着的窗
  h.in(-.42, .34, D / 2 + .006).box(.56, 1.06, .03, teal, .032).in(.02, .62, .016).box(.32, .26, .012, glow, .028).out().in(.21, .48, .03).ball(.022, .022, .022, iron, .013).out().out(); h.in(-.42, .12, D / 2 + .20).box(.58, .05, .28, { c: [140, 122, 96], d: [102, 90, 74] }, .032).out();
  for (const q of [-1, 1]) h.in(-.05, .27, q * (D / 2 - .10), 0, Math.PI / 2).in(0, -.07, 0).cyl(.255, .255, .15, dark, .030).in(0, q > 0 ? .152 : -.004, 0).cyl(.12, .11, .012, iron, .022).out().out().out(); h.seg([L / 2 - .1, .34, 0], [L / 2 + .62, .24, 0], .04, .035, iron, .028, true); h.in(L / 2 + .58, -.02, 0).cyl(.05, .05, .28, iron, .026).out();
  h.in(-.85, .34 + H - .03, -.1).cyl(.05, .05, .30, iron, .024).in(0, .30, 0).cyl(.085, .03, .07, iron, .02).out().out(); h.in(.35, .34 + H - .02, 0).box(.42, .07, .36, trim, .030).out();
  // 门口支着的布棚子
  { const cl = [{ c: [206, 126, 84], d: [178, 106, 74], grain: .08 }, { c: [214, 206, 182], d: [188, 178, 152], grain: .08 }]; sheet(h, 58, 40, (a, b) => [-.98 + a * 1.36, 1.62 - b * .24 + .05 * Math.sin(a * 6.28 * 1.5) * b, D / 2 + .02 + b * 1.12], (a, b) => [cl[Math.floor(a * 7) % 2], 1], -1); for (const x of [-.94, .34]) h.seg([x, 0, D / 2 + 1.08], [x, 1.40, D / 2 + 1.10], .016, .014, iron, .024, true); }
  lights[0].p = h.world(.55, 1.12, D / 2 + .75).toArray(); lights[1].p = lantern(h, .30, 1.22, D / 2 + 1.02, 1.5, 1); const hook = h.world(-.94, 1.42, D / 2 + 1.10).toArray(); h.out();
  for (const [a, b] of [[-1.05, 0], [-.55, 0], [0, 0], [.55, 0], [1.05, 0]]) { const [x, z] = XZ(u + b - a * .14, v + a); SOLID.push({ x, z, r: .66 }); } return hook;
}
function* build(g, h, w) {
  for (const a of [[-9.6, C + 4.1, .50, .36, .42, .02, 501], [-10.9, C + 4.15, .42, .34, .36, .02, 507], [-11.4, C + 3.4, .34, .26, .30, .02, 513], [-8.3, C - 5.2, .52, .36, .44, .02, 519], [-7.9, C - 1.0, .40, .24, .34, .0, 525], [-8.4, C + 5.9, .46, .34, .40, .02, 531], [-9.5, C + 1.65, .26, .17, .24, .0, 537]]) { rockAt(g, ...a); yield; }
  const pines = []; for (const [u, b, H, lean, plates, r] of TREES) { pines.push(cypress(h, w, u, C + b, H, lean, plates, { r })); const [x, z] = XZ(u, C + b); SOLID.push({ x, z, r: r + .12 }); yield; }
  for (const [u, b, H, lean, plates] of LOW) { cypress(h, w, u, C + b, H, lean, plates, { r: .12, thick: 1.25 }); const [x, z] = XZ(u, C + b); SOLID.push({ x, z, r: .5 }); yield; }
  const hook = caravan(h, w); yield;
  /* ---------- 倒下的老树：长着青苔和一层层的菌子 ---------- */
  { const old = { c: [104, 90, 74], d: [74, 64, 54], grain: .16, f: 2.4, moss: .34 }, { a, b, r } = LOG, p = [0, .33, .67, 1].map(f => { const [x, z] = XZ(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); return [x, height(x, z) + r * .72, z]; }); limb(h, p, r * 1.12, r * .86, old, .034); for (const e of [0, 3]) { const q = p[e], s = e ? -1 : 1, [dx, dz] = [p[1][0] - p[0][0], p[1][2] - p[0][2]], l = Math.hypot(dx, dz) * s; for (let i = 0; i < 90; i++) { const t = i * 2.39996, e2 = Math.sqrt((i + .5) / 90) * r * (e ? .86 : 1.1), k = (Math.floor(e2 * 70) % 2 ? .80 : 1.05) * rr(.92, 1.06); h.push(q[0] - dz / l * Math.cos(t) * e2, q[1] + Math.sin(t) * e2, q[2] + dx / l * Math.cos(t) * e2, -dx / l, .1, -dz / l, 0, 1, 0, .026, .026, 152 * k, 122 * k, 86 * k, 0, K.HARD, 0); } }
    for (const [f, y, n, s] of [[.22, .55, 3, .075], [.36, .3, 2, .06], [.86, .5, 3, .07]]) for (let i = 0; i < n; i++) { const [x, z] = XZ(lerp(a[0], b[0], f) + r * .80, lerp(a[1], b[1], f) + i * .10), Y = height(x, z) + r * (y + .9) + i * .035; for (let j = 0; j < 60; j++) { const t = j / 60 * 3.1416 - .1, q = Math.sqrt(rnd()) * s, [ox, oz] = XZ(Math.sin(t) * q, Math.cos(t) * q), k = (q > s * .8 ? 1.12 : .82 + .25 * q / s) * rr(.94, 1.05); h.push(x + ox, Y + .006, z + oz, 0, 1, 0, 1, 0, 0, .015, .013, 182 * k, 144 * k, 98 * k, 0, K.BODY, 0); } }
    for (let i = 0; i <= 6; i++) { const f = i / 6, [x, z] = XZ(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); SOLID.push({ x, z, r: r + .06 }); } yield; }
  /* ---------- 啄木鸟的橡子仓：一根旧电线杆，钻满了一排排的小洞 ---------- */
  { const { u, v, r, H } = POST, [x, z] = XZ(u, v), y = POST.y0 = height(x, z), wood = [[128, 108, 86], [98, 82, 66]], sp = .021; for (let i = 0; i * sp < H; i++) { const t = i * sp, R = r * (1 - .10 * t / H), n = Math.round(6.283 * R / sp); for (let k = 0; k < n; k++) { const a = (k + rnd() * .4) / n * 6.283, q = noise(Math.cos(a) * 4, t * 1.1, Math.sin(a) * 4), j = (q > .56 ? .80 : 1.04) * rr(.92, 1.07) * (Math.round(a * 9) % 4 === 0 ? .84 : 1), C0 = wood[q > .5 ? 1 : 0], [nx, nz] = [Math.sin(a), Math.cos(a)]; h.push(x + nx * R, y + t, z + nz * R, nx, .02, nz, 0, 1, 0, sp * .92, sp * .86, C0[0] * j, C0[1] * j, C0[2] * j, 0, K.HARD, 0); } } h.in(x, y + H, z).cyl(r * .9, r * .82, .03, { c: [112, 96, 78] }, .022, 2).out(); h.in(x, y + H - .16, z, YAW).in(0, 0, .10).box(1.05, .085, .08, { c: [112, 94, 74], d: [84, 70, 58], grain: .16, f: 4 }, .030).out(); for (const q of [-1, 1]) h.in(q * .42, .085, .10).cyl(.022, .028, .08, { c: [150, 186, 178], d: [122, 160, 156] }, .015).out(); h.out(); SOLID.push({ x, z, r: r + .06 }); yield; }
  /* ---------- 树和拖车之间拉着的串灯，长桌、折叠椅、晾着的衣裳 ---------- */
  { const wire = { c: [36, 38, 38], d: [44, 46, 44] }, A = pines[1](.40), B = pines[0](.52), D = pines[3](.44), Q = [POST.u, POST.v], [px, pz] = XZ(...Q), E = [px, POST.y0 + POST.H - .1, pz]; for (const [a, b, sag, n] of [[hook, A, .22, 6], [A, B, .60, 12], [D, E, .55, 10]]) { h.cable(a, b, sag, .006, wire); for (let i = 1; i < n; i++) { const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[2], b[2], t), y = lerp(a[1], b[1], t) - Math.sin(t * 3.1416) * sag; h.in(x, y - .055, z).ball(.026, .034, .026, { c: i % 3 ? [255, 206, 126] : [255, 168, 96], k: K.GLOW, a: 1 }, .012).out(); } yield; } }
  { const wood = { c: [146, 126, 98], d: [108, 92, 74], grain: .16, f: 4, moss: .18 }, dark = { c: [44, 46, 46], d: [56, 56, 52] }, cloth = { c: [92, 118, 122], d: [78, 98, 104], grain: .08 }; at(h, -15.0, C + 4.75, 0, .5); h.in(0, .50, 0).box(1.0, .045, .52, wood, .032).out(); for (const [a, b] of [[-.42, .18], [.42, .18], [-.42, -.18], [.42, -.18]]) h.in(a, 0, b).box(.05, .50, .05, wood, .030).out(); h.in(-.22, .545, .02, .3).box(.30, .20, .16, { c: [178, 166, 138], d: [148, 138, 118], rust: .12, edge: .2 }, .018).in(0, .035, .083); screen(h, .22, .13); h.out().out(); h.in(.25, .545, .06).cyl(.032, .036, .075, { c: [206, 92, 60], d: [176, 78, 54] }, .014).out(); h.out(); const [tx, tz] = XZ(-15.0, C + 4.75); SOLID.push({ x: tx, z: tz, r: .46 });
    at(h, -14.0, C + 4.35, .0, -.6); for (const q of [-1, 1]) { h.seg([q * .20, 0, .18], [q * .20, .48, -.18], .012, .012, dark, .018, true); h.seg([q * .20, 0, -.18], [q * .20, .32, .18], .012, .012, dark, .018, true); } h.in(0, .29, 0).box(.40, .012, .32, cloth, .022).out().in(0, .35, -.16, 0, -.25).box(.40, .26, .012, cloth, .022).out().out(); yield; }
  /* ---------- 地上长的：矮草、蕨、野鸢尾、泉水边的水草 ---------- */
  const clear = (u, v, m = 1.4) => spots.some(p => !p.up && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m) || Math.hypot((u - VAN.u) / 1.0, (v - VAN.v) / 1.7) < 1;
  yield* turf(w, [-20.4, -7.2, C - 7.2, C + 7.2], 22000, 1750, (x, z, y, u, v) => !clear(u, v, 1.05) && fbm(x * .7 + 20, 3, z * .7) > .43 && pool(x, z) < -8 && .8 + .7 * noise(x * .9, 3, z * .9), { L: .13, n: 9, r: .06, c0: [66, 84, 42], c1: [150, 158, 84] });
  for (let i = 0; i < 46; i++) { const u = rr(-20, -8.2), v = C + rr(-7, 7); if (clear(u, v, 1.7) || Math.abs(v - C) < .8 && u > -13 || height(...XZ(u, v)) < 1.7) continue; const [x, z] = XZ(u, v), y = height(x, z), n = 7 + rnd() * 4 | 0, L0 = rr(.24, .42); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rr(-.2, .2), L = L0 * rr(.8, 1.15), S = 9, dx = Math.cos(a), dz = Math.sin(a); for (let s = 1; s < S; s++) { const f = s / S, X = x + dx * L * f, Z = z + dz * L * f, Y = y + L * (.95 * f - .85 * f * f) + .02, W = .042 * (1.15 - f), k = (.68 + .42 * f) * rr(.92, 1.08); for (const e of [-1, 1]) w.push(X - dz * W * e * .8, Y, Z + dx * W * e * .8, dx * .2, .95, dz * .2, -dz * e, .1, dx * e, W * .95, .0085, 76 * k, 114 * k, 52 * k, 1, K.LEAF, f * .25); } } if (i % 6 === 0) yield; } // 蕨
  yield* G.scatter([-13.5, -7.6, C - 6.5, C + 6.5], 1400, 60, (x, z, y, u, v) => { if (clear(u, v, 1.3) || y < 1.75) return 0; flower(w, x, z, rr(.12, .22), rnd() < .7 ? [122, 104, 190] : [232, 222, 178], .018, 5); return 1; });
  yield* G.grass(w, [-11.4, -9.0, C + 1.6, C + 4.3], 900, 26, (x, z, y, u, v) => { const d = Math.hypot((u - P.spring.u) / P.spring.ru, (v - P.spring.v) / P.spring.rv); return d > 1.02 && d < 1.6 && (u < P.spring.u - .2 || v > P.spring.v + .5); }, { L0: .22, L1: .42, n: 20, r: .07, c0: [54, 82, 40], c1: [124, 150, 74] });
  yield* G.pebbles(h, [-11.2, -9.3, C + 1.8, C + 4], 2600, 90, (x, z) => pool(x, z) > -8);
  // 林子后面密密的一排灌木
  for (const [u, b, r, H] of [[-20.0, -4.0, 1.1, .9], [-20.2, -.6, 1.1, 1.0], [-20.1, 3.7, 1.1, .9], [-19.7, 6.4, 1.0, .8], [-16.4, 6.7, .7, .55], [-13.6, -6.7, .7, .5]]) { const [x, z] = XZ(u, C + b), y = height(x, z); bush(w, x, y + H * .40, z, r, H, r * .9, 1400 * r * H + 240 | 0, .036, (t, q) => mix([40, 58, 38], q > .55 ? [104, 118, 66] : [70, 92, 52], sm(-.2, .7, t)), .2, -.4); SOLID.push({ x, z, r: r * .78 }); yield; }
}
export default { id: 'grove', name: '柏树林', dry: (u, v) => Math.hypot(u - P.spring.u, v - P.spring.v) > 1.6, start: [-9.4, -.3], raw, tint, grain, stone, spots, lights, build, soft: [96, 76, 54] };
