// 海底泉：硫磺滩那条断层一直裂到水底下。缝里冒二十八度的热水，带着硫，石头上盖着一层白毯子。一艘小潜艇半埋在沙里，灯还亮着。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, lerp, rockAt, SOLID } from '../coast.js';
import { pebbles, scatter } from '../growth.js';
import { at, YAW } from '../props.js';
import { floor, sand, grain as ripples, reefy, eelgrass, ribbon, turf, snow } from './sea.js';

const C = 42;
export const rift = u => C + .2 + .55 * Math.sin((u - 9) * .55), PATCH = { u: 9.98, b: -1.90 }, NOOK = { u: 9.36, b: -1.92 }, CUT = { u: 12.7, b: -3.6, w: .92, H: .50 }, DISH = { u: 15.4, b: 2.9, R: .36 }, SUB = { u: 8.5, b: 3.3, yaw: -1.04 };
export const MOUTH = [[10.24, .02], [10.70, -.05], [11.08, .05]]; // 三个冒热水的口子：[u, 偏离石缝多少]
const spots = [
  { id: 'chim', name: '冒热水的口子', u: 10.66, v: rift(10.66), ru: .5, rv: .7, rim: -1.36, h: 1.30, el: .80, stand: [9.75, C + 1.55] },
  { id: 'wool', name: '白菌席', u: 13.6, v: rift(13.6) + .30, ru: .5, rv: .7, rim: -1.08, h: 1.0, el: .56, stand: [12.75, C + 1.95] },
  { id: 'nook', name: '热水边的石缝', u: 9.76, v: C - 1.92, ru: .5, rv: .7, rim: -1.36, h: 1.18, el: .78, stand: [10.15, C - 3.25] },
  { id: 'mudcut', name: '海草底下的泥', u: CUT.u, v: C + CUT.b, ru: .4, rv: .6, rim: -1.17, h: .92, el: .50, stand: [12.75, C - 2.15] },
  { id: 'maze', name: '六间小屋', u: DISH.u, v: C + DISH.b, ru: .4, rv: .5, rim: -1.38, h: .98, el: .88, stand: [15.0, C + 1.75] }
];
// 离裂缝多近，1 就在缝上；热水边那一小片白毯子也算
export const near = (x, z, u, v) => Math.max(u < 8.2 || u > 16.2 ? 0 : sm(.78, .10, Math.abs(v - rift(u)) + (noise(x * 2.6, 6, z * 2.6) - .5) * .44) * sm(8.2, 9.2, u) * sm(16.2, 15.0, u), sm(.62, .20, Math.hypot(u - PATCH.u, (v - C - PATCH.b) * .8) + (noise(x * 3, 4, z * 3) - .5) * .20));
export const white = (x, z, u, v) => { const n = near(x, z, u, v); return n * sm(.36, .52, noise(x * 3.6 + 8, 3, z * 3.6) * .75 + noise(x * 9, 5, z * 9) * .25 + n * .26); };
function raw(x, z, u, v) {
  const d = Math.abs(v - rift(u)), on = sm(8.0, 9.2, u) * sm(16.4, 15.2, u); let h = floor(x, z, -1.42) + on * sm(1.25, .35, d) * (.06 + .09 * noise(x * 1.5, 7, z * 1.5)); h -= on * .13 * sm(.12, .03, d + (noise(x * 5, 2, z * 5) - .5) * .05);
  for (const p of [CUT, DISH]) h = lerp(h, -1.42, sm(.75, .45, Math.hypot(u - p.u, v - C - p.b))); return h;
}
const tint = (x, y, z, ny, lv, u, v) => {
  let c = sand(x, y, z, u, [176, 162, 132], [134, 122, 100]); const n = near(x, z, u, v), m = noise(x * 6, 3, z * 6); c = mix(c, reefy([96, 92, 88], x, y, z, ny, .5), sm(1.35, .8, Math.abs(v - rift(u)) + (noise(x * 2, 1, z * 2) - .5) * .6) * sm(8, 9, u) * sm(16.4, 15.4, u));
  c = mix(c, [42, 44, 46], sm(.04, .36, n) * .88); return mix(c, m > .5 ? [206, 206, 194] : [168, 172, 162], sm(.28, .58, white(x, z, u, v)));
};
const grain = (o, x, z, u, v) => { ripples(o, x, z, u); if (near(x, z, u, v) > .06 || Math.abs(v - rift(u)) < 1) { o.bx = (noise(x * 10, 3, z * 10) - .5) * .5; o.bz = (noise(x * 10 + 40, 3, z * 10) - .5) * .5; o.su = o.sv = 1.05; o.along = 0; } };
const stone = (x, y, z, ny) => reefy([100, 96, 92], x, y, z, ny, .8);
const lights = [{ p: [0, 0, 0], c: [5.8, 4.6, 2.6], r: 4.2, on: n => .5 + .8 * n }, { p: [0, 0, 0], c: [.9, 2.6, 2.4], r: 2.4, on: n => .3 + .7 * n }];

const hull = { c: [206, 152, 62], d: [168, 118, 52], rust: .34, grain: .10, f: 3 }, band = { c: [214, 208, 190], d: [172, 164, 148], rust: .22, grain: .1, f: 4 }, iron = { c: [96, 78, 66], d: [74, 62, 56], rust: .5 }, dark = { c: [30, 34, 36], d: [44, 48, 50] };
function* sub(h) { // 小潜艇：一个人坐的那种，圆窗朝前，屁股埋在沙里
  const { u, b, yaw } = SUB, L = 1.9, R = .35, sp = .030; at(h, u, C + b, .20, yaw, .10, .10); const r = t => R * (t < .16 ? Math.sqrt(1 - ((.16 - t) / .20) ** 2) : t > .62 ? 1 - .72 * ((t - .62) / .38) ** 1.6 : 1);
  for (let i = 0; i < L / sp; i++) { const t = (i + .5) * sp / L, q = r(t), nz = -(r(Math.min(1, t + .02)) - r(Math.max(0, t - .02))) / (.04 * L), z = L * (.5 - t), n = Math.round(6.283 * q / sp); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * .5) / n * 6.283, x = Math.cos(a), y = Math.sin(a); h.put(x * q, y * q, z, x, y, -nz * -1, -y, x, 0, sp * 1.12, sp * 1.12, t > .30 && t < .38 || t > .60 && t < .63 ? band : hull); } if (i % 8 === 0) yield; }
  for (const t of [.20, .46, .74]) { const q = r(t) + .012, p = []; for (let j = 0; j <= 28; j++) { const a = j / 28 * 6.283; p.push([Math.cos(a) * q, Math.sin(a) * q, L * (.5 - t)]); } h.tube(p, .016, iron, .026); } yield;
  h.in(0, R * .92, .08).cyl(.150, .150, .10, band, .026, 1).in(0, .10, 0).cyl(.165, .150, .024, iron, .024, 1).out().out(); // 顶上的舱口
  { const Z = L / 2 + .045; for (let i = 0; i < 260; i++) { const f = Math.sqrt((i + .5) / 260), a = i * 2.39996, x = Math.cos(a) * f, y = Math.sin(a) * f, k = 1.1 - .5 * f; h.push(x * .21, y * .21 + .02, Z + .05 * (1 - f * f), x * .5, y * .5, .9, 1, 0, 0, .026, .024, 70 * k, 150 * k, 150 * k, 1, K.GLOW, 0); } const p = []; for (let j = 0; j <= 24; j++) { const a = j / 24 * 6.283; p.push([Math.cos(a) * .225, Math.sin(a) * .225 + .02, Z]); } h.tube(p, .022, iron, .024); } // 圆窗，里头的仪表还亮着
  for (const s of [-1, 1]) { h.in(s * .34, .10, L * .36).cyl(.05, .062, .13, iron, .022, 2).out(); h.seg([s * .22, .16, L * .30], [s * .34, .15, L * .36], .016, .016, iron, .022, true); for (let i = 0; i < 26; i++) { const f = Math.sqrt((i + .5) / 26) * .058, a = i * 2.4; h.push(s * .34 + Math.cos(a) * f, .165 + Math.sin(a) * f, L * .36 + .068, 0, 0, 1, 1, 0, 0, .024, .022, 255, 236, 176, 2, K.GLOW, 0); } h.in(s * .24, -.33, 0).box(.05, .05, 1.5, iron, .032).out(); } // 两盏前灯，两条滑橇
  h.tube([[.22, -.12, L * .44], [.30, -.10, L * .56], [.26, -.20, L * .68], [.20, -.24, L * .74]], .020, iron, .022); for (const s of [-1, 1]) h.seg([.20, -.24, L * .74], [.20 + s * .03, -.27, L * .80], .010, .006, iron, .016, true); // 夹东西的铁手
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .5; h.in(Math.cos(a) * .10, Math.sin(a) * .10, -L / 2 - .03, 0, 0, a).box(.16, .012, .07, dark, .024).out(); }
  lights[0].p = h.world(0, .05, L * .5 + .75).toArray(); h.out(); const c = Math.cos(yaw), s = Math.sin(yaw); for (const q of [-.8, -.4, 0, .4, .8]) { const [x, z] = XZ(u + c * q, C + b + s * q); SOLID.push({ x, z, r: .38 }); } yield;
}
function* build(g, h, w) {
  for (const a of [[9.02, -2.62, .44, .34, .40, .04, 941], [9.00, -1.22, .40, .34, .38, .04, 943], [12.1, 1.75, .40, .28, .34, .04, 945], [15.9, -1.6, .52, .36, .46, .05, 947], [17.4, 1.2, .40, .28, .36, .04, 949], [7.7, -.6, .38, .30, .36, .04, 951], [16.9, 4.7, .36, .26, .34, .04, 953], [8.2, -4.9, .44, .32, .42, .05, 955]]) { rockAt(g, a[0], C + a[1], ...a.slice(2)); yield; }
  yield* sub(h);
  // 从潜艇拖出来的缆，断在泉眼边上
  { const p = (u, b) => { const [x, z] = XZ(u, C + b); return [x, height(x, z) + .02, z]; }; h.tube([p(9.4, 2.5), p(9.9, 2.2), p(10.6, 2.35), p(11.2, 1.95), p(11.5, 1.45)], .013, dark, .022); } yield;
  const R = [6.8, 19, C - 6.6, C + 5], keep = (u, v) => Math.hypot(u - CUT.u - .1, v - C - CUT.b) > .75 && Math.hypot(u - DISH.u, v - C - DISH.b) > .6 && Math.hypot(u - SUB.u, v - C - SUB.b) > 1.2;
  yield* eelgrass(w, [10.4, 12.75, C - 5.9, C - 2.3], 9000, 520, (x, z, y, u, v) => near(x, z, u, v) > .02 ? 0 : sm(1.9, 1.1, Math.hypot((u - 11.7) / .8, v - C - CUT.b)) * (Math.abs(v - C - CUT.b) < .62 && u > 12.48 ? 0 : 1), .30, .56);
  yield* turf(w, R, 6000, 170, (x, z, y, u, v) => keep(u, v) && near(x, z, u, v) < .02 && Math.abs(v - rift(u)) < 1.5); yield* pebbles(h, R, 6000, 420, (x, z, y, u, v) => keep(u, v) && near(x, z, u, v) < .3 && rnd() < .15 + sm(1.6, .9, Math.abs(v - rift(u))));
  // 白毯子上一根根的菌丝，顺着水漂
  yield* scatter([8, 16.4, C - 2.8, C + 1.6], 14000, 760, (x, z, y, u, v) => { if (white(x, z, u, v) < .5) return 0; for (let i = 0; i < 6; i++) { const X = x + rr(-.04, .04), Z = z + rr(-.04, .04), a = rr(0, 6.28), k = rr(.86, 1.02); ribbon(w, X, height(X, Z) - .004, Z, rr(.035, .10), .0062, [186, 188, 176], [226, 226, 212], k, [Math.cos(a) * .7, Math.sin(a) * .7], .020); } return 1; });
  for (let i = 0; i < 90; i++) { const u = lerp(8.9, 15.4, rnd()), v = rift(u) + rr(-.05, .05), [x, z] = XZ(u, v), y = height(x, z); h.push(x, y, z, 0, 1, 0, 0, 0, 1, rr(.005, .010), rr(.005, .010), 200, 226, 224, 1, K.STEAM, rr(.5, .78) / 3); } yield; // 缝里一串串的气泡
  { const [x, z] = XZ(10.66, rift(10.66)); lights[1].p = [x, height(x, z) + .5, z]; }
  for (const q of [-.35, 0, .35]) { const [x, z] = XZ(CUT.u - .06, C + CUT.b + q); SOLID.push({ x, z, r: .18 }); } { const [x, z] = XZ(DISH.u, C + DISH.b); SOLID.push({ x, z, r: DISH.R + .06 }); }
  snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 5 }, 560);
}
export function sound(E, z) { if (E.t < (z.next ??= E.t + .5)) return; z.next = E.t + rr(.18, .7); E.blip(rr(160, 340), rr(.03, .07), rr(380, 620), rr(.05, .13)); }
export default { id: 'vent', name: '海底泉', start: [13.3, 2.5], raw, tint, grain, stone, spots, lights, build, soft: [140, 132, 112], sound };
