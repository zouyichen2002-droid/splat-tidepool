// 海草床：海草湾外面的浅海。没过膝盖的海草一直铺到外面，草里立着一座还亮着灯的旧电话亭。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, SOLID, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { pebbles } from '../growth.js';
import { at, pole, digits } from '../props.js';
import { floor, sand, grain as ripples, eelgrass, snow } from './sea.js';

const C = V0 + ZW * .5; // 这块地正中间的 v
const spots = [
  { id: 'scallop', name: '扇贝', u: 9.3, v: C + 2.5, ru: .85, rv: 1.25, rim: -1.32, h: 1.75, el: .80, stand: [8.1, C + 2.1] },
  { id: 'nest', name: '草边的小窝', u: 12.9, v: C + 1.3, ru: .5, rv: .72, rim: -1.22, h: 1.12, el: .64, stand: [11.9, C + 1.0] },
  { id: 'hare', name: '海兔', u: 12.4, v: C - 3.9, ru: .7, rv: 1.0, rim: -1.30, h: 1.55, el: .76, stand: [11.4, C - 4.0] }
];
export const BOOTH = { u: 10.1, v: C - 1.5, yaw: .42 };
// 灰鲸侧着身子吸泥，留下的一个个长坑
export const PITS = [[17.2, C + 3.4, .5], [16.6, C - .6, -.3], [17.9, C - 4.3, .2], [15.4, C + 5.0, .9]];
const pit = (u, v) => { let d = 9; for (const [a, b, q] of PITS) { const c = Math.cos(q), s = Math.sin(q), x = u - a, y = v - b; d = Math.min(d, Math.hypot((x * c + y * s) / .62, (y * c - x * s) / 1.25)); } return d; };
const bare = (u, v, k = 1) => spots.some(p => Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < k) || Math.hypot(u - BOOTH.u, v - BOOTH.v) < .72 * k;
// 哪里有草，有多密
const lawn = (x, z, u, v) => bare(u, v, .92) || pit(u, v) < 1.25 ? 0 : sm(.41, .50, fbm(x * .42 + 8, 2, z * .42) + .16 * sm(14.5, 9.5, Math.abs(u - 11) + 9) - .1) * sm(6.6, 8.2, u) * sm(17.6, 15.2, u);
function raw(x, z, u, v) { const p = pit(u, v); return floor(x, z, -1.40) + .06 * lawn(x, z, u, v) - .15 * sm(1.05, .35, p) + .05 * sm(1.45, 1.1, p) * sm(.9, 1.1, p); }
const tint = (x, y, z, ny, lv, u, v) => { let c = sand(x, y, z, u, [196, 182, 146], [156, 142, 108]); c = mix(c, [92, 98, 64], lawn(x, z, u, v) * .62); return mix(c, [112, 104, 84], sm(1.1, .3, pit(u, v)) * .55); };
const grain = (o, x, z, u, v, y) => { ripples(o, x, z, u); const k = 1 - .8 * lawn(x, z, u, v); o.bx *= k; o.bz *= k; };
const lights = [{ p: [0, 0, 0], c: [1.1, 2.7, 2.5], r: 3.6, on: n => .55 + .75 * n }];

function booth(h) {
  const red = { c: [178, 62, 46], d: [140, 52, 44], rust: .22, edge: .2, grain: .1 }, dark = { c: [32, 38, 38], d: [42, 48, 46] }, grey = { c: [150, 154, 146], d: [118, 124, 118], rust: .18, edge: .3 }, green = { c: [96, 128, 92], d: [70, 100, 74], grain: .16, f: 6 }, W = .92, H = 2.16;
  at(h, BOOTH.u, BOOTH.v, -.06, BOOTH.yaw, .035, -.06);
  h.in(0, 0, 0).box(W + .10, .10, W + .10, grey, .030).out(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.in(a * W / 2, .08, b * W / 2).box(.075, H - .1, .075, red, .026).out();
  for (const y of [.62, 1.16, 1.70]) for (const [x, z, w, d] of [[0, -W / 2, W, .035], [-W / 2, 0, .035, W], [W / 2, 0, .035, W]]) h.in(x, y, z).box(w, .035, d, red, .026).out(); for (const [x, z, w, d] of [[0, -W / 2, W, .05], [-W / 2, 0, .05, W], [W / 2, 0, .05, W]]) h.in(x, .10, z).box(w, .30, d, red, .028).out();
  // 顶：一圈灯箱，还亮着
  h.in(0, H, 0).box(W + .12, .26, W + .12, red, .028).in(0, .26, 0).box(W - .10, .07, W - .10, red, .030).out().out(); for (const [y, r] of [[0, 1], [Math.PI / 2, 1], [Math.PI, 1], [-Math.PI / 2, 1]]) { h.in(0, H + .055, 0, y).in(0, 0, (W + .12) / 2 + .008).box(W * .84, .15, .010, { c: [150, 236, 214], k: K.GLOW, a: 2 }, .024).in(0, .028, .010); digits(h, '075', .095, [28, 60, 58]); h.out().out().out(); }
  h.in(0, H - .035, 0).box(W * .5, .03, W * .5, { c: [150, 236, 214], k: K.GLOW, a: 2 }, .030, '+').out(); lights[0].p = h.world(0, H - .35, .15).toArray();
  // 剩下的几块玻璃，稀稀拉拉的反光；一扇门歪着开
  const pane = (w, y0, y1) => { for (let i = 0; i < w * (y1 - y0) * 260; i++) { const a = rr(-w / 2, w / 2), b = rr(y0, y1); if (noise(a * 5 + y0 * 9, b * 5, 3) > .60) continue; h.put(a, b, 0, 0, 0, 1, .6, .8, 0, .030, .006, { c: [158, 206, 196], d: [120, 176, 172] }, 9, 1); } };
  for (const [y0, y1] of [[.66, 1.14], [1.20, 1.68]]) { h.in(-W / 2, 0, 0, -Math.PI / 2); pane(W - .1, y0, y1); h.out(); h.in(0, 0, -W / 2, Math.PI); pane(W - .1, y0, y1); h.out(); }
  h.in(W / 2, .08, W / 2, -1.15).in(.42, 0, 0); for (const x of [-.40, .40]) h.in(x, 0, 0).box(.06, H - .22, .035, red, .026).out(); for (const y of [0, .60, 1.15, 1.72, 1.88]) h.in(0, y, 0).box(.80, y ? .04 : .28, .030, red, .026).out(); pane(.74, .66, 1.13); h.out().out();
  // 话机：听筒掉下来，吊在线上
  h.in(0, 1.02, -W / 2 + .11).box(.34, .46, .15, dark, .020).in(0, .27, .078).box(.24, .11, .010, { c: [92, 214, 176], k: K.GLOW, a: 2 }, .017).out(); for (let i = 0; i < 12; i++) h.in((i % 3 - 1) * .058, .20 - (i / 3 | 0) * .044, .082).box(.036, .028, .010, grey, .014).out(); h.in(-.135, .10, .09).box(.045, .26, .035, grey, .016).out().out();
  { const p = [[-.12, 1.06, -W / 2 + .20]]; for (let i = 1; i <= 10; i++) p.push([-.12 - .10 * Math.sin(i * .3) + .012 * Math.sin(i * 2.4), 1.06 - i * .052, -W / 2 + .20 + .16 * Math.sin(i * .3)]); h.tube(p, .010, dark, .016); const q = p[10]; h.in(q[0], q[1] - .10, q[2], .4, .3, .5).box(.045, .20, .035, dark, .014).in(0, -.01, .025).box(.05, .05, .035, dark, .014).out().in(0, .16, .025).box(.05, .05, .035, dark, .014).out().out(); }
  // 从草里长上来的一层绿
  for (let i = 0; i < 900; i++) { const s = rnd() * 4 | 0, a = rr(-W / 2, W / 2), y = .08 + .9 * rnd() * rnd(), X = s < 2 ? (s ? 1 : -1) * (W / 2 + .045) : a, Z = s < 2 ? a : (s > 2 ? 1 : -1) * (W / 2 + .045); if (noise(X * 5, y * 4, Z * 5) < .46 || s === 3) continue; h.put(X, y, Z, s < 2 ? Math.sign(X) : 0, .3, s < 2 ? 0 : Math.sign(Z), 0, 1, 0, .026, .020, green); }
  h.out(); const [x, z] = XZ(BOOTH.u, BOOTH.v); SOLID.push({ x, z, r: .56 });
}
function* build(g, h, w) {
  booth(h); yield;
  /* 岸上那排电线杆的最后一根，倒了一半；电话线从它一直拖到亭子 */
  const wire = { c: [30, 34, 36], d: [40, 44, 44] }; { const r = pole(h, 9.3, C + 5.9, 2.9, [.24, -.20]); const [px, pz] = XZ(9.3, C + 5.9); SOLID.push({ x: px, z: pz, r: .13 }); const [a, b] = r.ends, [bx, bz] = XZ(BOOTH.u - .3, BOOTH.v + .55), p = [a]; for (let i = 1; i <= 12; i++) { const t = i / 12, x = lerp(a[0], bx, t) + .25 * Math.sin(t * 8), z = lerp(a[2], bz, t); p.push([x, Math.max(height(x, z) + .02, lerp(a[1], -1.4, Math.min(1, t * 2.6))), z]); } h.tube(p, .010, wire, .030); const q = [b]; for (let i = 1; i <= 7; i++) { const t = i / 7, [x, z] = XZ(9.3 + t * 2.4, C + 5.9 - t * .9); q.push([x, Math.max(height(x, z) + .02, lerp(b[1], -1.5, Math.min(1, t * 1.5))), z]); } h.tube(q, .010, wire, .030); }
  yield;
  yield* eelgrass(w, [6.8, 17.5, C - 7, C + 7], 26000, 3300, (x, z, y, u, v) => lawn(x, z, u, v));
  // 空地上零散的几片断草和贝壳
  yield* pebbles(h, [7, 19, C - 7, C + 7], 2600, 150, (x, z, y, u, v) => rnd() < .16 && lawn(x, z, u, v) < .2); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 });
}
export default { id: 'bed', name: '海草床', start: [8.4, .4], raw, tint, grain, stone: null, spots, lights, build, soft: [150, 138, 108] };
