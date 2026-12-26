// 灯塔崖：石拱湾背后那道石柱崖的顶上。一座矮墩墩的灯塔，草坡一直铺到崖边，崖沿的石柱头上挤满了海鸟。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, SOLID, rockAt } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { at, YAW, lantern, digits, sheet } from '../props.js';
import { bush, flower, turf, fence } from '../land.js';
import { cellAt } from './columns.js';
import arch, { topOf } from './arch.js';

const C = V0 + ZW * 3.5; // 这块地正中间的 v
export const TOWER = { u: -14.4, v: C + 1.3, H: 2.42 }; // 灯塔；H 是透镜离塔脚多高
const rim = (u, v) => topOf(cellAt(u, v)); // 崖沿的石柱是石拱湾那块地画的，海鸟直接站在柱子顶上
const spots = [
  { id: 'ledge', name: '海鸦的石台', u: -6.0, v: C - 3.35, ru: .55, rv: .85, dep: 0, rim: 3.30, h: 1.4, el: .58, stand: [-7.65, C - 3.3] },
  { id: 'gull', name: '海鸥的窝', u: -8.8, v: C + 3.0, ru: .45, rv: .65, dep: 0, rim: 3.24, h: 1.2, el: .70, stand: [-9.75, C + 2.1] },
  { id: 'burrow', name: '草坡上的洞', u: -10.9, v: C - 4.9, ru: .45, rv: .7, dep: 0, rim: 3.35, h: 1.45, el: .62, stand: [-10.35, C - 3.8] },
  { id: 'dudleya', name: '石头上的白花座', u: -8.0, v: C - .4, ru: .45, rv: .7, dep: 0, rim: 3.60, h: 1.15, el: .84, stand: [-9.1, C - .4] },
  { id: 'lens', name: '塔顶的透镜', up: 1, u: TOWER.u, v: TOWER.v, ru: .5, rv: .5, dep: 0, rim: 5.55, h: 2.3, el: .34, stand: [-12.6, C + 1.6] }
];
const ROCK = [-8.1, C - .4, .50, .20, .62, -.02, 613, 0]; // 粉叶草长在这块石头上
const P = Object.fromEntries(spots.map(p => [p.id, p])), HOLE = [P.burrow.u + .02, P.burrow.v]; // 海鹦的洞口
const path = b => -11.6 + .7 * Math.sin(b * .55 + .6); // 踩出来的小路
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .4 + 41, 3, z * .4) - .5, q = noise(x * 1.6, 8, z * 1.6) - .5; let h = 3.22 + n * .36 + q * .06 - .28 * sm(-4.6, -7, b) - 1.15 * sm(3.6, 7.2, b + n);
  h += .95 * sm(-16.6, -19.6, u + n) * sm(7.4, 4.0, b); h += (3.22 - h) * sm(1.7, 1.1, Math.hypot(u - TOWER.u, v - TOWER.v)); // 灯塔脚下是平的
  h += .52 * sm(1.35, .35, Math.hypot((u - P.burrow.u + .55) / 1.0, (v - P.burrow.v) / 1.25)); { const d = Math.hypot((u - HOLE[0]) / .22, (v - HOLE[1]) / .185); h -= .34 * sm(1.0, .45, d); } // 鼓起来的草坡，和海鹦挖的洞口
  h -= .035 * sm(.42, .16, Math.abs(u - path(b) - q * .2)); return h;
}
const tint = (x, y, z, ny, lv, u, v) => {
  const b = v - C, a = fbm(x * .8, 1, z * .8), m = noise(x * 3.0, 2, z * 3.0); let c = mix([118, 122, 68], [96, 104, 58], sm(.35, .65, a)); c = mix(c, [156, 144, 92], sm(.52, .72, fbm(x * .6 + 30, 3, z * .6)) * .75);
  const t = Math.min(Math.abs(u - path(b) + (m - .5) * .16), Math.hypot(Math.max(0, TOWER.u + 1 - u, u + 11.6), (v - TOWER.v) * 1.1)); c = mix(c, m > .55 ? [182, 164, 130] : [160, 142, 112], sm(.48, .30, t)); // 小路
  c = mix(c, [118, 116, 110], sm(-8.2, -7.3, u + (a - .5) * 1.6) * .85); c = mix(c, [128, 108, 80], sm(.90, .72, ny) * .8); { const d = Math.hypot((u - HOLE[0]) / .22, (v - HOLE[1]) / .185); c = mix(c, [52, 42, 34], sm(1.15, .7, d)); c = mix(c, [132, 108, 78], sm(2.1, 1.3, d) * sm(.8, 1.2, d) * sm(P.burrow.u - .1, P.burrow.u + .2, u)); } return c;
};
const grain = (o, x, z) => { const q = noise(x * 7, 2, z * 7) - .5, r = noise(x * 7 + 30, 2, z * 7) - .5; o.bx = q * .30; o.bz = r * .30; o.along = 1; o.su = 1.42; o.sv = 1.18; };
const stone = (x, y, z, ny) => { const a = fbm(x * 1.4, y * 1.4, z * 1.4); return mix(mix([92, 94, 98], [126, 118, 108], sm(.35, .65, a)), [198, 128, 52], sm(.56, .66, noise(x * 4, y * 4, z * 4)) * sm(.4, .8, ny) * .8); };
// 透镜十秒转一圈，前后各一道光，所以五秒闪一下。光柱是 main.js 画的
export const beam = { p: [0, 0, 0], turn: t => t * .62832 }, flash = t => { const c = Math.cos(beam.turn(t) - .785); return Math.pow(Math.abs(c), 14); }; // 正对着镜头那一下最亮
const lights = [{ p: [0, 0, 0], c: [7.0, 6.0, 4.0], r: 7.5, on: (n, t) => n * (.16 + flash(t)) }, { p: [0, 0, 0], c: [5.8, 3.0, 1.1], r: 5.0, lamp: 1 }];

function tower(h) {
  const wall = { c: [226, 220, 204], d: [196, 188, 168], grain: .06, f: 1.5, moss: .12, rust: .12 }, red = { c: [178, 62, 46], d: [146, 54, 44], rust: .24, edge: .2, grain: .06 }, iron = { c: [70, 70, 72], d: [92, 78, 66], rust: .3 }, dark = { c: [36, 42, 46], d: [46, 52, 54] }, step = { c: [150, 146, 138], d: [122, 120, 114], grain: .1 }, { u, v } = TOWER;
  at(h, u, v, 0); h.m.elements[13] = 3.18; h.cyl(1.16, 1.12, .16, step, .036, 2);
  // 塔身：上细下粗，刷白的灰泥一块块剥落，露出砖
  const N = 46, r = t => .98 - .20 * t; for (let i = 0; i < N; i++) { const t = (i + .5) / N, R = r(t), M = Math.round(6.283 * R / .036); for (let k = 0; k < M; k++) { const a = (k + rnd() * .4) / M * 6.283, s = Math.sin(a), c = Math.cos(a), g = noise(c * 2.2 + 4, t * 4, s * 2.2) * .7 + noise(c * 8, t * 14, s * 8) * .3, bare = g > .66; const row = Math.floor(t * 1.72 / .075), br = bare ? ((t * 1.72 / .075) % 1 < .16 || ((a * R / .16 + row * .5) % 1) < .10 ? .62 : 1) : 1; h.put(c * R, .16 + t * 1.72, s * R, c, .11, s, -s, 0, c, .040, .040, bare ? { c: [168, 92, 66], d: [140, 78, 60], grain: .12 } : wall, 9, br); } }
  // 门、窗、门牌
  h.in(.36, .16, .905, .38).box(.46, .96, .05, red, .030).in(.13, .46, .04).ball(.020, .020, .020, iron, .013).out().out(); h.in(.36, 1.12, .92, .38).box(.60, .07, .10, step, .030).out(); h.in(.42, -.02, 1.12, .38).box(.62, .10, .36, step, .032).out(); h.in(-.42, .98, .80, -.46).box(.24, .32, .02, { c: [255, 192, 112], k: K.GLOW, a: 3 }, .026).out(); for (const [x, y, a, b] of [[0, .95, .32, .04], [0, 1.30, .32, .04], [-.14, .97, .04, .36], [.14, .97, .04, .36], [0, .97, .025, .34]]) h.in(-.42, y, .80, -.46).in(x, 0, .014).box(a, b, .03, red, .024).out().out();
  h.in(-.33, .56, .885, -.34).box(.26, .16, .014, { c: [92, 98, 96], d: [74, 80, 78], edge: .2 }, .024).in(-.105, .035, .010); digits(h, '1871', .085, [222, 214, 190]); h.out().out();
  // 平台和栏杆
  h.in(0, 1.88, 0).cyl(1.02, 1.10, .08, red, .034, 3).out(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; h.in(Math.cos(a) * 1.03, 1.94, Math.sin(a) * 1.03).cyl(.011, .011, .36, iron, .020, 0).out(); } for (const y of [2.12, 2.30]) { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; p.push([Math.cos(a) * 1.03, y, Math.sin(a) * 1.03]); } h.tube(p, .010, iron, .024); }
  // 灯室：一圈玻璃，窗棂是红的；顶是个小尖帽
  h.in(0, 1.95, 0).cyl(.60, .60, .16, red, .032, 0).out(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; h.in(Math.cos(a) * .59, 2.10, Math.sin(a) * .59).cyl(.018, .018, .70, red, .022, 0).out(); } for (const y of [2.11, 2.80]) { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283; p.push([Math.cos(a) * .60, y, Math.sin(a) * .60]); } h.tube(p, .020, red, .026); }
  h.in(0, 2.82, 0).cyl(.72, .16, .34, red, .034, 0).in(0, .33, 0).ball(.13, .12, .13, red, .026).in(0, .10, 0).cyl(.012, .008, .46, iron, .020, 0).out().in(0, .50, 0, .6).box(.30, .012, .012, iron, .018).out().out().out(); h.in(0, 1.90, 0).cyl(.12, .10, .24, iron, .026).out();
  lights[0].p = h.world(0, 2.44, .9).toArray(); beam.p = h.world(0, TOWER.H, 0).toArray(); lights[1].p = lantern(h, .92, 1.30, 1.02, 1.7, 1); h.seg([.62, 1.50, .74], [.92, 1.44, 1.02], .014, .012, iron, .020, true); h.out(); const [x, z] = XZ(u, v); SOLID.push({ x, z, r: 1.08 });
}
function* build(g, h, w) {
  tower(h); yield;
  for (const a of [[-7.9, C + 1.4, .46, .32, .40, .02, 601], [-7.7, C - 5.7, .42, .30, .38, .02, 607], ROCK, [-17.6, C - 2.2, .7, .5, .6, .04, 619], [-17.2, C + 4.0, .56, .42, .5, .03, 625], [-9.2, C + 5.4, .40, .26, .34, .0, 631], [-13.2, C - 5.9, .46, .34, .42, .02, 637]]) { rockAt(g, ...a); yield; }
  const wood = { c: [148, 130, 104], d: [110, 96, 78], grain: .16, f: 4 }, iron = { c: [96, 80, 66], d: [72, 62, 56], rust: .5 }, red = { c: [178, 66, 48], d: [146, 56, 44], rust: .3, edge: .2 }, dark = { c: [34, 38, 40], d: [44, 48, 48] }, rope = { c: [156, 138, 98], d: [120, 102, 74] };
  /* ---------- 雾号：两只朝海的大喇叭，和它的小木屋 ---------- */
  { at(h, -12.4, C + 4.9, .0, .30); h.in(0, -.2, 0).box(.92, .98, .74, { c: [214, 206, 186], d: [180, 172, 152], grain: .07, rust: .14 }, .034).out(); sheet(h, 34, 32, (a, b) => [(a - .5) * 1.12, .80 + .30 * (1 - Math.abs(b - .5) * 2), (b - .5) * .96], (a, b) => [red, a * 11 % 1 < .1 ? .72 : 1], -1); h.in(-.14, 0, .38).box(.34, .60, .02, red, .030).out(); for (const q of [-.02, .30]) { h.seg([q + .10, .46, .34], [q + .10, .50, .72], .035, .040, iron, .024, true); sheet(h, 30, 16, (a, b) => { const r = .045 + .15 * b * b, t = a * 6.283; return [q + .10 + Math.cos(t) * r, .50 + Math.sin(t) * r + b * .04, .72 + b * .42]; }, (a, b) => [red, 1], -1); sheet(h, 26, 12, (a, b) => { const r = .040 + .14 * b * b, t = a * 6.283; return [q + .10 + Math.cos(t) * r, .50 + Math.sin(t) * r + b * .04, .72 + b * .42]; }, (a, b) => [dark, 1], 1); } h.out(); const [x, z] = XZ(-12.4, C + 4.9); SOLID.push({ x, z, r: .62 }); yield; }
  /* ---------- 信号桅：横桁上落着游隼 ---------- */
  { const [x, z] = XZ(...MAST), y = height(x, z); h.in(x, y - .1, z, YAW + .2); h.cyl(.060, .036, MAST_H + .3, wood, .030, 2); h.in(0, MAST_H - .35, .05).box(1.5, .06, .06, wood, .030).out(); h.in(0, MAST_H + .20, 0).ball(.05, .05, .05, red, .016).out(); for (const q of [-1, 1]) h.cable([q * .70, MAST_H - .32, .05], [q * .42, .12, .25], .06, .006, rope); h.in(.42, MAST_H - 1.0, .10).box(.30, .22, .010, { c: [206, 160, 62], d: [178, 82, 52], grain: .1 }, .022).out(); h.out(); SOLID.push({ x, z, r: .12 }); yield; }
  /* ---------- 崖边的绳栏、长椅、小路两头的木桩（白冠带鹀在上头唱歌） ---------- */
  yield* fence(h, [[-7.5, C + 2.0], [-7.6, C + 3.4], [-7.9, C + 4.8], [-8.6, C + 6.0]], .58); yield* fence(h, [[-18.8, C - 6.0], [-18.4, C - 4.0], [-18.7, C - 1.6], [-18.3, C + .8], [-18.6, C + 3.0], [-18.2, C + 5.0]], .80);
  for (const [u, v] of SONG) { const [x, z] = XZ(u, v), y = height(x, z); h.in(x, y - .1, z, .4, .04, -.03).cyl(.050, .042, .92, wood, .028, 2).out(); SOLID.push({ x, z, r: .1 }); }
  { at(h, -10.4, C + .9, 0, .1); h.in(0, .34, 0).box(1.05, .045, .30, wood, .032).out(); for (const q of [-.38, .38]) h.in(q, 0, 0).box(.07, .34, .26, wood, .034).out(); h.out(); const [x, z] = XZ(-10.4, C + .9); for (const q of [-.35, 0, .35]) { const [a, b] = XZ(-10.4, C + .9 + q); SOLID.push({ x: a, z: b, r: .2 }); } yield; }
  /* ---------- 草坡：风压着的短草，一丛丛海石竹、雏菊和羽扇豆 ---------- */
  const clear = (u, v, m = 1.3) => spots.some(p => !p.up && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m) || Math.hypot(u - TOWER.u, v - TOWER.v) < 1.25 || Math.abs(u - path(v - C)) < .34;
  yield* turf(w, [-20.4, -7.0, C - 7.2, C + 7.2], 26000, 2300, (x, z, y, u, v) => !clear(u, v, 1.0) && fbm(x * .7 + 20, 3, z * .7) > .33 && !(u > TOWER.u && u < -11.6 && Math.abs(v - TOWER.v) < .4) && .7 + .8 * noise(x * .8, 3, z * .8), { L: .115, n: 9, r: .06, c0: [80, 96, 46], c1: [188, 178, 100] });
  yield* G.grass(w, [-20.4, -16.4, C - 7, C + 7], 2400, 90, (x, z, y, u) => fbm(x * .7 + 33, 4, z * .7) > .46, { L0: .22, L1: .44, n: 26, r: .11, c0: [92, 98, 52], c1: [196, 180, 108] });
  yield* G.thrift(w, [[-7.7, C + .6, .9], [-7.9, C - 1.7, .8], [-8.3, C + 1.9, .9], [-8.6, C - 5.4, 1], [-7.6, C + 2.6, .8], [-9.9, C - 3.4, .8], [-9.0, C + 4.5, .9]]);
  yield* G.scatter([-17, -7.4, C - 7, C + 7], 2400, 130, (x, z, y, u, v) => { if (clear(u, v, 1.2) || y < 2.2 || fbm(x * .9 + 5, 2, z * .9) < .5) return 0; const t = rnd(); flower(w, x, z, rr(.08, .16), t < .5 ? [176, 140, 208] : t < .8 ? [240, 214, 92] : [238, 232, 214], .016, t < .5 ? 8 : 5); return 1; });
  for (const [u, b, r, H] of [[-13.4, -2.0, .55, .42], [-16.4, -5.6, .8, .6], [-16.0, 5.4, .75, .55], [-19.6, -2.8, .9, .7], [-19.8, 1.6, .9, .7], [-19.5, 5.6, .9, .65], [-19.7, -6.2, .8, .6]]) { const [x, z] = XZ(u, C + b), y = height(x, z); bush(w, x, y + H * .38, z, r, H, r * .92, 1450 * r * H + 220 | 0, .032, (t, q) => mix([70, 90, 60], q > .5 ? [146, 156, 104] : [108, 126, 78], sm(-.2, .7, t)), .22, -.4); for (let i = 0; i < 24 * r; i++) { const a = rr(0, 6.28), t = rr(.25, .95), q = Math.sqrt(1 - t * t), X = x + Math.cos(a) * q * r * .95, Y = y + H * .4 + t * H * .96, Z = z + Math.sin(a) * q * r * .88; for (let j = 0; j < 6; j++) w.push(X + rr(-.008, .008), Y + j * .015, Z + rr(-.008, .008), Math.cos(a) * .5, .7, Math.sin(a) * .5, 1, 0, 0, .013, .011, rr(118, 146), rr(96, 120), rr(186, 214), 1, K.LEAF, .3); } SOLID.push({ x, z, r: r * .72 }); yield; }
  // 崖沿上一滩滩的白，是鸟粪
  for (let i = 0; i < 520; i++) { const u = rr(-6.9, -5.2), v = C + rr(-6.0, .4), c = cellAt(u, v); if (noise(c.u * 2, 3, c.v * 2) < .34) continue; const [x, z] = XZ(u, v), y = rim(u, v), k = rr(.86, 1.02); h.push(x, y + .006, z, rr(-.1, .1), 1, rr(-.1, .1), 1, 0, 0, rr(.020, .044), rr(.016, .034), 222 * k, 218 * k, 204 * k, 0, K.HARD, 0); }
}
export const MAST = [-12.2, C - 3.0], MAST_H = 2.9, SONG = [[-9.7, C - 6.3], [-10.2, C + 6.4]];
export { rim, HOLE, ROCK };
export default { id: 'light', name: '灯塔崖', dry: 1, start: [-10.4, -.9], raw, tint, grain, stone, own: arch.own, beam, spots, lights, build, soft: [128, 114, 84] };
