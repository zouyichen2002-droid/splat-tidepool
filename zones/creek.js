// 小溪：从红杉林里流下来，一级一级的小跌水，最后流进河口的潟湖。主角是一块块微小的地方：急滩的石头底下、水潭底、落叶堆里、跌水的石头唇上。
// 水面一段一段都是平的，只在跌水那儿落下去一截；水由 fill 直接给，不按石坎算。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, profile, mix, lerp, SOLID, deck, rockAt } from '../coast.js';
import * as G from '../growth.js';
import { at, YAW, lantern, screen, digits, sheet } from '../props.js';
import { bush, mat, flower, limb } from '../land.js';
import { cobble, hash, COB } from './pier.js';

const C = -42; // 这块地正中间的 v
/* ---------- 水：每一处跌水 [在哪, 上头这一段的水面]，再往下就是潟湖。潟湖的水面会变（沙坝挖开了），所以单独放着 ---------- */
export const LAG = { y: .46 }, low = profile([[-9.2, .27], [-8.2, .17], [-7, .12], [-5.4, .02], [-4.2, -.14], [-3, -.3]]), FALL = [[-17.7, 1.62], [-13.4, 1.20], [-9.2, .82]];
const wig = b => .20 * Math.sin(b * 1.9 + 1) + .08 * Math.sin(b * 4.3); // 石头唇不是一条直线
export const mid = u => -.1 + Math.sin((u + 19.3) * .62), half = profile([[-19, 1.15], [-16.4, 1.62], [-14.6, 1.42], [-12.3, 1.68], [-10.4, 1.36], [-8.2, 1.75], [-7, 2.3]]);
export const surf = (u, b) => { const s = u - wig(b); for (const [f, y] of FALL) if (s < f) return y; return Math.max(LAG.y, low(u)); }; // low：潟湖退下去以后，溪水浅浅地接着流
const bed = profile([[-21, 1.46], [-18.7, 1.45], [-17.96, 1.578], [-17.72, 1.585], [-17.44, 1.0], [-16.6, .66], [-16.0, .72], [-15.3, 1.03], [-14.4, 1.075], [-13.7, 1.15], [-13.42, 1.16], [-13.14, .52], [-12.5, .18], [-11.8, .25], [-11.0, .60], [-10.2, .665], [-9.5, .77], [-9.22, .78], [-8.94, .24], [-8.2, .06], [-7, .02]]);
const bank = profile([[-21, 2.18], [-17.9, 2.02], [-17.1, 1.66], [-13.7, 1.56], [-12.9, 1.24], [-9.5, 1.14], [-8.7, .88], [-7, .80]]);
const BARS = [[-14.3, 1, 1.0], [-10.6, 1, 1.35], [-16.1, -1, .8]]; // 弯道里侧的石子滩：[在哪, 哪一边, 半长]。蹲下来看水的人就站在这儿
const spots = [
  { id: 'plunge', name: '水潭', u: -16.35, v: C + mid(-16.35) - .05, ru: .85, rv: 1.15, dep: .40, rim: 1.20, h: 1.02, el: .98, stand: [-16.0, C - 1.35] },
  { id: 'riff', name: '急滩', u: -14.5, v: C + .02, ru: .42, rv: .66, dep: 0, rim: 1.16, h: .62, el: 1.0, stand: [-14.2, C + 1.62], fine: 3 },
  { id: 'lip', name: '跌水的石头唇', u: -13.38, v: C - .52, ru: .34, rv: .52, dep: 0, rim: 1.12, h: .46, el: .80, stand: [-13.95, C + .95], fine: 3 },
  { id: 'case', name: '石子滩边的浅水', u: -10.75, v: C - .35, ru: .30, rv: .46, dep: 0, rim: .80, h: .48, el: 1.0, stand: [-10.45, C + .82], fine: 4 },
  { id: 'pack', name: '落叶堆', u: -9.95, v: C - 1.02, ru: .34, rv: .50, dep: 0, rim: .80, h: .62, el: .98, stand: [-9.75, C + .42], fine: 3 },
  { id: 'net', name: '漂流网', u: -8.55, v: C + .55, ru: .5, rv: .62, dep: 0, rim: .56, h: 1.10, el: .82, stand: [-8.7, C + 2.3] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
const SAND = [['case', 1.5, 1.35], ['pack', 1.35, 1.3], ['plunge', .82, .80]], sandy = (u, v, q) => { let k = 0; for (const [id, a, b] of SAND) { const p = P[id]; k = Math.max(k, sm(1.15, .72, Math.hypot((u - p.u) / p.ru / a, (v - p.v) / p.rv / b) + q * .35)); } return k; }; // 缓水里沉下来的三小片沙
const cob = (u, v) => cobble(u * 1.22, v * 1.22), off = (u, b) => Math.abs(b - mid(u)) / half(u); // off：离河道中线多远，1 上下是水边
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .45 + 51, 3, z * .45) - .5, q = noise(x * 1.9, 8, z * 1.9) - .5, s = u - wig(b), d = off(u, b) + q * .20, e = Math.abs(b - mid(u));
  let top = bank(s) + n * .34 + q * .06 + .46 * sm(2.0, 4.6, e) + .35 * sm(-17.4, -20, u) + (b > 0 ? -.55 * sm(4.4, 7.4, b) * sm(-20, -15, u) : 0); // 右边往盐沼那头低下去
  for (const [f, side, L] of BARS) { const k = sm(L + .7, L - .1, Math.abs(u - f)) * sm(-.1, .5, (b - mid(u)) * side) * sm(2.5, 1.8, d); if (k > 0) top = lerp(top, surf(u, b) + .05 + .16 * sm(.9, 2.2, d) + q * .05, k); }
  let h = lerp(bed(s) + .03 * d * d, top, sm(.55, 1.48, d));
  const k = sm(1.75, 1.2, d); if (k > .02) { const [c, i, j] = cob(u, v), t = sandy(u, v, q); h += k * lerp(.050 * Math.pow(c, .6) * (.5 + .9 * hash(i, j, 2)) - .014, .006, t); } return h;
}
const fill = (u, v) => { const b = v - C; return off(u, b) < 1.75 ? surf(u, b) : -9; };
/* ---------- 颜色：林子里是红褐色的落叶，水边是花花绿绿的卵石，泡在水里的蒙着一层褐藻 ---------- */
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, a = fbm(x * .8, 1, z * .8), m = noise(x * 3.1, 2, z * 3.1), s = noise(x * 11, 4, z * 11), d = off(u, b) + (m - .5) * .3; let c = mix([118, 82, 60], [92, 70, 54], sm(.3, .7, a)); c = mix(c, [142, 100, 70], sm(.56, .8, s) * .55); c = mix(c, [82, 102, 52], sm(.45, .62, fbm(x * .75 + 20, 3, z * .75)) * .85);
  const k = sm(1.75, 1.3, d); if (k > .02) { const [e, i, j] = cob(u, v), p = COB[hash(i, j, 3) * 7 | 0], r = .80 + .34 * hash(i, j, 4); let g = [p[0] * r, p[1] * r, p[2] * r]; if (hash(i, j, 5) > .78 && Math.abs(e - .5) < .16) g = mix(g, [212, 206, 192], .6); g = mix([58, 52, 46], g, sm(.02, .28, e)); const t = sandy(u, v, noise(x * 1.9, 8, z * 1.9) - .5); if (t > 0) { const f = noise(x * 58, 3, z * 58); g = mix(g, f > .78 ? [190, 178, 150] : f < .20 ? [122, 108, 88] : mix([166, 148, 116], [148, 130, 102], sm(.35, .65, m)), t); } c = mix(c, g, k); }
  if (lv > -8 && y < lv) { const w = lv - y; c = mix(c, [112, 98, 62], sm(.0, .06, w) * (.22 + .3 * sm(.4, .7, m))); c = mix(c, mix([138, 124, 96], [116, 102, 76], sm(.4, .6, m)), sm(.26, .46, w) * .72); } else if (lv < -8 && k > .3) c = mix(c, [86, 104, 54], sm(.52, .66, noise(x * 2.1 + 7, 2, z * 2.1)) * .7); return c;
};
const grain = (o, x, z, u, v) => { const wet = off(u, v - C) < 1.4, q = noise(x * 8, 2, z * 8) - .5, r = noise(x * 8 + 30, 2, z * 8) - .5; o.bx = q * (wet ? .22 : .40); o.bz = r * (wet ? .22 : .40); if (wet) { o.su = o.sv = 1.10; o.along = 0; } else { o.su = 1.5; o.sv = 1.02; o.along = q > 0 ? 1 : 2; } };
// 溪里的大石头：灰的砂岩，露出水的那半长满青苔
const stone = (x, y, z, ny, lv) => { const a = fbm(x * 1.5, y * 2, z * 1.5), m = noise(x * 5, y * 5, z * 5), w = surf((x + z) * .70711, (x - z) * .70711 - C); let c = mix([96, 98, 98], [128, 122, 108], sm(.35, .65, a)); c = mix(c, [70, 70, 72], sm(.55, .7, m) * .6); c = mix(c, mix([54, 72, 44], [84, 100, 58], sm(.4, .7, m)), sm(.50, .74, ny + (a - .5) * .7) * sm(w + .04, w + .12, y)); return mix(c, [82, 74, 50], sm(w + .02, w - .06, y) * .55); };
const lights = [{ p: [0, 0, 0], c: [6.0, 3.2, 1.2], r: 5.2, lamp: 1 }, { p: [0, 0, 0], c: [5.6, 3.0, 1.2], r: 4.6, lamp: 1 }];

/* ---------- 树：老红杉只剩下大树干，顶早被雷劈断了；细的那几棵还尖着 ---------- */
const BARK = { c: [142, 92, 68], d: [104, 70, 56], grain: .12, f: 1.8 }, CHAR = { c: [40, 34, 32], d: [58, 46, 40], grain: .2 }, MOSS = { c: [84, 104, 48], d: [112, 128, 62], grain: .18, f: 5 }, HEART = { c: [176, 112, 78], d: [140, 90, 66], grain: .12, f: 3 };
// scar：被火烧空的那一面朝哪边，不写就没有
function redwood(h, u, b, r, H, scar = 9) {
  const [x, z] = XZ(u, C + b), y = height(x, z) - .22, o = rr(0, 9), rib = (A, Y) => Math.sin(A * 11 + o + 1.6 * noise(Y * .7, Math.cos(A) * 2 + o, Math.sin(A) * 2)), hole = (A, Y) => scar > 6 ? 0 : sm(.62, .30, Math.abs(((A - scar + 9.4248) % 6.2832) - 3.1416) + Y * .34); h.in(x, y, z);
  sheet(h, Math.round(6.2832 * r / .043), Math.round(H / .072), (a, t) => { const A = a * 6.2832, top = H * (.86 + .14 * noise(Math.cos(A) * 2 + o, 3, Math.sin(A) * 2)), Y = t * top, R = r * ((1 + .52 * Math.exp(-Y / .36) * (.72 + .28 * Math.sin(A * 5 + o))) * (1 - .15 * t) + .045 * rib(A, Y) - .30 * hole(A, Y)); return [Math.cos(A) * R, Y, Math.sin(A) * R]; },
    (a, t) => { const A = a * 6.2832, Y = t * H, g = rib(A, Y); if (hole(A, Y) > .25) return [CHAR, .9]; return [Y < 1.3 && noise(Math.cos(A) * 2 + o, Y * 2, Math.sin(A) * 2) > .52 + Y * .22 ? MOSS : BARK, g < -.55 ? .50 : g > .5 ? 1.16 : .92]; }, -1); h.out(); SOLID.push({ x, z, r: r * 1.16 });
}
const leafy = (b, q) => mix(mix([34, 62, 44], [66, 98, 56], sm(-.4, .8, b)), [128, 146, 74], sm(.60, .80, q) * .7);
function spire(h, w, u, b, H, r) { // 一棵细高的小红杉：越往上枝越短
  const [x, z] = XZ(u, C + b), y = height(x, z) - .1; limb(h, [[x, y, z], [x + .04, y + H * .5, z - .03], [x, y + H, z]], r, r * .22, BARK, .05); const N = Math.round(H * 1.5);
  for (let i = 0; i < N; i++) { const t = (i + .5) / N, R = lerp(1.25, .16, t) * (H / 6), Y = y + lerp(H * .30, H, t), m = 4 - (t > .7); for (let k = 0; k < m; k++) { const a = i * 1.1 + k / m * 6.283 + rr(-.3, .3); bush(w, x + Math.cos(a) * R * .52, Y - R * .10, z + Math.sin(a) * R * .52, R * .56, R * .15 + .05, R * .56, 90 + 120 * R | 0, .038, leafy, .22, -.8); } } SOLID.push({ x, z, r: r + .06 });
}
// 剑蕨：一圈长叶子往外弯，叶子两边是一对对的小片
function fern(w, u, v, L, n) {
  const [x0, z0] = XZ(u, v), y0 = height(x0, z0), T = rr(.86, 1.12); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr(-.25, .25), l = L * rr(.72, 1.1), up = rr(.75, 1.05), S = Math.max(6, Math.round(l / .042)), ca = Math.cos(a), sa = Math.sin(a), old = rnd() < .12; for (let j = 0; j < S; j++) { const f = (j + .5) / S, r = l * (f * .55 + f * f * .30), y = l * up * (1.25 * f - 1.02 * f * f), dr = .55 + .6 * f, dy = up * (1.25 - 2.04 * f), W = .105 * L / .55 * Math.pow(Math.sin(Math.PI * Math.min(1, f * .86 + .12)), .7) * (1 - f * .35), k = T * (.68 + .46 * f), c = old ? [150, 104, 58] : [66 + 34 * f, 102 + 34 * f, 48 + 12 * f], q = Math.min(.99, l * f * 1.1); for (const s of [-1, 1]) w.push(x0 + ca * r - sa * s * W * .5, y0 + y - W * .10, z0 + sa * r + ca * s * W * .5, -ca * dy * .4, .9, -sa * dy * .4, -sa * s + ca * .35, -.18, ca * s + sa * .35, W * .56, .0125, c[0] * k, c[1] * k, c[2] * k, 1, K.LEAF, q); if (j % 2) w.push(x0 + ca * r, y0 + y + .002, z0 + sa * r, 0, 1, 0, ca * dr, dy, sa * dr, .03, .004, 112 * k, 92 * k, 52 * k, 1, K.GRASS, q); } }
}
// 木贼：一根根光杆，一节一圈黑边
const reed = (w, x, z, H) => { const y = height(x, z), S = Math.round(H / .03), a = rr(0, 6.28), t = rr(0, .10); for (let i = 0; i < S; i++) { const f = (i + .5) / S, nd = i % 4 === 3, k = rr(.92, 1.08) * (.72 + .4 * f); w.push(x + Math.cos(a) * t * H * f * f, y + f * H, z + Math.sin(a) * t * H * f * f, 0, 1, 0, 0, 1, 0, H / S * .62, nd ? .0088 : .0074, ...(nd ? [54, 58, 40] : [82 * k, 124 * k, 66 * k]), 1, K.GRASS, Math.min(.99, f * H)); } };

/* ---------- 会淌的水 ---------- */
// [u0,u1] 这一段水面上撒 n 道白纹，L 是一趟淌多远。蹲下来看的那几处改成顺水漂的小气泡，细白道子凑近了看像下雨
function* flow(w, u0, u1, n, L, W = .8, col = [186, 206, 204]) {
  for (let i = 0; i < n; i++) { if (i % 60 === 0) yield; const u = rr(u0, u1), b = mid(u) + rr(-W, W) * half(u), [x, z] = XZ(u, C + b), l = surf(u, b); if (l - height(x, z) < .012) continue; const nr = spots.some(p => Math.hypot((u - p.u) / p.ru, (C + b - p.v) / p.rv) < 1.25); if (nr && rnd() < .5) continue; const [tx, tz] = XZ(1, (mid(u + .1) - mid(u - .1)) * 5 + rr(-.12, .12)), m = Math.hypot(tx, tz), k = rr(.86, 1.06), bub = rr(.0018, .0042); w.push(x, l + .004, z, 0, 1, 0, tx / m, 0, tz / m, nr ? bub : rr(.04, .12), nr ? bub : rr(.0028, .0058), col[0] * k, col[1] * k, col[2] * k, 0, K.FLOW, L * rr(.7, 1.3)); }
}
// 第 i 处跌水：挂在石头唇上的一道道水，和底下翻起来的白沫
function fall(w, i, W, n) {
  const [F, y1] = FALL[i], y0 = i < 2 ? FALL[i + 1][1] : LAG.y; for (let k = 0; k < n; k++) {
    const t = rr(-1, 1), b = mid(F) + t * W, f = Math.pow(rnd(), .85), u = F + wig(b) + .035 + .17 * f, [x, z] = XZ(u, C + b), g = noise(b * 5, i, 2); if (g < .24) continue; const y = lerp(y1 - .004, y0 + .01, f), q = rr(.84, 1.06), nr = i === 1 && Math.abs(C + b - P.lip.v) < .66; if (nr && f > .1 && rnd() < .3) continue; const [tx, tz] = XZ(.42 * (1 - f) + .10, 0), m = Math.hypot(tx, 1, tz), c = rnd() < (nr ? .6 : .34) ? [158, 184, 184] : [226, 236, 234]; w.push(x, y, z, .6, .5, .6, tx / m, -1 / m, tz / m, rr(.045, .085), nr ? rr(.0026, .0052) : rr(.006, .011), c[0] * q, c[1] * q, c[2] * q, 0, K.FLOW, rr(.10, .22));
    if (k % 3 < 2) { const [X, Z] = XZ(F + wig(b) + rr(.18, .55), C + b + rr(-.1, .1)), [a, c2] = XZ(1, rr(-.5, .5)), l = Math.hypot(a, c2); w.push(X, y0 + .006, Z, 0, 1, 0, a / l, 0, c2 / l, rr(.010, .024), rr(.006, .013), 196 * q, 208 * q, 204 * q, 0, K.FLOW, rr(.10, .34)); }
  }
}
export const STAGE = { u: -12.2, v: C + 2.75 }, LOG = { a: [-18.75, C - 2.9], b: [-18.35, C + 2.95], r: .33 }; // 水文站；横在溪上的倒木
function* build(g, h, w) {
  const steel = { c: [138, 146, 138], d: [112, 116, 106], rust: .34, grain: .07, f: 1.6 }, iron = { c: [106, 88, 70], d: [78, 66, 58], rust: .5 }, wood = { c: [140, 122, 98], d: [104, 92, 76], grain: .16, f: 4 }, post = { c: [98, 82, 66], d: [70, 60, 52], grain: .14, f: 4, moss: .2 }, cream = { c: [206, 198, 172], d: [172, 162, 136], rust: .18, grain: .06 }, dark = { c: [34, 38, 38], d: [46, 50, 48] };
  /* ---------- 溪里的大石头。跌水两边、中间各卡着几块 ---------- */
  for (const a of [
    [-17.62, -.62, .46, .34, .40, .02, 801], [-17.60, 2.02, .50, .36, .42, .04, 803], [-17.72, .62, .22, .16, .20, .0, 805], [-13.44, -1.92, .48, .34, .40, .04, 807], [-13.32, .86, .44, .32, .38, .04, 809], [-13.40, .16, .20, .15, .18, .0, 811],
    [-9.16, -1.40, .40, .28, .36, .04, 813], [-9.12, 1.36, .42, .30, .36, .04, 815], [-9.20, .30, .17, .13, .16, .0, 817], [-15.05, 1.10, .26, .18, .22, .0, 819], [-14.95, -.95, .24, .16, .20, .0, 821], [-12.55, -2.55, .40, .28, .34, .0, 823],
    [-11.62, -.72, .30, .48, .27, .10, 825], [-10.35, -2.02, .30, .20, .26, .0, 827], [-16.95, 2.30, .38, .26, .32, .0, 829], [-19.4, .7, .30, .24, .28, .0, 831], [-20.1, -.9, .36, .28, .32, .0, 833], [-7.95, -1.75, .36, .24, .30, .0, 835]
  ]) { rockAt(g, a[0], C + a[1], ...a.slice(2)); yield; }
  for (let i = 0; i < 3; i++) { fall(w, i, [1.15, 1.22, 1.12][i], [420, 460, 420][i]); yield; }
  yield* flow(w, -21, -17.8, 150, .5); yield* flow(w, -17.4, -15.4, 60, .35, .5); yield* flow(w, -15.4, -13.5, 250, .55, .72); yield* flow(w, -13, -11.2, 60, .35, .5); yield* flow(w, -11.2, -9.3, 130, .5, .7); yield* flow(w, -8.9, -6.6, 70, .4, .5);
  /* ---------- 老树干、树桩、倒木 ---------- */
  for (const t of [[-19.95, -3.9, .80, 7.0], [-20.1, 2.7, .84, 7.4], [-18.3, 5.2, .66, 6.8], [-15.3, -4.2, .60, 2.3, 1.1]]) { redwood(h, ...t); yield; }
  for (const t of [[-20.4, .2, 6.6, .15], [-19.8, 6.9, 6.2, .14], [-15.4, 5.9, 5.2, .12], [-12.9, -4.7, 3.4, .10], [-9.3, -4.5, 2.8, .09], [-20.5, 4.4, 6.4, .15]]) { spire(h, w, ...t); yield; }
  { const u = -15.35, b = 3.55, R = .82, H = 1.22, [x, z] = XZ(u, C + b), y = height(x, z) - .15, o = 3.3; h.in(x, y, z); // 当年伐木留下的树桩：两道搭跳板的缺口，顶上一圈圈年轮，边上又冒出一圈小树
    sheet(h, 116, 30, (a, t) => { const A = a * 6.2832, Y = t * H, R1 = R * (1 + .30 * Math.exp(-Y / .3) + .045 * Math.sin(A * 13 + o) + .05 * noise(Math.cos(A) * 3, Y, Math.sin(A) * 3)); return [Math.cos(A) * R1, Y, Math.sin(A) * R1]; }, (a, t) => { const A = a * 6.2832, Y = t * H, n = [[.55, .74], [1.75, .70]].some(([p, q]) => Math.abs(A - p) < .16 && Math.abs(Y - q) < .075); return n ? [CHAR, .9] : [noise(a * 14, t * 3, 5) > .52 ? MOSS : BARK, Math.sin(A * 13 + o) < -.5 ? .56 : 1]; }, -1);
    for (let i = 0; i < 1500; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 1500) * R * 1.0, ring = Math.sin(r * 74 + noise(Math.cos(a), 2, Math.sin(a)) * 4) > .55 ? .74 : 1; h.put(Math.cos(a) * r, H - .01 + .05 * (noise(Math.cos(a) * r * 3, 1, Math.sin(a) * r * 3) - .5) + (Math.cos(a - 2.2) > .7 ? .07 : 0), Math.sin(a) * r, 0, 1, 0, -Math.sin(a), 0, Math.cos(a), .042, .030, noise(Math.cos(a) * r * 4, 7, Math.sin(a) * r * 4) > .60 ? MOSS : HEART, 9, ring); } h.out(); SOLID.push({ x, z, r: R * 1.05 });
    for (let i = 0; i < 9; i++) { const a = i * .7 + 2.6, X = x + Math.cos(a) * (R + .26), Z = z + Math.sin(a) * (R + .26), Y = height(X, Z), l = rr(.5, 1.1); limb(h, [[X, Y, Z], [X + Math.cos(a) * .06, Y + l, Z + Math.sin(a) * .06]], .020, .008, BARK, .03); bush(w, X + Math.cos(a) * .05, Y + l * .72, Z + Math.sin(a) * .05, .15, l * .42, .15, 130, .030, leafy, .4, -.9); } yield; }
  { const { a, b, r } = LOG, [x0, z0] = XZ(...a), [x1, z1] = XZ(...b), y0 = height(x0, z0) + r * .55, y1 = height(x1, z1) + r * .55, o = rr(0, 9), L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L; // 倒木：人能从上头走过去，背上长满青苔
    sheet(h, 150, 52, (s, t) => { const A = t * 6.2832, l = (s - .5) * (L + .9) + L / 2, R = r * (1 - .16 * s) * (1 + .05 * Math.sin(A * 9 + o + noise(l, 1, t * 6) * 2)), y = lerp(y0, y1, s) - .02; return [x0 + tx * l + tz * Math.cos(A) * R, y + Math.sin(A) * R, z0 + tz * l - tx * Math.cos(A) * R]; }, (s, t) => { const u = Math.sin(t * 6.2832); return [u > .1 && noise(s * 22, t * 5, o) < .30 + u * .42 ? MOSS : BARK, Math.sin(t * 6.2832 * 9 + o) < -.5 ? .6 : 1]; }, -1); deck(a, b, .24, y0 + r - .03, y1 + r * .84 - .03); for (const s of [.12, .3, .52, .76, .92]) { const X = lerp(x0, x1, s) + rr(-.08, .08), Z = lerp(z0, z1, s) + rr(-.08, .08), y = lerp(y0, y1, s) + r * .95; for (let i = 0; i < 26; i++) { const an = rr(0, 6.28), l = rr(.06, .15); w.push(X + Math.cos(an) * l * .5, y + l * .7, Z + Math.sin(an) * l * .5, Math.cos(an) * .4, .8, Math.sin(an) * .4, Math.cos(an), .8, Math.sin(an), .035, .010, 84, 120, 56, 1, K.LEAF, .2); } } yield; }
  /* ---------- 老水文站：一根立着的波纹铁管，顶上一间小屋，水尺插进潭里，缆车横过溪面 ---------- */
  { const { u, v } = STAGE; at(h, u, v, -.2, -.12); const R = .40, H = 1.75; sheet(h, 58, 62, (a, t) => { const A = a * 6.2832, r = R + .011 * Math.sin(t * H / .075 * 6.2832); return [Math.cos(A) * r, t * H, Math.sin(A) * r]; }, (a, t) => [steel, Math.sin(t * H / .075 * 6.2832) < -.3 ? .72 : 1], -1); h.in(0, H, 0).box(1.02, .05, .94, iron, .034).in(0, .05, 0).box(.86, .62, .78, cream, .032).out(); for (const [q, s] of [[-1, 1], [1, -1]]) h.in(0, .92, q * .22, 0, q * .52).box(1.06, .03, .54, { c: [122, 74, 56], d: [96, 62, 50], rust: .36, grain: .1 }, .034).out();
    h.in(-.20, .08, .396).box(.34, .50, .02, { c: [92, 122, 112], d: [112, 112, 92], rust: .3 }, .026).in(.12, .22, .02).ball(.018, .018, .018, iron, .011).out().out(); h.in(.21, .20, .394).box(.34, .26, .03, dark, .024).in(0, .03, .018); screen(h, .28, .18); h.out().out(); h.in(.30, .95, -.10, .2, -.7).box(.44, .02, .30, { c: [36, 52, 84], d: [26, 38, 62], seam: .1, grain: .05 }, .022).out(); h.in(-.40, .7, -.30).cyl(.012, .008, 1.25, dark, .024, 0).in(0, 1.25, 0).ball(.02, .02, .02, { c: [96, 255, 160], k: K.GLOW, a: 0 }, .012).out(); for (const [y, l] of [[.86, .40], [1.02, .30], [1.16, .22]]) h.in(0, y, 0, .6).box(l, .010, .010, dark, .018).out(); h.out();
    h.seg([.43, .52, .30], [.43, .54, .62], .014, .012, iron, .020, true); lights[0].p = lantern(h, .43, .46, .64, 1.6, 1); h.out(); for (let i = 0; i < 6; i++) h.in(.42, .15 + i * .27, .10, Math.PI / 2).box(.24, .018, .018, iron, .020).out(); h.out(); const [x, z] = XZ(u, v); SOLID.push({ x, z, r: .50 }); yield;
    // 水尺：插在潭边，一格一格的数字
    { const U = -12.05, B = mid(-12.05) + 1.42, [X, Z] = XZ(U, C + B); h.in(X, .30, Z, YAW).in(0, 0, -.03).box(.13, 1.28, .04, post, .028).out(); h.in(0, .22, 0).box(.115, 1.0, .012, { c: [232, 226, 206], d: [206, 198, 176], grain: .05 }, .022, '+').out(); for (let i = 0; i < 10; i++) h.in(-.025, .27 + i * .098, .008).box(i % 5 ? .040 : .062, .012, .004, dark, .014).out(); ['5', '6', '7', '8', '9'].forEach((c, i) => { h.in(.008, .29 + i * .196, .010); digits(h, c, .062, [44, 50, 54]); h.out(); }); h.out(); SOLID.push({ x: X, z: Z, r: .10 }); }
    // 过溪的缆车：两根桩子，一根钢缆，底下吊着一只坐人的木斗，当年就坐在里面量流速
    const A = [-16.95, C + 3.0], B = [-17.2, C - 2.9], tops = [A, B].map(([a, b], i) => { const [X, Z] = XZ(a, b), y = height(X, Z) - .2; for (const q of [-.2, .2]) h.seg([X + q, y, Z - q], [X, y + 1.92, Z], .050, .042, post, .032, true); SOLID.push({ x: X, z: Z, r: .22 }); return [X, y + 1.90, Z]; }); h.cable(tops[0], tops[1], .16, .012, dark); { const f = .09, X = lerp(tops[0][0], tops[1][0], f), Z = lerp(tops[0][2], tops[1][2], f), y = lerp(tops[0][1], tops[1][1], f) - .10; h.in(X, y - .84, Z, YAW + .1); h.box(.56, .05, .40, wood, .030); for (const [a, b, W, D] of [[0, -.19, .56, .03], [-.27, 0, .03, .38], [.27, 0, .03, .38]]) h.in(a, .05, b).box(W, .24, D, wood, .030).out(); for (const q of [-.24, .24]) h.seg([q, .05, 0], [q * .4, .82, 0], .014, .014, iron, .022, true); for (const q of [-.1, .1]) h.in(q, .84, 0, 0, Math.PI / 2).in(0, -.02, 0).cyl(.045, .045, .03, iron, .018).out().out(); lights[1].p = lantern(h, .20, .62, .16, 1.4, 1); h.out(); } yield; }
  /* ---------- 漂流网：两根铁桩撑着一个方口，网拖在后面，尾巴上是收虫子的瓶子（瓶子由动物那边画） ---------- */
  { const { u, v } = P.net, [x, z] = XZ(u - .42, v), y = height(x, z); for (const q of [-.24, .24]) { const [X, Z] = XZ(u - .42, v + q); h.in(X, height(X, Z) - .1, Z).cyl(.014, .014, .86, iron, .020, 2).out(); } h.in(x, .20, z, YAW); for (const [a, b, W, H] of [[0, 0, .50, .022], [0, .36, .50, .022]]) h.in(a, b, 0).box(W, H, .02, iron, .020).out(); for (const q of [-.24, .24]) h.in(q, 0, 0).box(.022, .38, .02, iron, .020).out(); const net = (A, t) => { const k = 1 - t * .84, q = 1 / Math.max(Math.abs(Math.cos(A)), Math.abs(Math.sin(A))); return [Math.cos(A) * q * .235 * k, .19 - .10 * t + Math.sin(A) * q * .175 * k, .02 + t * .72]; }, line = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), g = rr(.86, 1.05); h.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, 1, 0, d[0] / l, d[1] / l, d[2] / l, l * .7, .0030, 206 * g, 212 * g, 196 * g, 0, K.HARD, 0); };
    for (let i = 0; i < 22; i++) for (let j = 0; j < 24; j++) line(net(i / 22 * 6.2832, j / 24), net(i / 22 * 6.2832, (j + 1) / 24)); for (let j = 1; j < 20; j++) for (let i = 0; i < 40; i++) line(net(i / 40 * 6.2832, j / 19), net((i + 1) / 40 * 6.2832, j / 19)); h.out(); yield; }
  /* ---------- 地上长的 ---------- */
  const dry = (x, z, y, u, v) => off(u, v - C) > 1.62 && y > .5, clear = (u, b) => Math.hypot(u - STAGE.u, C + b - STAGE.v) > .75 && Math.hypot(u + 15.35, b - 3.55) > 1.25 && !spots.some(p => Math.hypot(u - p.stand[0], C + b - p.stand[1]) < .62) && Math.abs(u + 18.55) > .42;
  yield* G.scatter([-20.6, -7.4, C - 5.2, C + 7.2], 700, 74, (x, z, y, u, v) => { if (!dry(x, z, y, u, v) || !clear(u, v - C) || noise(x * .8 + 5, 1, z * .8) < .38) return 0; fern(w, u, v, rr(.36, .62), 11 + rnd() * 6 | 0); return 1; });
  yield* G.scatter([-20.6, -7.2, C - 5.2, C + 7.4], 900, 150, (x, z, y, u, v) => { if (!dry(x, z, y, u, v) || noise(x * .9 + 40, 2, z * .9) < .46) return 0; mat(w, x, z, rr(.14, .26), 120, .055, (t, q) => mix([58, 88, 42], q > .5 ? [122, 152, 74] : [92, 126, 60], sm(.1, .9, t)), .021); if (rnd() < .45) for (let i = 0; i < 3; i++) flower(w, x + rr(-.14, .14), z + rr(-.14, .14), rr(.05, .09), [236, 206, 216], .011, 5, [150, 96, 84]); return 1; }); // 红杉酢浆草：三片一组的小叶子铺成毯子
  yield* G.scatter([-16.2, -7.2, C - 4, C + 4], 2600, 210, (x, z, y, u, v) => { const d = off(u, v - C); if (d < 1.12 || d > 1.62 || !clear(u, v - C) || noise(x * 1.1 + 3, 7, z * 1.1) < .56) return 0; for (let i = 0; i < 5; i++) reed(w, x + rr(-.10, .10), z + rr(-.10, .10), rr(.22, .55)); return 1; });
  yield* G.pebbles(h, [-20, -7, C - 3, C + 3.4], 9000, 900, (x, z, y, u, v) => off(u, v - C) < 1.5);
}
// 水声：一直在淌，忽远忽近
export function sound(E, z) { if (E.t < (z.next ??= E.t + .3)) return; const t = rr(.25, .7); z.next = E.t + t * .55; E.splash(rr(.025, .06), rr(620, 1900), t); }
export default { id: 'creek', name: '小溪', wade: .3, start: [-10.6, 1.5], raw, tint, grain, stone, spots, lights, build, fill, sound };
