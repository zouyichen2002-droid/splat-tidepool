// 盐沼：潮水一天进来两回的草滩。一条弯弯曲曲的潮沟从左边的海里伸进来，退潮就只剩泥。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, lerp, SOLID, deck } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, dinghy, lantern, screen, wrack } from '../props.js';
import { bush, turf, boardwalk, fence } from '../land.js';
import { basin } from './beach.js';

const C = V0 + ZW * .5; // 这块地正中间的 v
export const PLAIN = .40; // 草滩的高度：平常露着，只有最高的几次潮水漫得上来
// 潮沟的中线（b 是离正中多远）、半宽和沟底。左边通着海，越往右越窄越浅
export const mid = b => -11.2 + 1.35 * Math.sin(b * .66 + .5) + .28 * Math.sin(b * 1.9 + 1), half = b => lerp(1.30, .40, sm(-7, 4.6, b)), bottom = b => lerp(-.72, .10, sm(-7.4, 4.6, b) * .75 + .25 * sm(-3, 4.8, b));
const arm = u => 2.0 + .8 * Math.sin(u * .85 + 1); // 往里面去的一条小岔沟
const spots = [
  { id: 'bank', name: '泥岸', u: mid(-3.3) + 1.2, v: C - 3.3, ru: .85, rv: 1.35, dep: 0, rim: -.18, h: 1.6, el: .92, stand: [mid(-3.3) + 2.2, C - 2.05] },
  { id: 'creek', name: '沟里的水坑', u: mid(.2), v: C + .2, ru: .48, rv: 1.05, dep: .26, rim: bottom(.2) + .05, h: 2.0, el: .92, stand: [mid(.2) + .45, C - 1.55] },
  { id: 'pickle', name: '盐角草丛', u: -8.75, v: C + 1.3, ru: .55, rv: .9, dep: 0, rim: .52, h: 1.7, el: .74, stand: [-8.45, C - .15] },
  { id: 'rail', name: '高草丛', u: mid(-1.2) - 1.75, v: C - 1.5, ru: .5, rv: .7, dep: 0, rim: .50, h: 1.25, el: .92, stand: [mid(-1.2) - 2.70, C - .9] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .5 + 11, 3, z * .5) - .5, q = noise(x * 1.7, 8, z * 1.7) - .5; let h = PLAIN + n * .14 + (noise(x * 3.1, 3, z * 3.1) - .5) * .05;
  h += 1.15 * sm(-17.0, -19.6, u + n * 1.6) + .30 * sm(-8.9, -7.4, u + n * 1.2); // 里面是旱地，靠岸那边是一道天然的堤
  const d = Math.abs(u - mid(b) + q * .30) / half(b), low = bottom(b) + .05 * Math.sin(b * 2.3) + q * .05; h = lerp(h, low, sm(1.42, .55, d) * sm(5.7, 4.3, b));
  if (u < mid(arm(u)) + .5) { const e = Math.abs(b - arm(u) + q * .24) / .42; h = lerp(h, lerp(.0, .30, sm(-12.5, -17, u)), sm(1.5, .5, e) * sm(-17.6, -16.2, u) * .92); }
  h += .05 * sm(.12, .0, Math.abs(d - 1.5)) * sm(5, 4, b); // 沟沿上淤起来的一道小堤
  { const p = P.bank, a = (u - p.u) / p.ru, e = Math.hypot(a, (v - p.v) / p.rv) + q * .3; h = lerp(h, -.20 + a * .19 + q * .05 + (noise(x * 2.6, 4, z * 2.6) - .5) * .05, sm(1.42, .92, e)); } // 弯道里侧淤出来的一片缓泥滩，招潮蟹在这儿打洞
  return basin(h, P.creek, x, z, u, v);
}
/* ---------- 泥和草皮 ---------- */
export const crk = (u, b) => sm(1.55, 1.05, Math.abs(u - mid(b)) / half(b)) * sm(5.7, 4.5, b); // 在沟里几分
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, a = fbm(x * .9, 1, z * .9), m = noise(x * 2.3 + 3, 1, z * 2.3); let c = mix([112, 104, 66], [92, 100, 58], sm(.35, .65, a)); c = mix(c, [148, 134, 88], sm(.7, 1.2, y) * .7);
  const k = Math.max(crk(u, b), sm(.34, .22, y)); c = mix(c, mix([98, 88, 70], [70, 66, 56], sm(.35, .65, m)), k); if (y < .1) c = mix(c, [104, 106, 62], sm(.50, .64, noise(x * 1.5 + 9, 2, z * 1.5)) * k * .45); // 泥面上一层薄薄的藻
  if (lv > -8 && y < lv) c = mix(c, [82, 88, 54], sm(.0, .2, lv - y) * .4); return c;
};
const grain = (o, x, z) => { const q = noise(x * 5, 2, z * 5) - .5, r = noise(x * 5 + 30, 2, z * 5) - .5; o.bx = q * .26; o.bz = r * .26; o.along = 1; o.su = 1.40; o.sv = 1.20; };
const lights = [{ p: [0, 0, 0], c: [5.8, 3.0, 1.1], r: 5.5, lamp: 1 }, { p: [0, 0, 0], c: [.4, 1.5, .9], r: 3.4, on: (n, t) => (.25 + n) * (t % 4 < 1.1 ? 1.3 : .1) }];
export const HIDE = { u: -16.1, v: C + 3.5, y: .92 }; // 观鸟棚的平台

function* build(g, h, w) {
  const wood = { c: [140, 122, 98], d: [104, 92, 76], grain: .16, f: 4 }, dark = { c: [58, 50, 44], d: [44, 40, 38], grain: .1 }, roof = { c: [96, 108, 102], d: [118, 112, 92], rust: .22, edge: .2 }, iron = { c: [104, 86, 68], d: [76, 64, 56], rust: .5 };
  /* ---------- 木板道和观鸟棚 ---------- */
  yield* boardwalk(h, [-7.1, C + 3.3], [HIDE.u + .9, C + 3.5], .42, .84, .92, [13, 29, 30]);
  { const { u, v, y } = HIDE; deck([u, v - 1.15], [u, v + 1.15], .95, y); at(h, u, v, 0); h.m.elements[13] = y; for (let i = 0; i < 14; i++) h.in(-1.15 + (i + .5) * .164, -.036, 0, rr(-.02, .02)).box(.150, .036, 1.9, wood, .034).out(); for (const [a, b] of [[-1.05, .82], [1.05, .82], [-1.05, -.82], [1.05, -.82]]) h.in(a, -.75, b).cyl(.052, .046, b > 0 ? 2.62 : 2.40, dark, .032, 2).out();
    // 三面矮墙，中间留一道长缝往外看；顶是旧铁皮
    for (const [a, b, L, q] of [[0, -.84, 2.1, 0], [-1.07, 0, 1.66, Math.PI / 2]]) h.in(a, 0, b, q).box(L, .92, .035, wood, .036).in(0, 1.22, 0).box(L, .34, .035, wood, .036).out().out();
    for (let i = 0; i < 62; i++) for (let j = 0; j < 56; j++) { const a = (i + .5) / 62, b = (j + .5) / 56, q = Math.cos(a * 6.283 * 17), l = Math.hypot(1, .13, q * .5); if (noise(a * 9, b * 7, 4) > .80) continue; h.put((a - .5) * 2.7, 1.62 + b * .26 + .014 * Math.sin(a * 6.283 * 17), (b - .5) * 2.36, -q * .5 / l, 1 / l, -.13 / l, 1, 0, 0, .046, .044, roof, 9, j < 1 || j > 54 ? .7 : 1); }
    h.in(-.55, 0, -.42).box(.62, .40, .30, dark, .034).out(); h.in(-.70, .92, -.66).box(.46, .34, .22, { c: [178, 166, 138], d: [148, 138, 118], rust: .12, edge: .2 }, .024).in(0, .05, .113); screen(h, .36, .22); h.out().out(); // 长凳，和一台还在画潮位的旧屏幕
    for (const q of [-.16, 0, .16]) h.seg([.62 + q, 0, .30 + Math.abs(q)], [.62, .96, .40], .014, .012, dark, .024, true); h.in(.62, .98, .40, .5, .12).box(.10, .09, .34, { c: [52, 60, 58] }, .020).in(0, .045, .20).ball(.05, .05, .03, { c: [92, 128, 134] }, .016).out().out(); // 三脚架上的望远镜
    lights[0].p = lantern(h, .10, 1.38, .52, 1.8, 1); h.out(); for (const [a, b] of [[-.55, -1.0], [-.05, -1.0], [.45, -1.0], [-.95, -.6], [-.95, .2], [-.95, .7]]) { const [X, Z] = XZ(u + a, v + b); SOLID.push({ x: X, z: Z, r: .20 }); } yield; }
  /* ---------- 搁在沟里的小船、当年的木桩、航标 ---------- */
  { const b = -4.9, [x, z] = XZ(mid(b) - .25, C + b); h.in(x, height(x, z) + .02, z, YAW + .55, .10, .17); dinghy(h, 1.95, .43, .40, { c: [88, 122, 112], d: [112, 108, 88], grain: .1, f: 3, moss: .34 }, { c: [122, 106, 84], d: [88, 78, 64], grain: .14, f: 4 }); h.out(); for (const q of [-.55, 0, .55]) { const [X, Z] = XZ(mid(b) - .25 - q * .5, C + b + q); SOLID.push({ x: X, z: Z, r: .38 }); } yield; }
  for (let i = 0; i < 9; i++) { const u = -13.4 + i * .62 + rr(-.08, .08), v = C - 6.15 + .16 * Math.sin(i * 1.7), [x, z] = XZ(u, v), y = height(x, z); h.in(x, y - .2, z, 0, rr(-.10, .10), rr(-.10, .10)).cyl(.062, .052, Math.max(.35, .62 - y) + rr(-.1, .25), { c: [92, 80, 66], d: [66, 60, 54], grain: .14, f: 4, moss: .24 }, .034, 2).out(); SOLID.push({ x, z, r: .1 }); }
  { const [x, z] = XZ(mid(-5.6) + 2.0, C - 5.7), y = height(x, z); h.in(x, y - .2, z, YAW, .03, -.07).cyl(.045, .036, 1.75, iron, .030, 2).in(0, 1.30, .045).box(.34, .34, .02, { c: [70, 118, 88], d: [92, 116, 92], rust: .3, edge: .3 }, .026).out().in(0, 1.78, 0).cyl(.05, .05, .10, iron, .020).in(0, .12, 0).ball(.040, .050, .040, { c: [92, 255, 158], k: K.GLOW, a: 1 }, .014).out(); lights[1].p = h.world(0, .14, 0).toArray(); h.out().out(); SOLID.push({ x, z, r: .12 }); yield; }
  yield* fence(h, [[-18.4, C - 6.2], [-18.1, C - 4.4], [-18.3, C - 2.6], [-18.0, C - .8], [-18.4, C + 1.0]], .92);
  for (const [u, b, r, k, n] of [[-8.4, -1.8, .26, .045, 70], [-17.2, -2.4, .30, .05, 80], [-8.2, 5.2, .24, .04, 50]]) { wrack(h, u, C + b, r, k, n); yield; }
  /* ---------- 草滩：矮的盐角草铺满高处，高的米草长在沟边 ---------- */
  const near = (u, v, id, k = 1) => Math.hypot((u - P[id].u) / P[id].ru, (v - P[id].v) / P[id].rv) < k, plank = (u, v) => Math.abs(v - C - 3.4) < .55 && u > -17.2 || Math.hypot(u - HIDE.u, v - HIDE.v) < 1.5, dry = (u, b) => Math.abs(u - mid(b)) / half(b) > 1.36 || b > 5.2;
  yield* G.scatter([-18.6, -7.6, C - 7, C + 7.4], 26000, 2100, (x, z, y, u, v) => {
    if (y < .30 || y > .78 || plank(u, v) || !dry(u, v - C)) return 0; const q = fbm(x * .8 + 40, 4, z * .8), bare = noise(x * 1.1 + 7, 2, z * 1.1); if (bare < .26 && !near(u, v, 'pickle', 1.2)) return 0; const c = q > .56 ? [172, 66, 60] : q > .50 ? [176, 108, 62] : q > .42 ? [128, 134, 62] : [94, 118, 62], T = rr(.86, 1.12), H = rr(.09, .17);
    for (let b = 0; b < 24; b++) { const a = rr(0, 6.28), e = Math.sqrt(rnd()) * .115, X = x + Math.cos(a) * e, Z = z + Math.sin(a) * e, k = T * rr(.8, 1.1), l = H * rr(.5, 1.1) * (1.15 - e / .115 * .5), t = rnd() < .5 ? 0 : 1; for (let i = 0; i < 2; i++) { const f = (i + .5) / 2, s = k * (.62 + .5 * f), d = t && f > .5 ? [c[0] * 1.08, c[1] * 1.12, c[2] * 1.05] : c; w.push(X + Math.cos(a) * l * f * .3, height(X, Z) + l * f, Z + Math.sin(a) * l * f * .3, Math.cos(a) * .4, .85, Math.sin(a) * .4, Math.cos(a) * .3, .95, Math.sin(a) * .3, l * .42, .0105, d[0] * s, d[1] * s, d[2] * s, 1, K.LEAF, f * l * 1.2); } } return 1;
  });
  yield* G.grass(w, [-16, -8, C - 7, C + 5], 9000, 250, (x, z, y, u, v) => { const b = v - C, d = Math.abs(u - mid(b)) / half(b); return d > 1.10 && d < (u < mid(b) ? 2.7 : 1.62) && y > .12 && y < .62 && !plank(u, v) && !near(u, v, 'bank', 1.35) && !(u > mid(b) && Math.abs(b - .25) < 1.0) && noise(x * 1.2 + 3, 5, z * 1.2) > (near(u, v, 'rail', 1.6) ? 0 : .40) && Math.hypot(u - P.rail.u, v - P.rail.v) > .30 && !(u > P.rail.u && u < P.rail.u + .75 && Math.abs(v - P.rail.v) < .42); }, { L0: .40, L1: .66, n: 24, r: .13, c0: [76, 98, 44], c1: [178, 176, 92] });
  // 菟丝子：橙色的细丝，乱糟糟地搭在盐角草上
  { const S = [[P.pickle.u, P.pickle.v + .25, .42, 150], [-13.9, C + 5.2, .34, 70], [-15.2, C - 4.4, .38, 80], [-9.6, C - 6.0, .3, 60]]; for (const [u, v, R, n] of S) { yield; for (let i = 0; i < n; i++) { const a = rr(0, 6.28), e = Math.sqrt(rnd()) * R; let U = u + Math.cos(a) * e, V = v + Math.sin(a) * e, d = rr(0, 6.28), y = rr(.10, .19); for (let q = 0; q < 9; q++) { d += rr(-.7, .7); U += Math.cos(d) * .022; V += Math.sin(d) * .022; y = Math.max(.05, y + rr(-.014, .012)); const [x, z] = XZ(U, V), k = rr(.86, 1.12), [tx, tz] = XZ(Math.cos(d), Math.sin(d)); w.push(x, height(x, z) + y, z, 0, 1, 0, tx, 0, tz, .015, .0038, 204 * k, 104 * k, 30 * k, 1, K.LEAF, .12); } } } }
  // 旱地上：长草和一排挡风的灌木
  yield* turf(w, [-20.2, -16.8, C - 7, C + 7.5], 5200, 620, (x, z, y) => y > .62 && .8 + y * .5, { L: .20, n: 10, r: .07, c0: [92, 98, 54], c1: [186, 172, 104] });
  yield* turf(w, [-8.4, -6.9, C - 7, C + 7], 1600, 150, (x, z, y, u, v) => y > .58 && !plank(u, v), { L: .14, n: 9, c0: [84, 98, 50], c1: [160, 156, 88] });
  for (const [u, b, r, H] of [[-19.1, -5.6, .85, .62], [-19.6, -3.9, 1.0, .8], [-19.0, -1.9, .7, .55], [-19.5, -.2, .95, .75], [-19.2, 1.7, .8, .66], [-19.6, 3.6, 1.05, .86], [-18.9, 5.4, .8, .62], [-19.6, 6.8, 1.0, .8], [-17.7, 6.3, .5, .4]]) { const [x, z] = XZ(u, C + b), y = height(x, z); bush(w, x, y + H * .42, z, r, H, r * .9, 1500 * r * H + 260 | 0, .034, (t, q) => mix([54, 70, 44], q > .55 ? [128, 134, 84] : [92, 106, 62], sm(-.2, .7, t)), .2, -.4); SOLID.push({ x, z, r: r * .8 }); yield; }
}
export default { id: 'marsh', name: '盐沼', wade: .3, start: [-8.0, 2.4], raw, tint, grain, spots, lights, build, soft: [92, 84, 66] };
