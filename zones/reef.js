// 退潮礁：层状砂岩，大大小小的潮池。最早的那一块地。
import { K, noise, fbm, sm } from '../splat.js';
import { XZ, UV, HIGH, LOW, profile, height, pool, near, bands, sandstone, rockAt, clamp } from '../coast.js';
import * as G from '../growth.js';

// 能蹲下来看的地方。dep=0 的不是水池，是一面石壁
export const spots = [
  { id: 'big', name: '大池', u: .1, v: -.5, ru: 1.22, rv: 1.75, dep: .44, rim: .36, h: 3.0, el: .98, stand: [-1.35, -.9] },
  { id: 'urchin', name: '海胆坑', u: 2.1, v: 2.85, ru: .85, rv: 1.1, dep: .36, rim: -.02, h: 2.3, el: .98, stand: [.9, 3.0] },
  { id: 'stone', name: '石头滩', u: 2.0, v: -3.1, ru: .8, rv: 1.15, dep: .22, rim: .06, h: 2.3, el: .92, stand: [.8, -3.3] },
  { id: 'splash', name: '浪花坑', u: -2.35, v: 1.95, ru: .52, rv: .85, dep: .17, rim: .93, h: 2.1, el: .92, stand: [-2.4, .8] },
  { id: 'mussel', name: '贻贝壁', u: 1.75, v: -.25, ru: .55, rv: 1.15, dep: 0, rim: .3, h: 2.0, el: .62, stand: [1.15, .95] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
export const PITS = [[-.45, -.45], [-.1, .1], [.32, -.38], [.42, .28], [-.38, .52], [.02, -.72], [.05, .66]].map(([a, b]) => XZ(P.urchin.u + a * P.urchin.ru, P.urchin.v + b * P.urchin.rv));

/* ---------- 地形 ---------- */
const prof = profile([[-9, -1.6], [-6.4, -1.3], [-5.6, 1.1], [-4.4, 1.42], [-3.2, 1.12], [-2.0, .86], [-1.3, .56], [.9, .36], [1.55, .30], [2.2, -.06], [3.1, -.24], [3.8, -.62], [4.9, -1.05], [6.4, -1.6], [9, -1.9]]);
// 岩层：一级一级的台阶，层面微微倾斜。别的石头地也用
export function strata(s, x, z, u, v) {
  // 边缘用折线状的噪声扭一下，断口才有棱角
  const jg = (Math.abs(noise(x * 1.7 + 3, 9, z * 1.7) - .5) * 1.5 + Math.abs(noise(x * 4.1, 6, z * 4.1) - .5) * .7), dip = .055 * v + .02 * u, st = .17, q = (s + dip) / st + jg, f = Math.floor(q), r = q - f; let h = s * .16 + ((f + sm(.78, 1, r)) * st - dip - .06) * .84;
  const q2 = (h + dip * 1.4) / .045 + noise(x * 2.4, 4, z * 2.4) * 2.2, f2 = Math.floor(q2); h += (((f2 + sm(.55, 1, q2 - f2)) * .045 - dip * 1.4 - noise(x * 2.4, 4, z * 2.4) * .099) - h) * .55;
  h += (fbm(x * 2.6, 3, z * 2.6) - .5) * .05;
  // 裂缝
  const c1 = Math.abs(noise(x * .75 + 20, 2, z * .75) - .5), c2 = Math.abs(noise(x * 1.3 + 40, 2, z * 1.3 + 7) - .5); return h - .12 * sm(.030, .008, c1) - .07 * sm(.034, .008, c2) * sm(.4, .55, noise(x * .6, 0, z * .6));
}
// 挖一个存得住水的坑
export function dig(h, p, x, z, u, v, n2 = noise(x * 1.1, 5, z * 1.1) - .5) {
  const a = (u - p.u) / p.ru, b = (v - p.v) / p.rv, d0 = Math.hypot(a, b); if (d0 > 2) return h;
  const an = Math.atan2(a, b), w = d0 + (noise(Math.cos(an) * 1.6 + p.u * 3, 7, Math.sin(an) * 1.6 + p.v) - .5) * .42 + (noise(x * 3.2, 1, z * 3.2) - .5) * .13;
  if (!p.dep) return h + (p.rim + n2 * .12 - h) * sm(1.15, .7, w);
  h += (p.rim + .035 + (noise(x * 1.9, 3, z * 1.9) - .4) * .07 - h) * sm(1.62, 1.08, w);
  return h - p.dep * (sm(1.02, .86, w) * .45 + sm(.80, .52, w) * .55) * (.86 + .28 * noise(x * 2.2, 8, z * 2.2));
}
function raw(x, z, u, v) {
  const n1 = fbm(x * .42 + 3, 1, z * .42) - .5, n2 = noise(x * 1.1, 5, z * 1.1) - .5, vv = clamp(v, -5.6, 5.6);
  let s = prof(u + n1 * 1.7 + .035 * vv * vv * Math.sign(u - .5) * .6 + (vv > 3 ? (vv - 3) * .3 : 0)) + n2 * .16;
  // 靠海的那一半两侧收进海里，和邻居之间留出小海湾；靠岸的一半一直连过去
  const e = Math.abs(v + n1 * 2.2) / 5.3, sea = sm(-2.4, .3, u); s -= (.85 * sm(.60, .84, e + n2 * .3) * sm(-.2, .8, s) + .35 * sm(.60, .84, e + n2 * .3) + 1.6 * sm(.92, 1.26, e + n2 * .25)) * sea;
  let h = strata(s, x, z, u, v);
  // 浪沟：从海里一直切到贻贝壁脚下
  h = Math.min(h, h + (-.86 - h) * sm(.52, .24, Math.abs(v - 1.12 - .22 * Math.sin(u * 2.3)) + (noise(x * 3, 2, z * 3) - .5) * .22) * sm(1.35, 1.9, u));
  for (const p of spots) h = dig(h, p, x, z, u, v, n2);
  for (const [px, pz] of PITS) { const d = Math.hypot(x - px, z - pz); if (d < .2) h -= .055 * sm(.115, .06, d); }
  return h;
}

/* ---------- 颜色和长在上面的东西 ---------- */
const muss = (x, y, z) => { const [u, v] = UV(x, z), e = noise(x * 2.2, 6, z * 2.2) * .6 + noise(x * 7, 6, z * 7) * .4; return pool(x, z) > -8 || near(x, z, 1.1) ? 0 : sm(.02, .05, y - .03 * e) * sm(.44, .40, y + .05 * e) * sm(1.55, 1.3, Math.abs(v + .35) + e * .3) * sm(.9, 1.1, u) * sm(3, 2.6, u) * sm(.30, .36, e); };
const tint = (x, y, z, ny, lv, u, v) => { const [c, b] = sandstone(x, y, z, ny); return bands(c, x, y, z, ny, lv, b, y > 0 && u > .8 && u < 3.1 ? muss(x, y, z) : 0); };

const lights = [{ p: [0, 0, 0], c: [.5, 1.25, 1.35], r: 3.2, on: n => .55 + .5 * n }, { p: [0, 0, 0], c: [5.6, 2.7, .9], r: 5.5, lamp: 1 }];
/* 人造物：验潮箱、水尺、马灯、桶 */
function props(h) {
  const rust = { c: [150, 146, 128], d: [118, 118, 104], rust: .36, edge: .25, grain: .1 }, pole = { c: [104, 74, 56], d: [74, 58, 50], rust: .5 }, wood = { c: [132, 112, 86], d: [98, 84, 66], grain: .2 }, dark = { c: [34, 38, 38], d: [44, 46, 44] };
  let [x, z] = XZ(-2.55, -2.1), y = height(x, z); const yaw = Math.PI / 4;
  h.in(x, y - .1, z, yaw).cyl(.028, .026, .95, pole, .014); h.in(0, .86, 0).box(.40, .32, .24, rust, .013).in(0, .32, 0).box(.46, .025, .30, pole, .014).out().in(0, .055, .122).box(.29, .215, .012, dark, .012).out();
  for (let j = 0; j < 24; j++) for (let i = 0; i < 40; i++) h.push((i + .5) / 40 * .25 - .125, .072 + (24 - j - .5) / 24 * .175, .137, 0, 0, 1, 1, 0, 0, .0036, .0042, i, j, 0, 0, K.SCREEN, 0);
  h.in(.14, .345, -.05).cyl(.006, .004, .5, pole, .012, 0).in(0, .5, 0).ball(.014, .014, .014, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .01).out().out().out(); lights[0].p = h.world(0, 1.04, .3).toArray(); h.out();
  h.tube([[x - .02, y + .86, z - .05], [x - .2, y + .35, z - .1], [x - .1, y + .02, z + .25], [x + .15, height(x + .15, z + .55) + .015, z + .55]], .009, dark, .014);
  // 水尺：一格 10 厘米
  [x, z] = XZ(3.3, .95); h.in(x, LOW - .3, z, yaw).in(0, 0, -.018).box(.05, 1.75, .03, pole, .016).out(); const T = 1.7, n = 17; for (let i = 0; i < n; i++) for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) { const xx = (a + .5) / 7 * .11 - .055, yy = (i + (b + .5) / 8) * T / n, red = i % 2 ? a < 4 : a >= 4 && b < 4, sl = yy < .75 ? .72 : 1; h.push(xx, yy, .004, 0, 0, 1, 1, 0, 0, .0125, .0100, (red ? 178 : 208) * sl, (red ? 58 : 204) * sl, (red ? 46 : 186) * sl * (yy < .75 ? .9 : 1), 0, K.HARD, 0); } h.out();
  // 马灯
  [x, z] = XZ(-1.75, -2.75); y = height(x, z) - .01; const br = { c: [110, 88, 52], d: [78, 62, 44], edge: .4 }; h.in(x, y, z, .4).cyl(.06, .055, .035, br, .011).in(0, .035, 0).cyl(.036, .036, .085, { c: [255, 196, 104], k: K.GLOW, a: 1 }, .010).out().in(0, .12, 0).cyl(.055, .028, .035, br, .011).out(); for (const a of [0, 1.57, 3.14, 4.71]) h.in(Math.cos(a) * .046, .03, Math.sin(a) * .046).cyl(.004, .004, .1, br, .01, 0).out(); h.tube([[-.05, .14, 0], [-.045, .2, 0], [0, .225, 0], [.045, .2, 0], [.05, .14, 0]], .004, br, .01); h.out(); lights[1].p = [x, y + .18, z];
  // 铁皮桶和捞网
  [x, z] = XZ(-2.05, -1.35); y = height(x, z) - .012; h.in(x, y, z).cyl(.10, .125, .21, { c: [112, 128, 134], d: [88, 102, 110], rust: .22, edge: .3 }, .012, 1).in(0, .13, 0).cyl(.112, .112, .002, { c: [44, 62, 66] }, .013, 2).out(); h.tube([[-.122, .2, 0], [-.11, .1, .09], [0, .055, .135], [.11, .1, .09], [.122, .2, 0]], .004, pole, .01); h.out();
  h.seg([x + .12, y + .02, z - .28], [x + .1, y + .28, z + .02], .010, .010, wood, .012, true); h.seg([x + .12, y + .02, z - .28], [x + .16, y - .02, z - .72], .010, .010, wood, .012, true);
}
function* build(g, h, w) {
  const B = P.big, M = P.mussel, R = [-6, 6, -7, 7], R2 = [-3.2, 3.4, -4.6, 4.6];
  // 大石头：后面的岩堆、章鱼的石缝
  for (const a of [[-4.5, -2.7, .62, .55, .5, .12, 3], [-4.9, .3, .5, .38, .62, .08, 9], [-4.1, 2.9, .55, .42, .45, .08, 14], [-3.55, 3.6, .3, .22, .34, .04, 21], [-3.5, -3.6, .34, .26, .3, .04, 27], [3.5, -1.5, .42, .3, .36, .04, 33], [3.7, 1.35, .36, .28, .42, .0, 38], [4.6, -.6, .5, .36, .4, .05, 44], [B.u - .92, B.v + .62, .23, .17, .20, .02, 51], [B.u - .93, B.v + 1.10, .20, .19, .22, .02, 57], [B.u - 1.02, B.v + .86, .30, .085, .22, .235, 61, 0]]) { rockAt(g, ...a); yield; }
  props(h); yield;
  yield* G.barnacles(h, R, 72000, 7600); yield* G.mussels(h, [.9, 2.9, -2, 1.3], 60000, 1500, muss); yield* G.thrift(w, [[-4.3, -1.5, 1], [-4.0, .6, .8], [-4.75, 1.7, 1.1], [-3.7, -2.9, .7], [-4.9, -.5, .9]]);
  const M1 = (u, v, y) => Math.hypot(u - M.u, v - M.v) < 1.2 && y > .04, M2 = (u, v, y) => Math.hypot(u - M.u, v - M.v) < 1 && y > .02;
  yield* G.fucus(w, R, 22000, 380, M1); yield* G.ulva(w, R, 22000, 340, M2); yield* G.kelp(w, [1.5, 6, -7, 7], 9000, 100); yield* G.coralline(h, R2, 20000, 240); yield* G.pebbles(h, R2, 20000, 520, G.inPool);
}
export default { id: 'reef', name: '退潮礁', rock: 1, start: [-1.9, .25], raw, tint, spots, lights, build };
