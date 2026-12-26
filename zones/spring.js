// 热泉：山坡上的碱性热泉，水里带着很多硅，流到哪儿就在哪儿结一层白的硅华。旁边是一间塌了半边的老浴场。
// 主角是颜色：一处水有多热（temp），就长什么颜色的菌席（hue）。手指量出来的度数和地上的颜色是同一个函数算的，所以永远对得上。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, profile, mix, lerp, clamp, SOLID, rockAt } from '../coast.js';
import { scatter } from '../growth.js';
import { at, YAW, lantern, sheet, digits } from '../props.js';
import { bush, turf, limb, boardwalk } from '../land.js';

const C = 42; // 这块地正中间的 v
/* ---------- 三个泉眼：[在哪, 沿 u 半长 a, 沿 b 半长 c, 水面 y] ---------- */
export const BIG = { u: -16.7, b: -.2, a: 1.22, c: 1.55, y: 2.06, o: 1 }, WISH = { u: -16.75, b: 2.85, a: .62, c: .80, y: 2.07, o: 4 }, BOIL = { u: -14.62, b: -2.80, a: .30, c: .34, y: 1.93, o: 7 };
// 离泉眼正中多远，1 正好是水边。水边弯弯曲曲的
export const ring = (p, u, b) => { const x = (u - p.u) / p.a, z = (b - p.b) / p.c, a = Math.atan2(z, x); return Math.hypot(x, z) * (1 + .05 * Math.sin(a * 3 + p.o) + .035 * Math.sin(a * 7 + p.o * 2) + .02 * Math.sin(a * 13 + p.o)); };
/* ---------- 水道：从大泉眼前面的缺口出来，越流越宽 ---------- */
export const mid = profile([[-15.8, -.10], [-14.4, -.35], [-13.2, -.50], [-11.6, -.05], [-9.8, .45], [-8, .62]]), half = profile([[-15.8, .30], [-14.7, .44], [-13.4, .90], [-12, 1.26], [-10, 1.72], [-8.5, 1.92], [-7.9, 1.5]]);
export const off = (u, b) => Math.abs(b - mid(u)) / half(u) + (noise(u * 2.2 + 7, 3, b * 2.2) - .5) * .24, HEAD = -15.75, TAIL = -8.15;
/* ---------- 水温，摄氏度。不在水里就是 0 ---------- */
export const HOT = { wish: 69.8, rill: 1 }; // 许愿泉多热；菌席边上那条小热水沟通不通
export const RILL = { u: -9.15, b: 1.72, a: .46, c: .52 }; // 小热水沟流过的那一片
export function temp(u, b) {
  const q = (noise(u * 3.1 + 40, 2, b * 3.1) - .5) * 5, w = ring(WISH, u, b); if (w < 1.03) return HOT.wish - 24 * Math.pow(sm(.1, 1.03, w), 1.5) + q * .5; if (ring(BOIL, u, b) < 1.03) return 95;
  const r = ring(BIG, u, b), d = off(u, b); let T = 0; if (r < 1.03) T = 80 - 30 * Math.pow(sm(.42, 1.03, r), 1.6) + q * .6;
  if (u > HEAD - .3 && u < TAIL && d < 1.06) { const s = clamp((u - HEAD) / 7.6); let t = 81.5 - 42 * Math.pow(s, 1.08) - 15 * d * d + q; if (HOT.rill > 0) t = lerp(t, Math.max(t, 53 + q * .5), HOT.rill * sm(1.05, .72, Math.hypot((u - RILL.u) / RILL.a, (b - RILL.b) / RILL.c))); T = Math.max(T, r < 1.03 ? t * sm(.62, .82, r) * sm(.85, .45, Math.abs(b - mid(u)) / .34) : t); }
  return T;
}
/* ---------- 几度长什么颜色。照黄石碱性热泉的那张表排的：75 黄，70 黄绿，57 橙，43 褐；再热就光着 ---------- */
const HUE = [[24, [150, 138, 116]], [31, [122, 98, 72]], [38, [104, 66, 46]], [44, [138, 72, 40]], [49, [190, 88, 34]], [55, [228, 118, 32]], [59, [230, 146, 40]], [63, [184, 158, 48]], [67, [128, 152, 56]], [70.5, [156, 180, 72]], [73.2, [214, 212, 112]], [75.6, [230, 224, 196]], [82, [234, 220, 208]], [92, [240, 238, 232]]];
export function hue(T) { for (let i = 1; i < HUE.length; i++) if (T < HUE[i][0]) { const [a, c] = HUE[i - 1], [b, d] = HUE[i]; return mix(c, d, sm(0, 1, clamp((T - a) / (b - a)))); } return HUE[HUE.length - 1][1]; }
export const DARK = [48, 82, 46]; // 晒不着的菌席：深绿
/* ---------- 台阶：硅华一层一层垒出来的浅盘子，水从这一盘漫到下一盘 ---------- */
const DY = .052, hill = profile([[-21, 2.95], [-19.4, 2.55], [-18.2, 2.18], [-15.6, 2.035], [-13.7, 1.80], [-12.2, 1.62], [-10, 1.36], [-8.2, 1.19], [-7, 1.10]]);
const dome = (u, b) => hill(u) - .050 * Math.pow(Math.max(0, Math.abs(b - mid(u)) - half(u) * .55), 1.35) * sm(-16.4, -14.6, u) + (noise(u * .9 + 3, 4, b * .9) - .5) * .13 + (noise(u * 3.4, 9, b * 3.4) - .5) * .024;
const step = (u, b) => { const q = dome(u, b) / DY, k = Math.floor(q); return [k * DY, q - k]; }; // [这一盘有多高, 在盘子的哪儿：0 是外沿，1 是上一盘的脚下]
const pan = (L, f) => f < .15 ? L + .011 : f < .34 ? lerp(L + .011, L - .015, sm(.15, .34, f)) : f < .84 ? L - .015 : lerp(L - .015, L + DY + .011, sm(.84, 1, f));
const spots = [
  { id: 'wish', name: '许愿的泉眼', u: WISH.u + .05, v: C + WISH.b, ru: .62, rv: .80, dep: .3, rim: WISH.y, h: 1.62, el: .90, stand: [-16.35, C + 4.10], fine: 3 },
  { id: 'band', name: '泉水刚流出来的地方', u: -14.55, v: C - .30, ru: .55, rv: .62, dep: 0, rim: 1.93, h: 1.10, el: .98, stand: [-14.35, C + 1.35], fine: 3 },
  { id: 'rack', name: '沸泉', u: BOIL.u, v: C + BOIL.b, ru: .34, rv: .42, dep: 0, rim: 2.46, h: 1.34, el: .46, stand: [-13.95, C - 3.95] },
  { id: 'rime', name: '结壳的小树枝', u: -13.05, v: C + .62, ru: .34, rv: .44, dep: 0, rim: 1.74, h: .62, el: .92, stand: [-13.15, C + 1.85], fine: 3 },
  { id: 'heat', name: '烫的土', u: -12.90, v: C + 3.75, ru: .4, rv: .5, dep: 0, rim: 1.86, h: 1.08, el: .52, stand: [-12.60, C + 2.66] },
  { id: 'plate', name: '橙色的毯子', u: -10.75, v: C - .30, ru: .46, rv: .62, dep: 0, rim: 1.46, h: .98, el: .98, stand: [-10.55, C - 2.15], fine: 3 },
  { id: 'felt', name: '毯子的边上', u: -9.2, v: C + 1.70, ru: .46, rv: .62, dep: 0, rim: 1.27, h: .82, el: .92, stand: [-8.95, C + 3.05], fine: 3 }
];
export const PLATE = { u: [-11.02, -10.48], b: -.30, w: .46, d: .20 }, HEATBOX = { u: -12.95, b: 3.75, y: 1.7, w: .46, h: .27 }, RACK = { u: BOIL.u - .06, b: BOIL.b, y: BOIL.y }; // 热土箱的 y 要等地铺好了才知道
const HOUSE = { u: -17.85, b: -3.62, w: 2.5, d: 1.7, y: 2.17 }, WALK = { u: -12.2, b: [-2.75, 2.25], y: 1.90, w: .40 };
// 硅华铺到多远：泉眼一圈、水道两边
const crust = (u, b, q) => Math.max(sm(2.25, 1.55, ring(BIG, u, b) + q), sm(2.3, 1.5, ring(WISH, u, b) + q), sm(3.4, 2.2, ring(BOIL, u, b) + q * 2), sm(1.95, 1.45, off(u, b) + q) * sm(-16.6, -15.4, u) * sm(-7.35, -7.8, u));
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .45 + 71, 3, z * .45) - .5, q = noise(x * 1.9, 8, z * 1.9) - .5; let h = hill(u) + .10 + n * .34 + q * .07 + .30 * sm(-18, -20, u); const k = crust(u, b, q * .5);
  { const e = Math.max(Math.abs(u - HOUSE.u) - 1.0, Math.abs(b - HOUSE.b) - 1.4); h = lerp(h, HOUSE.y, sm(.45, .0, e)); }
  if (k > 0) { const [L, f] = step(u, b), wet = off(u, b); h = lerp(h, wet < 1.3 && u > HEAD ? pan(L, f) : lerp(pan(L, f), hill(u) + .02 + q * .03, .35), k); }
  for (const p of [BOIL, WISH, BIG]) { const r = ring(p, u, b); if (r > 1.6) continue; const w = p === BOIL ? .3 : .14, out = p === BIG && u > p.u ? sm(.42, .22, Math.abs(b - mid(-15.7))) : 0; h = lerp(h, p.y + (.024 + .014 * q) * (1 - out) - .012 * out, sm(1 + w * 2, 1 + w * .5, r) * (r > 1.12 ? 1 - out : 1)); if (r < 1.03) { const d = p === BOIL ? .62 * sm(1.0, .25, r) + .04 : p === WISH ? .035 + .10 * sm(1.0, .80, r) + .30 * sm(.80, .48, r) + .50 * sm(.50, .10, r) : .030 + .10 * sm(1.0, .74, r) + .42 * sm(.72, .46, r) + 1.0 * sm(.48, .06, r); h = lerp(h, p.y - d, sm(1.03, .98, r)); } }
  return h;
}
const flows = (u, b) => u > HEAD && u < TAIL && off(u, b) < 1.02 && !(u > -11.7 && u < -10.55 && b > .9); // 木板道跟前留一条干的，人从这儿绕过去
const fill = (u, v) => { const b = v - C; for (const p of [BIG, WISH, BOIL]) if (ring(p, u, b) < 1.06) return p.y; return flows(u, b) ? step(u, b)[0] + .004 : -9; };
const dye = (u, v) => { const b = v - C, r = ring(BIG, u, b); if (r < 1.06) return [24, 112, 196, 4 + 13 * sm(.8, .2, r)]; const w = ring(WISH, u, b); return w < 1.06 ? [...mix([168, 176, 52], [24, 116, 196], sm(70, 78, HOT.wish)), 16] : [0, 0, 0, 0]; };
/* ---------- 颜色 ---------- */
export const shadeAt = (u, b) => sm(WALK.w + .04, WALK.w - .10, Math.abs(u - WALK.u - .10)) * sm(.1, .3, b - WALK.b[0]) * sm(.1, .3, WALK.b[1] - b); // 木板道底下晒不着
// 菌席在 (u,b)、T 度时的颜色。life 里会变色的那几片也用它，接在一起看不出缝
export function felt(u, b, T, dark = 0) { const m = noise(u * 7 + 2, 3, b * 7), s = noise(u * 19, 5, b * 19); let c = hue(T + (m - .5) * 3.2); if (dark > 0) c = mix(c, DARK, dark * sm(74, 68, T) * sm(30, 40, T)); const k = .90 + .20 * s; return [c[0] * k, c[1] * k, c[2] * k]; }
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, a = fbm(x * .8 + 4, 1, z * .8), m = noise(x * 3.1, 2, z * 3.1), s = noise(x * 11, 4, z * 11), q = noise(x * 1.9, 8, z * 1.9) - .5, k = crust(u, b, q * .5);
  let c = mix([160, 128, 92], [128, 104, 78], sm(.3, .7, a)); c = mix(c, [178, 150, 112], sm(.58, .82, s) * .5); c = mix(c, [112, 116, 62], sm(.46, .62, fbm(x * .7 + 20, 3, z * .7)) * .75);
  if (k > 0) { let g = mix([194, 185, 168], [166, 154, 140], sm(.35, .65, a)); g = mix(g, [182, 150, 124], sm(.52, .72, m) * .55); g = mix(g, [150, 142, 134], sm(.60, .72, noise(x * 1.7 + 9, 6, z * 5.2)) * .5); const f = step(u, b)[1]; g = mix(g, [220, 215, 204], sm(.18, .06, f) * .7); g = mix(g, [168, 154, 140], sm(.80, .97, f) * .45); g = mix(g, [142, 130, 118], sm(.030, .010, Math.abs(noise(x * 6.5, 1, z * 6.5) - .5)) * .55); if (s < .24) g = mix(g, [172, 160, 146], .5); c = mix(c, g, sm(.25, .6, k + (m - .5) * .3)); }
  const T = temp(u, b); if (T > 0) { const r = ring(BIG, u, b), w = ring(WISH, u, b), deep = r < 1.03 ? r : w < 1.03 ? -1 : 9; if (deep < 0) return mix([226, 220, 204], [186, 206, 206], sm(.7, .2, w)); if (T > 90) return mix([232, 230, 222], [150, 176, 180], sm(BOIL.y - .1, BOIL.y - .5, y)); // 许愿泉底下先铺成白的，菌席由 life 去长
    c = felt(u, b, T, shadeAt(u, b)); if (deep < 1.03) c = mix(c, [206, 220, 218], sm(.62, .40, deep)); return c; }
  const d = off(u, b); if (u > HEAD && u < TAIL + .5 && d < 1.5) c = mix(c, [116, 84, 60], sm(1.28, 1.04, d) * (.55 + .3 * m)); for (const p of [BIG, WISH]) { const r = ring(p, u, b); if (r < 1.3) c = mix(c, [150, 92, 54], sm(1.16, 1.02, r) * .75); } return c; // 水边那一圈时湿时干
};
const grain = (o, x, z, u, v) => { const q = noise(x * 8, 2, z * 8) - .5, r = noise(x * 8 + 30, 2, z * 8) - .5, hard = crust(u, v - C, 0) > .5; o.bx = q * (hard ? .16 : .36); o.bz = r * (hard ? .16 : .36); if (hard) { o.su = 1.10; o.sv = 1.08; o.along = 0; } else { o.su = 1.45; o.sv = 1.05; o.along = q > 0 ? 1 : 2; } };
// 坡上的石头是流纹岩：灰里带粉，一道道流纹
const stone = (x, y, z, ny) => { const a = fbm(x * 1.4, y * 2.6, z * 1.4), l = Math.sin((y + .3 * noise(x * 2, y, z * 2)) * 62); let c = mix([168, 142, 130], [136, 118, 114], sm(.35, .65, a)); if (l > .55) c = mix(c, [196, 174, 158], .5); return mix(c, [120, 122, 78], sm(.62, .8, ny) * sm(.5, .7, noise(x * 4, 2, z * 4)) * .7); };
const lights = [{ p: [0, 0, 0], c: [7.0, 1.7, 1.9], r: 6.2, lamp: 1 }, { p: [0, 0, 0], c: [6.0, 3.3, 1.2], r: 5.0, lamp: 1 }];

/* ---------- 摆设 ---------- */
const wood = { c: [148, 124, 98], d: [108, 90, 74], grain: .16, f: 4 }, post = { c: [100, 82, 66], d: [72, 60, 52], grain: .14, f: 4 }, iron = { c: [116, 92, 72], d: [82, 68, 58], rust: .5 }, dark = { c: [34, 36, 40], d: [46, 48, 50] }, tin = { c: [158, 104, 74], d: [122, 112, 100], rust: .42, edge: .2 }, cream = { c: [212, 200, 172], d: [178, 164, 138], rust: .16, grain: .07 }, grout = { c: [120, 116, 108], d: [92, 90, 86], grain: .12, f: 3 };
const neon = (r, g, b, a = 1) => ({ c: [r, g, b], k: K.GLOW, a, grain: .04 });
// 发光的小数字
export function led(h, s, H, col = [255, 116, 60], a = 2) { const t = { c: [0, 0, 0] }, n0 = h.n; digits(h, s, H, col); for (let i = n0; i < h.n; i++) { const o = i * 18; h.f[o + 14] = a; h.f[o + 15] = K.GLOW; } return t; }
// 插在水边的温度桩：上头写着这儿几度
function gauge(h, u, b, T) { const [x, z] = XZ(u, C + b), y = height(x, z); h.in(x, y - .1, z, YAW + rr(-.12, .12), 0, rr(-.05, .05)).in(0, 0, 0).cyl(.018, .016, .74, iron, .022, 2).out().in(0, .62, .01).box(.24, .17, .06, dark, .024).out().in(0, .595, 0).box(.28, .22, .035, cream, .024).out(); h.in(-.063, .652, .045); led(h, T, .105); h.out().out(); SOLID.push({ x, z, r: .05 }); }
// 泡死的树：硅从脚下往上渗，下半截是白的，像穿了一双白袜子
function snag(h, u, b, H, r, lean, arms) {
  const [x, z] = XZ(u, C + b), y = height(x, z) - .12, p = f => { const [a, c] = XZ(u + lean[0] * f * f, C + b + lean[1] * f * f); return [a, y + H * f, c]; }, sock = { c: [232, 226, 212], d: [206, 196, 180], grain: .06, f: 5 }, bark = { c: [142, 124, 108], d: [104, 90, 80], grain: .12, f: 3 }, k = .62 / H; limb(h, [p(0), p(k * .5), p(k)], r * 1.18, r * 1.02, sock, .036); limb(h, [p(k * .92), p(.4), p(.7), p(1)], r, r * .30, bark, .040);
  for (const [f, a, L, up] of arms) { const s = p(f), [dx, dz] = XZ(Math.cos(a) * L, Math.sin(a) * L); limb(h, [s, [s[0] + dx * .5, s[1] + L * up * .35, s[2] + dz * .5], [s[0] + dx, s[1] + L * up, s[2] + dz]], r * .34, r * .10, bark, .040); } SOLID.push({ x, z, r: r + .08 });
}
// 墙上的瓷砖画：一座戴着雪帽子的山，底下是海
function mural(h, W, H) {
  const nx = Math.round(W / .040), ny = Math.round(H / .040); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const t = (i + .5) / nx, s = (j + .5) / ny, x = t * W - W / 2, y = s * H, gone = noise(t * 6 + 3, s * 5, 7) > .70 || rnd() < .03; if (gone) continue; const e = Math.abs(t - .60), top = .92 - e * 1.55 - e * e * .4, zig = .64 + .06 * Math.sin(t * 58) + .04 * Math.sin(t * 23); let c;
    if (s < .20) c = s > .17 || Math.sin(t * 40 + s * 90) > .6 ? [196, 222, 214] : [46, 112, 132]; else if (s < top) c = s > zig ? [240, 238, 230] : mix([44, 78, 122], [86, 124, 152], sm(.2, .6, s)); else if (Math.hypot((t - .17) * W / H, s - .74) < .115) c = [214, 74, 50]; else if (Math.abs(s - .52 - .03 * Math.sin(t * 9)) < .035 && t < .42) c = [244, 238, 224]; else c = mix([240, 200, 142], [132, 186, 192], sm(.25, .95, s));
    const j2 = rr(.90, 1.06); h.push(x, y, 0, rr(-.05, .05), rr(-.05, .05), 1, 1, 0, 0, .034, .034, c[0] * j2, c[1] * j2, c[2] * j2, 0, K.HARD, 0);
  }
}
function* bath(h) {
  const { u, b, w: W, d: D } = HOUSE, tile = { c: [172, 200, 192], d: [146, 180, 176], grain: .10, f: 5 }, wh = { c: [226, 222, 208], d: [204, 198, 184], grain: .08, f: 5 }, B = -D / 2; const [X, Z] = XZ(u, C + b); h.in(X, HOUSE.y - .04, Z, YAW + .07); h.box(W + .16, .12, D + .16, grout, .042); // 水泥台子
  for (let i = 0; i < 34; i++) for (let j = 0; j < 23; j++) { if (noise(i * .22, 3, j * .22) > .66) continue; const M = (i + j) % 2 ? tile : wh; h.put((i + .5) / 34 * W - W / 2, .126, (j + .5) / 23 * D - D / 2, 0, 1, 0, 1, 0, 0, .066, .066, M); } yield; // 地上的瓷砖
  h.in(0, .12, B + .02).box(W, 1.62, .06, { c: [168, 152, 128], d: [134, 120, 104], grain: .10, f: 3 }, .044).in(.0, .52, .036); mural(h, W * .92, 1.0); h.out().out(); yield; // 后墙和墙上的画
  for (const [q, H, n] of [[-1, 1.52, 11], [1, .92, 11]]) for (let i = 0; i < n; i++) { if (rnd() < .10) continue; const f = (i + .5) / n, T = q > 0 ? H * (1.35 - 1.05 * f) * rr(.85, 1.05) : H * rr(.96, 1.03); h.in(q * W / 2, .12, B + f * D, Math.PI / 2, 0, rr(-.015, .015)).box(D / n * .92, T, .026, wood, .036).out(); } // 两边的板墙，右边塌了
  for (const [a, c, H] of [[-1, -1, 1.92], [-1, 1, 1.66], [.02, 1, 1.66], [.02, -1, 1.92], [1, -1, 1.70]]) h.in(a * W / 2, .1, c * D / 2).box(.085, H, .085, post, .032).out(); h.in(-W * .245, 1.72, D / 2).box(W * .56, .08, .08, post, .032).out(); yield;
  sheet(h, 58, 56, (a, t) => { const x = -W / 2 - .18 + a * (W * .5 + .30); return [x, 2.04 - .30 * t + .018 * Math.sin(a * 6.2832 * 11), B - .14 + t * (D + .42)]; }, (a, t) => noise(a * 5, t * 5, 4) > .80 ? null : [tin, .84 + .18 * Math.cos(a * 6.2832 * 11)], -1); // 还在的半边铁皮顶
  sheet(h, 40, 48, (a, t) => { const x = .16 + a * 1.02; return [x + .22 * t, 1.62 - 1.36 * t + .016 * Math.sin(a * 6.2832 * 9), B + .10 + t * 1.12]; }, (a, t) => noise(a * 6 + 9, t * 5, 4) > .74 || (a + t) > 1.72 ? null : [tin, .84 + .18 * Math.cos(a * 6.2832 * 9)], -1); yield; // 塌下来的那半边
  { const w = .92, d = .66, x = -.58, z = .26; h.in(x, .12, z); for (const [a, c, p, q] of [[0, d / 2, w + .12, .09], [0, -d / 2, w + .12, .09], [w / 2, 0, .09, d], [-w / 2, 0, .09, d]]) h.in(a, 0, c).box(p, .34, q, tile, .036).in(0, .34, 0).box(p + .02, .03, q + .02, wh, .034).out().out(); for (let i = 0; i < 24; i++) for (let j = 0; j < 17; j++) { const a = (i + .5) / 24 * w - w / 2, c = (j + .5) / 17 * d - d / 2, k = .8 + .5 * noise(a * 9, 2, c * 9); h.push(a, .29, c, 0, 1, 0, 1, 0, 0, .042, .042, 74 * k, 158 * k, 156 * k, 2, K.GLOW, 0); } for (let i = 0; i < 9; i++) h.push(rr(-.36, .36), .32, rr(-.24, .24), 0, 1, 0, .4, 0, .4, rr(.14, .24), .1, 236, 234, 228, 0, K.STEAM, rr(.22, .40)); h.out(); } yield; // 还冒着热气的小浴池
  for (const [x, z, r, H, ry, rx] of [[.32, .50, .085, .13, 0, 0], [.50, .30, .085, .13, .6, 1.4], [-1.02, .62, .07, .11, 0, 0]]) h.in(x, rx ? .20 : .12, z, ry, rx).cyl(r * .88, r, H, { c: [196, 158, 108], d: [168, 130, 88], grain: .14, f: 6 }, .022, 1).in(0, H * .3, 0).cyl(r * .95, r * .95, .016, iron, .016, 0).out().out(); h.in(.06, .12, -.30).box(.24, .16, .18, wood, .026).out(); // 木盆、小凳
  { const n = 11; for (let i = 0; i < n; i++) if (i !== 6) for (let j = 0; j < 14; j++) for (let k = 0; k < 2; k++) { const x = -1.18 + (i + k * .5) * .098, L = .46 * (i < 7 ? 1 : .72); if (j / 14 * .46 > L) continue; const m = Math.hypot((x + .72) / .15, (j / 14 * .46 - .20) / .12), w = m < 1 && m > .55 ? 1 : 0; h.push(x + .02 * Math.sin(j * .5 + i), 1.66 - j / 14 * .46, D / 2 + .055 + .014 * Math.sin(i * 1.7 + j * .3), Math.sin(i * 1.7) * .25, 0, 1, 1, 0, 0, .060, .040, w ? 226 : 42, w ? 222 : 62, w ? 206 : 104, 0, K.HARD, 0); } } yield; // 门帘
  // 招牌：一个盆，三道往上弯的热气
  { h.in(-.70, 2.06, .42, 0, -.06); h.in(0, -.46, -.05).box(.05, .52, .05, post, .026).out(); for (let i = 0; i < 520; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 520) * .50, k = r > .47 ? 1.8 : 1; h.push(Math.cos(a) * r, .44 + Math.sin(a) * r, -.02, 0, 0, 1, 1, 0, 0, .044, .044, 34 * k, 32 * k, 44 * k, 0, K.HARD, 0); } const pk = neon(255, 92, 104, 0), T = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (.90 + 1.20 * i / 14); T.push([Math.cos(a) * .36, .34 + Math.sin(a) * .20, .022]); } h.tube(T, .024, pk, .026); for (const [x, H] of [[-.16, .34], [0, .42], [.16, .34]]) { const q = []; for (let i = 0; i <= 8; i++) { const f = i / 8; q.push([x + .035 * Math.sin(f * 6.6), .34 + f * H, .022]); } h.tube(q, .022, pk, .026); } lights[0].p = h.world(0, .42, .42).toArray(); h.out(); }
  h.out(); for (const [p, q, r] of [[-.85, -.75, .52], [-.85, .1, .52], [-.85, .85, .50], [0, -.9, .62], [0, .3, .5], [.35, -.35, .5]]) { const [x, z] = XZ(u + p * .8, C + b + q); SOLID.push({ x, z, r }); } yield;
}
function* build(g, h, w) {
  for (const a of [[-19.0, .9, .62, .44, .50, .02, 901], [-18.6, 2.0, .40, .30, .36, .02, 903], [-19.3, -1.3, .54, .40, .46, .0, 905], [-14.1, 4.62, .42, .34, .38, .0, 907], [-10.9, 4.35, .46, .34, .40, .02, 909], [-9.7, -3.55, .50, .36, .44, .0, 911], [-8.4, -4.55, .36, .26, .32, .0, 913], [-7.85, 3.9, .34, .24, .30, .0, 915], [-13.6, -4.75, .40, .30, .34, .0, 917]]) { rockAt(g, a[0], C + a[1], ...a.slice(2)); yield; }
  yield* bath(h);
  yield* boardwalk(h, [WALK.u, C + WALK.b[0]], [WALK.u, C + WALK.b[1]], WALK.w, WALK.y, WALK.y, [6, 19], 1.25);
  { const [x, z] = XZ(WALK.u + .42, C + WALK.b[1] - .1), y = height(x, z); h.in(x, y - .1, z, YAW).cyl(.040, .034, 1.36, post, .030, 2).seg([0, 1.30, 0], [.02, 1.34, .24], .014, .012, iron, .02, true); lights[1].p = lantern(h, .02, 1.26, .25, 1.6, 1); h.out(); SOLID.push({ x, z, r: .08 }); }
  for (const [u, b, T] of [[-15.15, .52, '78'], [-13.75, -1.62, '61'], [-11.35, 1.62, '46'], [-9.75, -1.62, '35'], [-8.35, 2.86, '31']]) gauge(h, u, b, T); yield;
  for (const a of [[-15.35, 4.42, 3.5, .105, [.12, .10], [[.42, .3, .7, .5], [.58, 2.7, .6, .6], [.72, 5.2, .5, .7]]], [-18.75, 3.4, 4.3, .13, [-.1, -.35], [[.38, 1.2, .8, .4], [.55, 3.6, .7, .5], [.70, .2, .6, .6], [.82, 4.6, .4, .8]]], [-9.6, 3.55, 2.5, .09, [.25, .45], [[.5, 1.9, .6, .5], [.7, 4.4, .4, .7]]], [-11.2, -4.55, 2.9, .10, [-.2, -.30], [[.46, 3.9, .6, .5], [.64, .8, .5, .6]]], [-19.1, -5.15, 3.9, .12, [.1, .2], [[.5, 1.2, .7, .5], [.68, 4.0, .6, .5]]]]) { snag(h, ...a); yield; }
  { const [x, z] = XZ(-15.9, C - 1.95), y = height(x, z); h.in(x, y - .05, z, YAW + .3).cyl(.20, .20, .86, tin, .034, 2).in(0, .86, 0).ball(.20, .07, .20, tin, .032).out().in(0, .5, .20).ball(.055, .055, .02, cream, .016).out().out(); SOLID.push({ x, z, r: .24 }); const p = (u, b, dy) => { const [X, Z] = XZ(u, C + b); return [X, height(X, Z) + dy, Z]; }; h.tube([p(-16.4, -1.62, .06), p(-16.25, -1.78, .16), [x, y + .30, z]], .034, iron, .032); h.tube([[x, y + .62, z], p(-16.5, -2.35, .56), p(-17.1, -2.5, .40)], .034, iron, .032); } yield; // 引水的铁管和水箱
  { at(h, -15.35, C - 4.45, -.03, -.25, .03, -.04); h.box(.60, 1.28, .46, { c: [196, 74, 58], d: [158, 66, 56], rust: .32, edge: .2, grain: .08 }, .036).in(-.05, .50, .235).box(.44, .66, .02, dark, .03).out(); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) if (rnd() > .16) { const c = [[244, 236, 212], [246, 196, 112], [214, 150, 128]][r]; h.in(-.21 + i * .08, .56 + r * .21, .255).cyl(.021, .021, .085, { c, d: c, k: K.GLOW, a: 2, grain: .05 }, .017, 2).in(0, .085, 0).cyl(.011, .011, .022, { c: [90, 130, 150] }, .012, 2).out().out(); } h.in(.21, .72, .235).box(.05, .16, .02, cream, .018).out().in(-.02, .20, .235).box(.34, .13, .02, { c: [26, 24, 26] }, .03).out().out(); const [x, z] = XZ(-15.35, C - 4.45); SOLID.push({ x, z, r: .36 }); } yield; // 卖牛奶的机器：泡完澡喝一瓶
  { const T = HEATBOX, [x, z] = XZ(T.u, C + T.b), y = T.y = Math.max(...[-.5, 0, .5].flatMap(a => [-.12, .12].map(d => height(...XZ(T.u + d, C + T.b + a))))) + .03; spots.find(p => p.id === 'heat').rim = y + .30; h.in(x, y, z, YAW); // 玻璃箱：里头的土和草由 life 去画
    for (const q of [-1, 1]) { h.in(q * (T.w + .03), -.12, 0).box(.05, T.h + .17, .22, wood, .024).out(); h.in(q * (T.w - .02), -.36, -.06).box(.05, .30, .05, post, .024).out(); } h.in(0, -.045, 0).box(T.w * 2 + .10, .045, .22, wood, .026).out().in(0, -.01, -.10).box(T.w * 2, T.h + .02, .016, wood, .030).out(); h.in(0, T.h + .01, .098).box(T.w * 2 + .04, .018, .018, wood, .020).out(); h.in(T.w + .17, -.10, .02).box(.22, .36, .10, { c: [84, 112, 106], d: [96, 98, 86], rust: .24, edge: .2 }, .024).in(0, .04, .052).box(.17, .11, .012, dark, .020).out().out(); h.out(); for (const q of [-.4, 0, .4, .64]) { const [a, b] = XZ(T.u, C + T.b + q); SOLID.push({ x: a, z: b, r: .16 }); } }
  { const T = RACK, [x, z] = XZ(T.u, C + T.b), y = T.y; h.in(x, y, z, YAW); for (const q of [-1, 1]) h.in(q * .56, -.30, -.04, 0, 0, q * .02).cyl(.017, .015, 1.32, iron, .021, 2).out(); h.in(0, .98, -.04, 0, 0, Math.PI / 2).in(0, -.60, 0).cyl(.013, .013, 1.20, iron, .021, 2).out().out(); h.in(0, .985, -.03).box(.34, .15, .05, dark, .024).out(); h.out(); } yield; // 架子跨在沸泉上，两片玻璃从横杆上吊下来
  { const [x, z] = XZ(-8.0, C + .62), y = height(x, z); h.in(x, y - .05, z, YAW).box(1.9, .15, .24, grout, .042).in(0, .10, -.135); for (let i = 0; i < 13; i++) h.in(-.84 + i * .14, 0, 0).box(.022, .12, .022, iron, .024).out(); h.out().out(); for (const q of [-.7, 0, .7]) { const [X, Z] = XZ(-7.95, C + .62 + q); SOLID.push({ x: X, z: Z, r: .22 }); } } // 水流到这儿，从铁箅子底下走了
  { const W = [198, 196, 178]; for (let i = 0; i < 460; i++) { if (i % 60 === 0) yield; const u = rr(HEAD, TAIL), b = mid(u) + rr(-.95, .95) * half(u); if (!flows(u, b)) continue; const [L, f] = step(u, b), [x, z] = XZ(u, C + b), k = rr(.9, 1.06), [tx, tz] = XZ(1, rr(-.25, .25)), m = Math.hypot(tx, tz), nr = spots.some(p => Math.hypot((u - p.u) / p.ru, (C + b - p.v) / p.rv) < 1.3); if (nr && (f > .84 || f < .10) && rnd() < .6) continue; if (f > .84 || f < .10) h.push(x, L + (f > .5 ? DY * (f - .84) / .16 : .004), z, .5, .7, .5, tx / m * .5, -.86, tz / m * .5, rr(.018, .036), rr(.0025, .0050), W[0] * k, W[1] * k, W[2] * k, 0, K.FLOW, rr(.04, .09)); else { const e = rr(.0016, .0036); h.push(x, L + .006, z, 0, 1, 0, tx / m, 0, tz / m, nr ? e : rr(.06, .13), nr ? e : rr(.0022, .0042), W[0] * k, W[1] * k, W[2] * k, 0, K.FLOW, rr(.15, .40)); } } }
  { const S = (u, b, dy, s, H, k = 1) => { const [x, z] = XZ(u, C + b), [tx, tz] = XZ(rr(-.5, .1), rr(.3, 1)); h.push(x, dy, z, 0, 1, 0, tx, 0, tz, s, s * rr(.8, 1), 238 * k, 236 * k, 230 * k, 0, K.STEAM, H / 3); }; // 热气
    const over = (p, n, s0, s1, H0, H1) => { for (let i = 0; i < n; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * .95; S(p.u + Math.cos(a) * r * p.a, p.b + Math.sin(a) * r * p.c, p.y + .03, rr(s0, s1), rr(H0, H1)); } }; over(BIG, 46, .24, .52, 1.0, 2.4); over(WISH, 14, .16, .32, .5, 1.1); over(BOIL, 20, .12, .26, 1.0, 2.4); for (let i = 0; i < 26; i++) { const u = lerp(HEAD, -11.2, rnd() ** 1.4), b = mid(u) + rr(-.7, .7) * half(u); S(u, b, step(u, b)[0] + .03, rr(.14, .30), rr(.4, 1.0)); } yield; }
  { const sock = { c: [226, 218, 202], d: [190, 178, 160], grain: .10, f: 5 }, bare = { c: [118, 96, 78], d: [92, 78, 68], grain: .12, f: 4 }; for (let i = 0, n = 0; i < 400 && n < 34; i++) { const u = rr(-15.4, -7.9), b = mid(u) + rr(-1.55, 1.55) * half(u), d = off(u, b), L = rr(.14, .34), a = rr(0, 6.28); if (d < 1.12 || d > 1.7 || crust(u, b, 0) < .5 || spots.some(p => Math.hypot(u - p.u, C + b - p.v) < .42 || Math.hypot(u - p.stand[0], C + b - p.stand[1]) < .34)) continue; n++; const at = (f, dy) => { const [x, z] = XZ(u + Math.cos(a) * L * f, C + b + Math.sin(a) * L * f); return [x, height(x, z) + dy, z]; }, m = n % 3 ? sock : bare, r = rr(.010, .020); limb(h, [at(-.5, r * .8), at(0, r * 1.3), at(.5, r * .8)], r, r * .7, m, .017); if (n % 2) limb(h, [at(.05, r), [at(.3, 0)[0] + .05, at(.3, 0)[1] + .07, at(.3, 0)[2]]], r * .6, r * .4, m, .015); if (n % 9 === 0) yield; } } // 掉在水边的枝子，多半已经裹白了
  const free = (x, z, y, u, v) => { const b = v - C; return crust(u, b, 0) < .12 && y > .55 && Math.max(Math.abs(u - HOUSE.u) - .95, Math.abs(b - HOUSE.b) - 1.36) > .05 && !spots.some(p => Math.hypot(u - p.stand[0], v - p.stand[1]) < .5 || Math.hypot(u - p.u, v - p.v) < .62); }, warm = (u, b) => sm(1.9, .9, Math.hypot((u + 12.6) / 1.4, (b - 3.7) / 1.0));
  yield* turf(w, [-20.2, -7.1, C - 5.6, C + 4.9], 6200, 1500, (x, z, y, u, v) => free(x, z, y, u, v) && noise(x * 1.1 + 8, 2, z * 1.1) > .34 && warm(u, v - C) < .3 ? 1.15 : 0, { L: .15, n: 9, r: .07, c0: [122, 110, 62], c1: [214, 186, 112] });
  yield* turf(w, [-14.4, -10.9, C + 2.6, C + 4.8], 1500, 330, (x, z, y, u, v) => free(x, z, y, u, v) && warm(u, v - C) > .25 ? 1 : 0, { L: .12, n: 10, r: .06, c0: [62, 100, 46], c1: [150, 176, 84] }); // 土是热的，草一年到头都绿
  const sage = (b, q) => mix(mix([74, 92, 76], [128, 142, 112], sm(-.3, .8, b)), [176, 170, 122], sm(.62, .82, q) * .6); yield* scatter([-20.2, -7.3, C - 5.4, C + 4.7], 500, 30, (x, z, y, u, v) => { if (!free(x, z, y, u, v) || warm(u, v - C) > .2 || noise(x * .7 + 60, 1, z * .7) < .46) return 0; const r = rr(.16, .34); bush(w, x, y + r * .5, z, r, r * .72, r * rr(.8, 1.1), 300 * r | 0, .030, sage, .25, -.6); return 1; });
}
// 水声：咕嘟咕嘟的，时不时嘶的一声
export function sound(E, z) { if (E.t < (z.next ??= E.t + .3)) return; z.next = E.t + rr(.10, .45); if (Math.random() < .72) E.blip(rr(90, 210), rr(.05, .10), rr(240, 420), rr(.10, .28)); else E.splash(rr(.02, .05), rr(2400, 5200), rr(.4, .9)); }
export default { id: 'spring', name: '热泉', wade: .010, start: [-10.7, 2.75], raw, tint, grain, stone, spots, lights, build, fill, dye, sound };
