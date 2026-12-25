// 沙底：沉船滩外面的浅海。一大片沙，一只大铁锚，一只半埋的货柜，还有从船上掉下来的棋盘。
import { K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, mix, rockAt, SOLID } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { pebbles } from '../growth.js';
import { sheet, at, YAW, digits, lantern } from '../props.js';
import { floor, sand, grain as ripples, reefy, turf, snow } from './sea.js';

const C = V0 + ZW * 1.5; // 这块地正中间的 v
const spots = [
  { id: 'board', name: '掉进海里的棋盘', u: 10.0, v: C + 2.2, ru: .8, rv: 1.1, rim: -1.34, h: 2.1, el: .92, stand: [8.8, C + 1.7] },
  { id: 'pens', name: '海笔', u: 13.6, v: C + 3.6, ru: .8, rv: 1.2, rim: -1.24, h: 2.2, el: .66, stand: [12.4, C + 3.2] },
  { id: 'pit', name: '沙坑', u: 14.4, v: C - 2.6, ru: .8, rv: 1.0, rim: -1.38, h: 2.6, el: .88, stand: [13.0, C - 2.2] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
export const BOARD = { u: P.board.u + .12, v: P.board.v + .22, yaw: .35, s: .74 };
// 鹰鳐挖出来的坑：圆圆的，边上堆着一圈沙
export const PITS = [[P.pit.u, P.pit.v, .72], [16.6, C - .2, .6], [12.0, C - 5.2, .55], [17.0, C + 5.0, .62], [11.6, C + 5.6, .5]];
const pit = (u, v) => { let d = 9; for (const [a, b, r] of PITS) d = Math.min(d, Math.hypot(u - a, (v - b) * .9) / r); return d; };
function raw(x, z, u, v) { const p = pit(u, v); return floor(x, z, -1.41) - .17 * sm(1, .3, p) + .055 * sm(1.6, 1.12, p) * sm(.86, 1.12, p) + .10 * sm(1.5, .2, Math.hypot((u - 8.9) / 1.5, (v - C + 3.4) / 1.9)); }
const tint = (x, y, z, ny, lv, u, v) => { const c = sand(x, y, z, u, [214, 198, 162], [180, 162, 128]); return mix(c, [146, 134, 112], sm(1.05, .4, pit(u, v)) * .6); };
const grain = (o, x, z, u, v, y) => { ripples(o, x, z, u); const p = sm(1.7, 1.1, pit(u, v)); o.bx *= 1 - p; o.bz *= 1 - p; };
const stone = (x, y, z, ny) => reefy([112, 106, 98], x, y, z, ny, .8);
const lights = [{ p: [0, 0, 0], c: [5.6, 2.6, .9], r: 3.4, on: n => .3 + .8 * n }];

const rust = { c: [150, 78, 46], d: [104, 58, 42], rust: .55, grain: .16, edge: .2 }, dark = { c: [30, 32, 34], d: [42, 44, 44] };
// 一只两米高的铁锚，一只爪子埋在沙里
function anchor(h) {
  at(h, 9.0, C - 3.4, -.10, .55, .20, -.30); h.cyl(.075, .058, 1.78, rust, .028); h.in(0, 1.70, 0, 0, Math.PI / 2).in(0, -.55, 0).cyl(.042, .042, 1.10, rust, .026).out().out(); for (const s of [-1, 1]) h.in(0, 1.70, s * .56).ball(.062, .062, .062, rust, .024).out();
  { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 6.2832; p.push([Math.cos(t) * .13, 1.92 + Math.sin(t) * .13, 0]); } h.tube(p, .026, rust, .026); }
  for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([s * .62 * Math.sin(t * 1.45), .02 + .50 * Math.pow(t, 2.2), 0]); } h.tube(p, .062, rust, .028); const [x, y] = p[8]; sheet(h, 11, 13, (a, b) => [x - s * .02 + s * (a - .5) * .12 - s * .10 * b, y - .16 + b * .36, (a - .5) * .34 * (1 - b * .85)], rust, s); sheet(h, 11, 13, (a, b) => [x + s * .02 + s * (a - .5) * .12 - s * .10 * b, y - .16 + b * .36, (a - .5) * .34 * (1 - b * .85)], rust, -s); }
  h.out(); const [x, z] = XZ(9.0, C - 3.4); SOLID.push({ x, z, r: .42 });
  // 锚链：一环一环，弯弯曲曲往岸上去
  let a = 2.5, u = 8.7, v = C - 3.2; for (let i = 0; i < 40; i++) { a += rr(-.22, .22) + .05 * Math.sin(i * .4); u += Math.cos(a) * .098; v += Math.sin(a) * .098 * (i % 26 < 18 ? 1 : -.6); if (u < 6.4) break; const [X, Z] = XZ(u, v), y = height(X, Z) + .012, p = []; h.in(X, y + .010, Z, YAW - a + (i % 2 ? .1 : -.1), i % 2 ? 1.25 : .2); for (let k = 0; k <= 9; k++) { const t = k / 9 * 6.2832; p.push([Math.cos(t) * .034, 0, Math.sin(t) * .062]); } h.tube(p, .013, rust, .018); h.out(); }
}
// 半埋的货柜：波纹铁皮，一扇门开着，里面有盏没灭的灯
export const BOX = { u: 11.7, v: C - .7, yaw: -.62 };
function container(h) {
  const skin = { c: [196, 96, 52], d: [168, 78, 46], rust: .38, edge: .2, grain: .10 }, inn = { c: [74, 62, 52], d: [54, 48, 44], rust: .3 }, frame = { c: [150, 74, 46], d: [116, 62, 44], rust: .5, edge: .3 }, L = 2.5, W = 1.16, H = 1.14, cor = (a, L) => .020 * Math.sign(Math.sin(a * L * 34)) * Math.min(1, Math.abs(Math.sin(a * L * 34)) * 2.2);
  at(h, BOX.u, BOX.v, -.34, BOX.yaw, .07, .13); const nu = Math.round(L / .034), nv = Math.round(H / .034), hole = (a, b) => noise(a * 11, b * 5, 8) > .80;
  for (const s of [-1, 1]) { sheet(h, nu, nv, (a, b) => [(a - .5) * L, b * H, s * (W / 2 + cor(a, L))], (a, b) => hole(a, b * 2 + s) ? null : [skin, Math.sin(a * L * 34) > 0 ? 1 : .74], s); sheet(h, nu, nv, (a, b) => [(a - .5) * L, b * H, s * (W / 2 - .03 + cor(a, L))], (a, b) => hole(a, b * 2 + s) ? null : [inn, .9], -s); }
  sheet(h, nu, Math.round(W / .034), (a, b) => [(a - .5) * L, H + cor(a, L) * .7, (b - .5) * W], (a, b) => hole(a, b + 7) ? null : [skin, Math.sin(a * L * 34) > 0 ? 1.04 : .78], -1); sheet(h, nu, Math.round(W / .036), (a, b) => [(a - .5) * L, H - .03, (b - .5) * W], (a, b) => hole(a, b + 7) ? null : [inn, .8], 1); sheet(h, Math.round(W / .034), nv, (a, b) => [-L / 2, b * H, (a - .5) * W], [skin, .9][0], -1); sheet(h, nu, Math.round(W / .04), (a, b) => [(a - .5) * L, .02, (b - .5) * W], inn, -1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) h.in(x * L / 2, 0, z * W / 2).box(.08, H + .02, .08, frame, .030).out(); for (const y of [0, H]) for (const z of [-1, 1]) h.in(0, y - .02, z * W / 2).box(L, .07, .07, frame, .032).out(); h.in(L / 2, H - .02, 0).box(.07, .07, W, frame, .032).out();
  // 一扇门掉在沙上，一扇敞着
  h.in(L / 2, 0, W / 2, -.95).in(0, .02, .29); sheet(h, 4, nv, (a, b) => [(a - .5) * .04, b * (H - .06), -.28], skin, 1); sheet(h, 17, nv, (a, b) => [.02 + cor(a, .56) * .5, b * (H - .06), (a - .5) * .56], (a, b) => [skin, Math.sin(a * 19) > 0 ? 1 : .8], -1); sheet(h, 17, nv, (a, b) => [-.02 + cor(a, .56) * .5, b * (H - .06), (a - .5) * .56], (a, b) => [inn, 1], 1); for (const z of [-.12, .12]) h.in(.05, .02, z).cyl(.014, .014, H - .1, dark, .022).out(); h.out().out();
  for (const s of [1]) { h.in(-.35, .40, s * (W / 2 + .034)); digits(h, '7429', .30, [236, 222, 190]); h.out(); } lights[0].p = lantern(h, .55, H - .22, 0, 1.5, 2);
  h.in(-.55, .02, .12, .3).box(.42, .34, .36, { c: [150, 120, 84], d: [110, 90, 68], grain: .16 }, .030).out(); h.in(-.1, .02, -.26, -.5).box(.34, .26, .30, { c: [92, 112, 104], d: [74, 90, 86], rust: .2 }, .028).out(); h.out();
  for (const t of [-.95, -.35, .25, .85]) { const c = Math.cos(BOX.yaw), s = Math.sin(BOX.yaw), [x, z] = XZ(BOX.u - t * s, BOX.v + t * c); SOLID.push({ x, z, r: .56 }); }
}
// 棋盘：八乘八格，一半已经埋进沙里；旁边散着几颗棋子
function board(h) {
  const { u, v, yaw, s } = BOARD, wood = { c: [120, 82, 52], d: [92, 66, 48], grain: .14 }; at(h, u, v, .012, yaw, .03, .02); h.in(0, 0, 0).box(s + .08, .026, s + .08, wood, .018).out(); const n = 64, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = (i / 8 | 0) + (j / 8 | 0) & 1, X = (i + .5) * q - s / 2, Z = (j + .5) * q - s / 2; if (noise(X * 3 + 5, 1, Z * 3) + (X + Z) * .22 > .74) continue; const c = a ? [38, 34, 34] : [226, 214, 184], k = rr(.93, 1.05); h.push(X, .030, Z, 0, 1, 0, 1, 0, 0, q * .86, q * .86, c[0] * k, c[1] * k, c[2] * k, 0, K.HARD, 0); } h.out();
  for (const [a, b, c, r, k] of [[-.52, .30, 1, 1.4, 0], [-.46, .50, 0, .2, 1], [.55, -.48, 1, 0, 2], [-.62, -.16, 0, 1.5, 0], [.34, .60, 0, 1.45, 2]]) { const col = c ? { c: [44, 40, 40], d: [30, 28, 30] } : { c: [232, 220, 192], d: [200, 186, 158] }; at(h, u + a, v + b, .015, a * 9, r, 0); h.cyl(.036, .030, .02, col, .010).in(0, .02, 0).cyl(.022, .013, .055, col, .010, 0).in(0, .055, 0); if (k === 0) h.ball(.019, .019, .019, col, .009); else if (k === 1) h.cyl(.018, .022, .03, col, .009); else h.cyl(.018, .006, .045, col, .009); h.out().out().out(); }
}
function* build(g, h, w) {
  for (const a of [[15.9, C + 1.4, .46, .30, .42, .06, 601], [16.5, C + 1.9, .30, .22, .28, .04, 607], [9.9, C - 5.9, .36, .26, .32, .05, 613], [18.0, C - 3.0, .5, .34, .44, .08, 619]]) { rockAt(g, ...a); yield; }
  anchor(h); yield; container(h); yield; board(h); yield;
  // 从岸上那条船断下来的桅杆，斜插在沙里
  { const wood = { c: [112, 92, 70], d: [82, 68, 56], grain: .16, f: 3 }; at(h, 7.9, C + 5.0, -.2, .8, .95, .25).cyl(.075, .045, 3.3, wood, .034).in(0, 2.35, 0, 0, 0, Math.PI / 2).in(0, -.62, 0).cyl(.034, .034, 1.24, wood, .028).out().out(); const a = h.world(0, 3.1, 0), b = h.world(-.6, 2.35, 0); h.out(); const [x, z] = XZ(8.9, C + 6.1), rope = { c: [136, 122, 90], d: [104, 94, 72] }; h.cable([a.x, a.y, a.z], [x, height(x, z), z], .12, .010, rope); h.cable([b.x, b.y, b.z], [x - .5, height(x - .5, z + .2), z + .2], .1, .010, rope); }
  yield* turf(w, [14.8, 18.6, C - 4, C + 2.6], 3000, 60, (x, z, y, u, v) => Math.hypot(u - 15.9, v - C - 1.4) < .55 || Math.hypot(u - 18, v - C + 3) < .5);
  yield* pebbles(h, [6.6, 19, C - 7, C + 7], 3000, 190, (x, z, y, u, v) => rnd() < (pit(u, v) < 1.4 ? .9 : .13)); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 });
}
export default { id: 'flat', name: '沙底', start: [9.4, .2], raw, tint, grain, stone, spots, lights, build, soft: [170, 152, 120] };
