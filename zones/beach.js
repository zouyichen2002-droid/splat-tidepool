// 沉船滩：干净的沙，一道存着水的沙沟，一条搁浅的旧木船。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, profile, height, pool, mix, rockAt, sandstone, bands, SOLID, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { sheet, digits, lantern, wrack, at, YAW } from '../props.js';

const C = V0 + ZW * 1.5; // 这块地正中间的 v
/* ---------- 沙滩的起伏 ---------- */
const prof = profile([[-7.3, -1.6], [-6.7, .7], [-5.9, 1.24], [-5.0, 1.10], [-3.9, .93], [-3.0, .83], [-2.2, .67], [-1.2, .41], [-.2, .20], [.8, .05], [1.6, .02], [2.5, -.03], [3.3, -.28], [4.3, -.68], [5.5, -1.12], [7, -1.7]]);
// 浪边跟着潮水走：找到水刚好没过沙子的地方
export const edge = (sea, v) => { for (let u = 5.4; u > -5; u -= .04) if (height(...XZ(u, v)) > sea) return u; return -5; };
const follow = (p, sea) => { const u = edge(sea + .02, p.v); if (Math.abs(u - p.u) < .03) return; p.u = u; p.rim = sea + .05; p.stand[0] = u - 1.25; };
const spots = [
  { id: 'swash', name: '浪边', u: 3.9, v: C - 3.6, ru: .55, rv: 1.2, dep: 0, rim: -.55, h: 2.2, el: .80, stand: [2.6, C - 3.6], move: follow },
  { id: 'wrack', name: '海草堆', u: -2.15, v: C + 3.9, ru: .45, rv: .8, dep: 0, rim: .68, h: 1.9, el: .74, stand: [-3.35, C + 3.7] },
  { id: 'runnel', name: '沙沟', u: 1.35, v: C + 2.5, ru: .62, rv: 2.2, dep: .19, rim: .07, h: 2.5, el: .98, stand: [.05, C + 2.3] },
  { id: 'wreck', name: '船边的水坑', u: 1.12, v: C - 1.55, ru: .5, rv: 1.45, dep: .21, rim: .12, h: 2.2, el: .86, stand: [.5, C + .42] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
// 沙子围成的水坑，边是软的
export function basin(h, p, x, z, u, v) { const a = (u - p.u) / p.ru, b = (v - p.v) / p.rv, d = Math.hypot(a, b); if (d > 1.9) return h; const w = d + (noise(x * 1.3, 7, z * 1.3) - .5) * .34; h += (p.rim + .012 - h) * sm(1.75, 1.05, w); return h - p.dep * sm(1.0, .35, w); }
function raw(x, z, u, v) {
  const b = v - C, cusp = .30 * Math.sin(b * 1.25 + 1) * sm(-3, -1, u) + (fbm(x * .35, 3, z * .35) - .5) * 1.1; let h = prof(u + cusp);
  h += (fbm(x * .55 + 7, 2, z * .55) - .5) * .5 * sm(-3.4, -5.2, u) + (noise(x * .9, 6, z * .9) - .5) * .05;
  // 船压出来的坑，和船尾后面堆起来的沙
  const s = Math.hypot((u + .55) / 1.5, (b + 2.0) / 3.3); h -= .07 * sm(1.15, .7, s); h += .16 * sm(1, .2, Math.hypot((u + 1.75) / .8, (b + 2.6) / 2.2));
  h = basin(h, P.runnel, x, z, u, v); return basin(h, P.wreck, x, z, u, v);
}

/* ---------- 沙子的颜色和沙纹 ---------- */
// 沙纹只长在水常来常往的低处。相位和强弱两处要用，写成一个函数
export const rip = (x, z, u, y) => { const k = sm(.24, .10, y) * sm(-.95, -.6, y) * sm(.36, .56, noise(x * .55 + 4, 1, z * .55)); return k < .02 ? [0, 0] : [k, (u + .55 * (fbm(x * .8, 5, z * .8) - .5) + .05 * noise(x * 2.4, 4, z * 2.4)) * 38]; };
export const flat = (x, y, z, dry = [194, 170, 130], deep = [172, 147, 111]) => mix(dry, deep, sm(.34, .7, fbm(x * .45, 1, z * .45)) * .55 + sm(.5, -.4, y) * .3); // 没有沙纹时的颜色
export function sand(x, y, z, u, dry, deep) {
  let c = flat(x, y, z, dry, deep); const [k, p] = rip(x, z, u, y); if (k) { const s = Math.sin(p); c = mix(c, s > 0 ? [218, 196, 156] : [132, 109, 82], Math.abs(s) * k * .36); }
  return c;
}
export const grain = (o, x, z, u, v, y) => { const [k, p] = rip(x, z, u, y), d = -Math.cos(p) * k * .30, q = noise(x * 6, 2, z * 6) - .5; o.bx = d * .707 + q * .10; o.bz = d * .707 - q * .10; o.along = 1; o.su = 1.45; o.sv = 1.12; };
const tint = (x, y, z, ny, lv, u) => { let c = sand(x, y, z, u); const t = Math.abs(y - .64 - (noise(x * 1.1, 8, z * 1.1) - .5) * .12); if (t < .035) c = mix(c, [120, 98, 72], .35 * sm(.035, .01, t) * sm(.4, .6, noise(x * 3, 1, z * 3))); return c; };
const stone = (x, y, z, ny, lv) => { const [c, b] = sandstone(x, y, z, ny); return bands(c, x, y, z, ny, lv, b); };

/* ---------- 搁浅的木船。局部坐标：x 船尾到船头，y 朝上，z 朝镜头 ---------- */
const L = 5.7, hash = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
const beam = s => .98 * (.84 + .16 * sm(0, .4, s)) * (1 - Math.pow(clamp((s - .5) / .5), 2.4)), keel = s => .66 * Math.pow(clamp((s - .7) / .3), 2.1), sheer = s => 1.16 + .46 * Math.pow(clamp((s - .35) / .65), 2) + .16 * Math.pow(1 - s, 3);
const hull = (s, t, q) => { const k = keel(s), y = k + (sheer(s) - k) * t; return [(s - .5) * L + .38 * t * sm(.6, 1, s), y, q * beam(s) * Math.pow(Math.max(t, .0001), .40 + .5 * sm(.55, 1, s))]; };
const lights = [{ p: [0, 0, 0], c: [5.4, 2.7, .95], r: 5.5, lamp: 1 }, { p: [0, 0, 0], c: [.45, 1.1, 1.15], r: 2.6, on: n => .5 + .4 * n }];
export const TIMBER = { u: P.wreck.u + .02, v: P.wreck.v + .05, yaw: .13, y: .115, L: 1.75, r: .088 }; // 水坑里横着的旧木梁，船蛆住在里面
function ship(h) {
  const wood = { c: [122, 100, 76], d: [88, 72, 58], grain: .16, f: 3 }, inner = { c: [74, 58, 46], d: [54, 44, 38], grain: .14, f: 3 }, blue = { c: [46, 86, 100], d: [60, 100, 106], grain: .08, f: 2 }, red = { c: [142, 58, 44], d: [116, 50, 42], grain: .10, f: 2 }, white = { c: [206, 198, 178], d: [178, 166, 146], grain: .08, rust: .22, f: 2 }, iron = { c: [96, 78, 64], d: [72, 60, 54], rust: .5 }, roof = { c: [150, 74, 50], d: [118, 62, 46], rust: .3, edge: .2 }, dark = { c: [26, 32, 34], d: [34, 40, 42], grain: .05 };
  at(h, -.62, C - 2.0, -.44, -.17, .20, .055); const PL = 12;
  // 朝镜头这面有几块船板断了，长短不一
  const gone = (s, t, q) => q > 0 && t > .30 && t < .94 && (n => s > .37 + .11 * hash(n) && s < .66 - .15 * hash(n + 40))(Math.floor(t * PL));
  const paint = q => (s, t) => { if (gone(s, t, q)) return null; const f = t * PL % 1, x = (s - .5) * L, bare = noise(x * 2.2 + q * 9, t * 9, 4) * .6 + noise(x * 8, t * 16, q * 5) * .4; const M = bare > .60 ? wood : t > .90 ? white : t > .46 ? blue : red; return [M, (f < .13 ? .56 : 1) * (.92 + .12 * hash(Math.floor(t * PL) + q * 3))]; };
  for (const q of [-1, 1]) { sheet(h, 168, 48, (s, t) => hull(s, t, q), paint(q), q); sheet(h, 128, 30, (s, t) => { const p = hull(s, .12 + t * .88, q); p[2] -= q * .035; return p; }, (s, t) => gone(s, .12 + t * .88, q) ? null : [inner, (.12 + t * .88) * PL % 1 < .13 ? .6 : 1], -q); }
  sheet(h, 40, 36, (a, t) => { const p = hull(0, t, 1); return [p[0], p[1], p[2] * (a * 2 - 1)]; }, (a, t) => [t > .9 ? white : t > .46 ? blue : red, t * PL % 1 < .13 ? .56 : 1], 1); // 船尾板
  for (let i = 1; i < 17; i++) for (const q of [-1, 1]) { const s = i * .058, pts = []; for (let k = 0; k <= 7; k++) { const p = hull(s, .02 + k / 7 * (q > 0 && s > .4 && s < .62 ? 1.02 - .22 * hash(i) : .97), q); p[2] -= q * .07; pts.push(p); } h.tube(pts, .030, inner, .036); } // 肋骨
  for (const q of [-1, 1]) for (const [a, b] of q > 0 ? [[0, .40], [.60, 1]] : [[0, 1]]) { const pts = []; for (let k = 0; k <= 8; k++) pts.push(hull(lerp(a, b, k / 8), 1.0, q)); h.tube(pts, .038, white, .034); } // 舷边
  h.tube([hull(.985, 0, 1), hull(.99, .3, 1), hull(1, .7, 1), hull(1, 1.06, 1)], .045, wood, .034); h.tube([[-L * .5, .02, 0], [0, -.02, 0], [L * .3, .06, 0], hull(.93, 0, 1)], .05, wood, .04);
  // 甲板：中间塌了
  const dy = s => keel(s) + (sheer(s) - keel(s)) * .80; sheet(h, 150, 46, (s, r) => { const p = hull(s * .97, .80, 1); return [p[0], dy(s * .97), p[2] * .97 * (r * 2 - 1)]; }, (s, r) => { const n = Math.floor(r * 15), e = r * 15 % 1; return s > .335 + .07 * hash(n + 9) && s < .67 - .09 * hash(n + 77) || (hash(n + 5) > .86 && s < .33) ? null : [wood, e < .12 ? .5 : .85 + .22 * hash(n)]; }, -1);
  h.in((.70 - .5) * L, dy(.7), 0).box(.62, .12, .56, wood, .032).in(0, .12, 0).box(.70, .025, .64, iron, .032).out().out(); // 舱口
  // 驾驶室
  h.in((.185 - .5) * L, dy(.18) - .02, 0); h.box(1.16, 1.02, .98, white, .034); for (const [x, w] of [[-.35, .26], [0, .30], [.35, .26]]) h.in(x, .54, .492).box(w, .27, .012, dark, .03).out(); h.in(.582, .54, 0, Math.PI / 2).box(.6, .27, .012, dark, .03).out(); h.in(.35, .56, .502).box(.20, .20, .006, { c: [255, 188, 104], k: K.GLOW, a: 3 }, .026).out();
  h.in(.0, .44, .50).box(1.18, .035, .03, blue, .03).out(); h.in(0, 1.02, .02).box(1.36, .055, 1.20, roof, .032).out(); h.in(-.3, 1.07, -.1).cyl(.05, .05, .14, iron, .022).in(0, .14, 0, .5).box(.52, .05, .07, white, .024).out().out(); h.in(.42, 1.07, -.3).cyl(.010, .005, .95, iron, .022, 0).out(); h.in(.1, 1.07, .25).cyl(.06, .05, .20, iron, .024).out(); lights[1].p = h.world(.3, .6, .9).toArray(); h.out();
  // 桅杆、吊杆、绳索
  const mx = (.74 - .5) * L, my = dy(.74); h.seg([mx, my, 0], [mx - .08, my + 2.25, .02], .042, .028, wood, .028, true); h.seg([mx - .02, my + .5, 0], [mx - 1.15, my + 1.42, .34], .026, .018, wood, .026, true); h.cable([mx - .08, my + 2.2, .02], [mx - 1.15, my + 1.42, .34], .05, .007, dark); h.cable([mx - .08, my + 2.2, .02], [(.185 - .5) * L + .3, dy(.18) + 1.06, .1], .22, .007, dark); h.cable([mx - .08, my + 2.2, .02], [L * .5 + .30, sheer(1) + .02, 0], .06, .007, dark);
  h.cable([mx - 1.15, my + 1.42, .34], [mx - 1.13, my + .92, .36], 0, .006, dark); lights[0].p = lantern(h, mx - 1.13, my + .86, .36, 1.5, 1); h.in(mx - .08, my + 2.27, .02).ball(.022, .022, .022, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .014).out();
  { const p = hull(.79, .72, 1); h.in(p[0] - .16, p[1] - .10, p[2] + .02, .50, -.22).in(0, 0, .022); digits(h, '27', .20, [214, 206, 188]); h.out().out(); } // 船号
  h.out();
  // 挡住人的地方
  for (const s of [.06, .2, .34, .48, .62, .76, .88]) { h.in(); at(h, -.62, C - 2.0, 0, -.17); const p = h.world((s - .5) * L, 0, .18); h.out().out(); SOLID.push({ x: p.x, z: p.z, r: .30 + .5 * beam(s) }); }
}
function* build(g, h, w) {
  for (const a of [[2.6, C + 6.3, .34, .22, .3, .02, 101], [.4, C + 6.6, .42, .26, .36, .02, 105], [-3.9, C + 6.2, .5, .36, .42, .03, 111], [4.2, C + 5.2, .4, .24, .34, .04, 117], [3.0, C - 6.4, .26, .15, .3, .02, 121], [-1.2, C + 5.7, .2, .13, .17, .0, 125]]) { rockAt(g, ...a); yield; }
  ship(h); yield;
  // 水坑里的旧木梁，满是小洞
  { const T = TIMBER, old = { c: [92, 74, 58], d: [66, 54, 46], grain: .18, f: 5 }, [x, z] = XZ(T.u, T.v); h.in(x, T.y, z, YAW + T.yaw).in(-T.L / 2, 0, 0, 0, 0, -.06); sheet(h, 74, 22, (a, b) => { const t = b * 6.283, r = T.r * (1 + .10 * noise(a * 9, b * 4, 2)); return [a * T.L, Math.sin(t) * r * .92, Math.cos(t) * r]; }, (a, b) => { const n = noise(a * 60, b * 16, 9); return [old, n > .74 ? .34 : b * 14 % 1 < .2 ? .78 : 1]; }); for (const e of [0, 1]) h.in(e * T.L, 0, 0, 0, 0, 0).in(0, 0, 0, 0, 0, e ? -1.5708 : 1.5708).cyl(T.r * .96, T.r * .96, .004, old, .018, 2).out().out(); h.out().out(); yield; }
  // 沙滩上散着的船板、缆绳和浮子
  const plank = { c: [134, 112, 86], d: [98, 82, 66], grain: .16, f: 4 }, org = { c: [214, 104, 48], d: [186, 88, 46], rust: .1 }; for (const [u, v, l, y, r] of [[1.5, -3.7, 1.0, .5, .1], [2.3, -.6, .7, -.7, .05], [-2.3, 1.1, .9, .3, .04], [.2, 1.4, .6, 1.2, .06]]) { at(h, u, C + v, -.015, y, 0, r).box(l, .035, .13, plank, .026).out(); yield; }
  for (const [u, v, r] of [[-1.9, -5.2, .10], [-1.62, -5.45, .085], [-2.15, -5.62, .095], [1.9, 1.0, .08], [-2.5, 2.6, .075]]) at(h, u, C + v, r * .55, rr(0, 3), .4).ball(r, r, r, org, .018).out(); { const [x, z] = XZ(-1.75, C - 5.0), p = []; for (let i = 0; i < 26; i++) { const a = i * .55, r = .12 + .016 * i, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r * .8; p.push([X, height(X, Z) + .02 + .012 * (i % 3), Z]); } h.tube(p, .014, { c: [150, 132, 92], d: [116, 98, 70] }, .022); } yield;
  // 高潮线：一溜干海草，最大的那堆能掀开（动物那边做）
  for (const [u, v, r, k, n] of [[-1.95, -6.1, .30, .05, 90], [-1.75, -3.9, .22, .04, 60], [-2.2, .4, .34, .06, 110], [-1.85, 1.9, .20, .035, 50], [-2.0, 5.3, .26, .05, 80], [-2.35, 2.7, .16, .03, 40]]) { wrack(h, u, C + v, r, k, n); yield; }
  // 沙丘草
  const R = [-6.6, -3.9, C - 7, C + 7]; yield* G.grass(w, R, 6000, 190, (x, z, y, u, v) => y > .9 && fbm(x * .7 + 9, 4, z * .7) > .47 && !(u > -4.5 && Math.abs(v - C) < 2));
  yield* G.grass(w, [-4.4, -3.2, C - 7, C + 7], 900, 16, (x, z, y) => y > .84 && noise(x * 1.3, 4, z * 1.3) > .6, { L0: .16, L1: .3, n: 16, r: .06 });
  // 碎贝壳和小石子：只在高潮线和水沟边稀稀落落地撒一点
  yield* G.pebbles(h, [-2.6, 3.4, C - 7, C + 6], 5000, 150, (x, z, y) => Math.abs(y - .60) < .05 && rnd() < .5 || Math.abs(y - .02) < .05 && rnd() < .12);
}
export default { id: 'beach', name: '沉船滩', start: [-2.9, .6], raw, tint, grain, stone, spots, lights, build, soft: [176, 150, 112] };
