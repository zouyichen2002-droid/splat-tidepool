// 海带林：退潮礁外面的浅海。一根根海带从石头上直奔水面，多出来的铺在水面上，像树冠。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, mix, sandstone, rockAt } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { scatter, pebbles } from '../growth.js';
import { floor, sand, grain as ripples, reefy, giant, turf, snow } from './sea.js';

const C = V0 + ZW * 2.5; // 这块地正中间的 v
const spots = [
  { id: 'hold', name: '海带根', u: 9.9, v: C - 2.6, ru: .62, rv: .85, rim: -.92, h: 1.5, el: .62, stand: [8.7, C - 2.9] },
  { id: 'sun', name: '石头台上的大海星', u: 13.0, v: C + 2.9, ru: .85, rv: 1.15, rim: -.84, h: 2.0, el: .76, stand: [11.8, C + 2.4] },
  { id: 'purse', name: '挂在海带上的小包', u: 12.4, v: C - 3.9, ru: .35, rv: .48, rim: -.74, h: 1.0, el: .46, stand: [11.6, C - 5.05] },
  { id: 'plot', name: '修剪过的红藻', u: 16.1, v: C - 2.35, ru: .55, rv: .75, rim: -.80, h: 1.4, el: .50, stand: [15.0, C - 3.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
// 露出沙子的礁石：几座台子，边上是一级一级的断口。[u, v, 半径u, 半径v, 高, 转角]
const REEF = [[9.6, C - 2.5, 1.7, 2.1, .46, .3], [13.0, C + 3.0, 1.6, 2.0, .58, -.2], [16.2, C - 2.2, 1.5, 2.2, .52, .1], [9.4, C + 4.6, 1.5, 1.4, .40, .5], [16.4, C + 4.8, 1.3, 1.5, .40, 0], [12.4, C - 5.2, 1.2, 1.3, .36, .8], [7.6, C + .9, 1.0, 1.2, .30, .2]];
const reef = (x, z, u, v) => { let m = 0; const w = (noise(x * 1.1, 7, z * 1.1) - .5) * .62 + (noise(x * 2.7, 3, z * 2.7) - .5) * .3; for (const [a, b, ru, rv, h, q] of REEF) { if (Math.abs(u - a) > 3.4 || Math.abs(v - b) > 3.6) continue; const c = Math.cos(q), s = Math.sin(q), d = Math.hypot(((u - a) * c + (v - b) * s) / ru, ((v - b) * c - (u - a) * s) / rv) + w * .55; m = Math.max(m, h * (.62 * sm(1.04, .92, d) + .38 * sm(.80, .62, d))); } return m; };
function raw(x, z, u, v) { const m = reef(x, z, u, v), q = noise(x * 1.6, 9, z * 1.6) - .5; return floor(x, z, -1.42) + m * (1 + q * .34) + (m > .05 ? (Math.abs(noise(x * 3.4, 4, z * 3.4) - .5) - .25) * .11 : 0); }
const tint = (x, y, z, ny, lv, u, v) => { const m = reef(x, z, u, v), s = sand(x, y, z, u, [190, 176, 142], [148, 134, 106]); if (m < .02) return mix(s, [96, 84, 58], sm(.50, .62, fbm(x * .9 + 20, 1, z * .9)) * .4); const [c] = sandstone(x, y, z, ny); return mix(mix(s, [70, 60, 46], .4), reefy(c, x, y, z, ny), sm(.03, .10, m)); };
const grain = (o, x, z, u, v, y) => { if (reef(x, z, u, v) < .03) return ripples(o, x, z, u); o.bx = (noise(x * 14, 3, z * 14) - .5) * .5; o.bz = (noise(x * 14 + 40, 3, z * 14) - .5) * .5; o.su = o.sv = 1; o.along = 0; };
const stone = (x, y, z, ny) => reefy(sandstone(x, y, z, ny)[0], x, y, z, ny);
// 每一棵海带长在哪：[u, v, 几根茎]。人要从中间游过去，所以一丛丛隔开
export const STAND = [[8.8, -3.7, 5], [11.3, -1.2, 6], [9.0, -1.2, 4], [11.7, -4.2, 5], [11.9, -5.6, 5], [13.6, -5.7, 4], [15.2, -.9, 6], [17.4, -4.2, 5], [13.8, -2.5, 4], [17.2, -.5, 4], [12.0, 1.7, 5], [14.0, 1.0, 6], [14.3, 5.0, 5], [12.4, 4.6, 4], [9.0, 4.0, 5], [10.1, 5.2, 6], [8.6, 5.6, 4], [16.0, 4.2, 5], [17.0, 5.4, 6], [15.6, 5.9, 4], [7.4, 1.3, 4], [17.8, 1.4, 5], [10.9, .1, 4], [18.4, -5.0, 4], [7.7, -5.4, 4], [10.3, -4.4, 5], [16.0, -4.7, 5], [15.0, 6.3, 5], [18.6, 2.9, 5], [18.6, -.2, 6], [13.2, .5, 4], [7.9, 3.0, 4], [11.2, 6.2, 5], [17.6, -5.9, 5], [9.0, -6.2, 5]];
const lights = [{ p: [0, 0, 0], c: [5.0, 2.7, 1.0], r: 3.6, on: n => .35 + .75 * n }];
function* build(g, h, w) {
  for (const a of [[8.0, C - 4.4, .52, .40, .46, .10, 701], [14.6, C + .3, .60, .42, .50, .08, 707], [11.2, C + 3.3, .38, .28, .34, .06, 713], [17.6, C + 3.3, .55, .42, .48, .10, 719], [10.7, C - 4.2, .32, .24, .30, .05, 727], [14.6, C - 4.6, .42, .30, .38, .08, 733]]) { rockAt(g, ...a); yield; }
  for (const [u, v, n] of STAND) { const [x, z] = XZ(u, C + v); giant(w, h, x, z, n); yield; }
  yield* turf(w, [6.6, 19, C - 7, C + 7], 9000, 520, (x, z, y, u, v) => reef(x, z, u, v) > .16 && Math.hypot(u - P.sun.u, v - P.sun.v) > .8 && Math.hypot(u - P.plot.u, v - P.plot.v) > .72 && fbm(x * 1.2 + 11, 1, z * 1.2) > .47);
  // 加里波第鱼修剪过的一块红藻：齐齐整整，一寸来高，中间一片黄色的卵
  yield* scatter([P.plot.u - .42, P.plot.u + .42, P.plot.v - .42, P.plot.v + .42], 5200, 1500, (x, z, y, u, v) => { const d = Math.hypot(u - P.plot.u, v - P.plot.v) + (noise(x * 6, 4, z * 6) - .5) * .10, e = Math.hypot((u - P.plot.u - .03) / .085, (v - P.plot.v + .02) / .125); if (d > .34) return 0; if (e < 1) { for (let i = 0; i < 4; i++) { const k = rr(.84, 1.04); h.push(x + rr(-.012, .012), y + rr(.008, .020), z + rr(-.012, .012), rr(-.4, .4), 1, rr(-.4, .4), 1, 0, 0, .0078, .0074, 255 * k, (i ? 172 : 206) * k, (i ? 34 : 84) * k, 0, K.BODY, 0); } return 1; } const a = rr(0, 6.28), k = rr(.78, 1.16), H = .030 * sm(.36, .24, d) + .010; for (let i = 0; i < 3; i++) { const f = (i + .5) / 3; w.push(x + Math.cos(a) * f * .010, y + f * H, z + Math.sin(a) * f * .010, 0, 1, 0, Math.cos(a) * .4, 1, Math.sin(a) * .4, H * .24, .0072, (112 + 88 * f) * k, (30 + 30 * f) * k, (44 + 26 * f) * k, 3, K.GRASS, .02); } return 1; });
  yield* pebbles(h, [6.6, 19, C - 7, C + 7], 3000, 160, (x, z, y, u, v) => reef(x, z, u, v) < .02 && rnd() < .3); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 }, 640);
}
export default { id: 'kelp', name: '海带林', rock: 1, start: [11.0, .9], raw, tint, grain, stone, spots, lights, build };
