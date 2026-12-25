// 海草湾：一片浅水，水底长满海草，一排电线杆歪歪斜斜走进海里。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, profile, height, pool, mix, rockAt, sandstone, bands, SOLID, deck, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import * as G from '../growth.js';
import { sheet, at, YAW, pole, dinghy, screen, wrack } from '../props.js';
import { sand, grain as ripples } from './beach.js';

const C = V0 + ZW * .5; // 这块地正中间的 v
export const LAG = -.11; // 退潮以后水面停在这里
const prof = profile([[-7.3, -1.6], [-6.7, .55], [-5.9, .98], [-5.0, .82], [-4.1, .56], [-3.3, .33], [-2.5, .15], [-1.8, -.03], [-1.0, -.33], [0, -.50], [1.2, -.54], [2.0, -.36], [2.7, -.06], [3.3, .08], [3.9, -.03], [4.6, -.5], [5.6, -1.1], [7, -1.7]]);
const spots = [
  { id: 'jelly', name: '水母湾', u: .0, v: C - 2.0, ru: .85, rv: 1.25, dep: .4, rim: -.10, h: 2.6, el: .95, stand: [.1, C + .3] },
  { id: 'grass', name: '海草丛', u: .75, v: C + 2.75, ru: .75, rv: 1.25, dep: .4, rim: -.10, h: 2.3, el: .95, stand: [.8, C + .4] },
  { id: 'mud', name: '泥滩', u: -2.6, v: C - 3.1, ru: .5, rv: 1.1, dep: 0, rim: .16, h: 2.1, el: .86, stand: [-3.75, C - 3.0] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
function raw(x, z, u, v) {
  const b = v - C, n = fbm(x * .4, 3, z * .4) - .5, bay = .52 * Math.sin(b * 1.15 + .9) * sm(2.4, -1.2, u) + (noise(x * .8 + 3, 5, z * .8) - .5) * .9 * sm(2.8, .5, u); let h = prof(u + n * 1.0 + .22 * Math.sin(b * .9) + bay);
  // 潟湖左右两头收口，靠右有一道往海里漏水的小沟
  const nn = n * 2.2 + (noise(x * 1.1, 9, z * 1.1) - .5) * 1.1, side = Math.max(sm(3.8, 5.3, b + nn - .28 * u), sm(-3.5, -4.9, b + nn + .25 * u)); if (h < .12) h += (.10 - h) * side * sm(3.9, 3.0, u); h = Math.min(h, lerp(h, LAG + .008, sm(.42, .16, Math.abs(b - 3.5 - .2 * Math.sin(u * 3))) * sm(2.1, 2.7, u) * sm(4.4, 3.9, u)));
  h += (fbm(x * .9 + 5, 2, z * .9) - .5) * .10 + (fbm(x * .5 + 7, 2, z * .5) - .5) * .4 * sm(-3.8, -5.4, u);
  // 泥滩上高高低低的小鼓包
  return h + .035 * sm(.55, .75, noise(x * 2.6, 3, z * 2.6)) * sm(-3.6, -3.1, u) * sm(-1.6, -2.1, u);
}
// 泥：湿漉漉的橄榄灰；湖底掺着绿；靠海那道坝是沙子
const muddy = (u, x, z) => sm(2.9, 2.2, u + (noise(x * 1.2, 5, z * 1.2) - .5) * .7) * sm(-4.6, -3.7, u + (noise(x * 1.1, 6, z * 1.1) - .5) * .8);
const tint = (x, y, z, ny, lv, u) => {
  const m = muddy(u, x, z), a = fbm(x * .9, 1, z * .9); let c = sand(x, y, z, u, [178, 158, 122], [150, 132, 100]); c = mix(c, mix([126, 114, 88], [92, 90, 70], sm(.35, .65, a)), m); if (u < -3.6) c = mix(c, [98, 104, 62], sm(-3.7, -4.7, u + (a - .5) * 1.4) * .8);
  if (lv > -8 && y < lv) c = mix(c, [96, 112, 66], sm(.02, .2, lv - y) * sm(.42, .6, noise(x * 1.3 + 3, 1, z * 1.3)) * .5); return c;
};
const grain = (o, x, z, u, v, y) => { if (u > 2.2) return ripples(o, x, z, u, v, y); const q = noise(x * 5, 2, z * 5) - .5, r = noise(x * 5 + 30, 2, z * 5) - .5; o.bx = q * .22; o.bz = r * .22; o.along = 1; o.su = 1.35; o.sv = 1.15; };
const stone = (x, y, z, ny, lv) => { const [c, b] = sandstone(x, y, z, ny); return bands(c, x, y, z, ny, lv, b); };
const lights = [{ p: [0, 0, 0], c: [5.6, 3.0, 1.1], r: 5.5, lamp: 1 }, { p: [0, 0, 0], c: [.45, 1.2, 1.2], r: 2.8, on: n => .5 + .5 * n }];
export const POLES = [[-5.3, -5.1, 3.5, [.03, .02]], [-2.55, -2.9, 3.6, [-.05, .05], { can: 1 }], [.35, -.75, 3.5, [.09, -.06]], [3.25, 1.55, 3.4, [.02, .10], { lamp: 1 }], [6.1, 3.9, 3.5, [.12, -.03]]];

function* build(g, h, w) {
  for (const a of [[2.9, C - 5.0, .5, .36, .42, .06, 201], [-.6, C - 5.2, .62, .42, .5, .02, 207], [-3.2, C - 5.5, .4, .28, .46, .04, 213], [4.4, C - 3.6, .42, .26, .36, .05, 219], [1.2, C - 4.7, .3, .2, .26, .02, 223]]) { rockAt(g, ...a); yield; }
  /* ---------- 电线杆 ---------- */
  const wire = { c: [30, 34, 36], d: [38, 42, 42] }, E = []; for (const [u, v, H, l, o] of POLES) { const r = pole(h, u, C + v, H, l, o); E.push(r.ends); if (r.lamp) lights[0].p = r.lamp; const [x, z] = XZ(u, C + v); SOLID.push({ x, z, r: .12 }); yield; }
  for (let i = 1; i < E.length; i++) for (const k of [0, 1]) { if (i === 3 && k) continue; h.cable(E[i - 1][k], E[i][k], .30 + .12 * k, .008, wire); yield; }
  { const [x, y, z] = E[2][1], b = XZ(1.25, C - .1), p = [[x, y, z]]; for (let i = 1; i < 9; i++) { const t = i / 8; p.push([lerp(x, b[0], t * t), lerp(y, -.45, t), lerp(z, b[1], t * t)]); } h.tube(p, .008, wire, .035); } // 断了的一根垂进水里
  /* ---------- 木板道 ---------- */
  const plank = { c: [142, 122, 96], d: [104, 90, 74], grain: .16, f: 4 }, post = { c: [92, 74, 58], d: [66, 56, 48], grain: .14, f: 4 }, a = [-3.05, C + .1], b = [3.3, C + .95], y = .20, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[0] - a[0], b[1] - a[1]); deck(a, b, .36, y);
  { const [x, z] = XZ(...a); h.in(x, y, z, YAW + yaw); let s = .05; for (let i = 0; s < L - .05; i++) { const d = rr(.12, .15), gone = [9, 10, 24, 33].includes(i), k = rr(-.03, .03); if (!gone) h.in(s + d / 2, -.035 + rr(-.006, .006), k, rr(-.05, .05), rr(-.02, .02)).box(d - .014, .032, .74 + rr(-.06, .05), plank, .026).out(); s += d; } for (const q of [-1, 1]) for (let t = .3; t < L; t += 1.05) { h.in(t, -.9, q * .33).cyl(.032, .030, .9 + (Math.round(t * 7) % 3 ? .10 : .42), post, .024, 2).out(); } for (const q of [-1, 1]) h.in(L / 2, -.085, q * .27).box(L - .1, .05, .05, post, .036).out(); h.out(); yield; }
  /* ---------- 插在水里的老桩子、半沉的小船、还亮着的旧屏幕 ---------- */
  for (let i = 0; i < 11; i++) { const u = .5 + (i % 4) * .52 + rr(-.1, .1), v = C - 3.45 + (i / 4 | 0) * .42 + rr(-.1, .1); at(h, u, v, -.1, 0, rr(-.14, .14), rr(-.14, .14)).cyl(.020, .016, rr(.55, .95), post, .020, 2).out(); }
  { const [x, z] = XZ(2.15, C - 1.55); h.in(x, -.40, z, YAW + .5, .16, -.10); dinghy(h, 2.1, .46, .42, { c: [166, 78, 52], d: [132, 66, 50], grain: .1, f: 3, moss: .3 }, { c: [112, 96, 76], d: [82, 72, 60], grain: .14, f: 4 }); h.out(); SOLID.push({ x, z, r: .5 }); for (const q of [-.6, .6]) { const [X, Z] = XZ(2.15 - q * .45, C - 1.55 + q); SOLID.push({ x: X, z: Z, r: .36 }); } yield; }
  { const cas = { c: [178, 166, 138], d: [148, 138, 118], rust: .1, edge: .2, grain: .08 }, dark = { c: [30, 34, 34], d: [40, 44, 42] }; at(h, 3.25, C - .35, -.07, -.30, -.12, .10); h.box(.48, .42, .40, cas, .020).in(0, .075, .204).box(.38, .28, .012, dark, .016).in(0, .02, .010); screen(h, .33, .235); h.out().out(); h.in(0, .02, .206).box(.40, .03, .01, dark, .014).out(); h.in(.12, .42, -.05).cyl(.006, .004, .42, dark, .016, 0).out(); h.in(-.1, .42, -.05, .4, 0, .5).cyl(.006, .004, .36, dark, .016, 0).out(); lights[1].p = h.world(0, .24, .55).toArray(); const q = h.world(0, .1, -.22); h.out(); const [X, Z] = XZ(3.25, C + 1.55); h.tube([[q.x, q.y, q.z], [q.x - .1, height(q.x, q.z) + .01, q.z - .25], [lerp(q.x, X, .6), height(lerp(q.x, X, .6), lerp(q.z, Z, .6)) + .012, lerp(q.z, Z, .6)], [X, height(X, Z) + .02, Z], [X, height(X, Z) + .9, Z]], .010, dark, .024); const [sx, sz] = XZ(3.25, C - .35); SOLID.push({ x: sx, z: sz, r: .26 }); yield; }
  for (const [u, v, r, k, n] of [[3.5, 3.0, .26, .05, 80], [-3.9, 3.6, .3, .05, 90], [3.35, -3.0, .22, .04, 60]]) { wrack(h, u, C + v, r, k, n); yield; }
  /* ---------- 岸上的草、红了的盐角草、水底的海草 ---------- */
  yield* G.grass(w, [-6.6, -3.9, C - 6, C + 7], 6000, 230, (x, z, y, u) => y > .5 && fbm(x * .8 + 9, 4, z * .8) > .44 + .10 * sm(-5, -4, u), { L0: .22, L1: .42, n: 30, r: .11, c0: [62, 88, 48], c1: [142, 150, 82] });
  yield* G.scatter([-5.2, -3.1, C - 5.5, C + 7], 9000, 330, (x, z, y) => { if (y < .30 || y > .72 || fbm(x * 1.0 + 40, 4, z * 1.0) < .50) return 0; const T = rnd(), c = T < .5 ? [164, 60, 62] : T < .8 ? [190, 92, 62] : [120, 112, 62]; for (let b = 0; b < 26; b++) { const a = rr(0, 6.28), q = Math.sqrt(rnd()) * .11, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, g = rr(.01, .11) * (1.15 - q / .11 * .6), k = rr(.75, 1.1) * (.62 + g * 4); w.push(X, height(X, Z) + g, Z, Math.cos(a) * .5, .85, Math.sin(a) * .5, .3 * Math.cos(a), .95, .3 * Math.sin(a), rr(.014, .024), rr(.006, .010), c[0] * k, c[1] * k, c[2] * k, 1, K.LEAF, g * .6); } return 1; });
  const open = (u, v) => Math.hypot((u - P.jelly.u) / 1.15, (v - P.jelly.v) / 1.5) < .95; // 水母那一片留空
  // 一丛几片长叶子，从水底站起来，到了水面就顺着水流躺平。同一片水里都朝一个方向，像梳过
  yield* G.scatter([-1.6, 2.8, C - 4.6, C + 4.8], 40000, 1750, (x, z, y, u, v) => {
    const lv = pool(x, z), d = lv - y; if (lv < -8 || d < .13 || open(u, v) || fbm(x * .75 + 21, 0, z * .75) < .455 - (Math.hypot(u - P.grass.u, v - P.grass.v) < 1.1 ? .12 : 0)) return 0;
    const T = rr(.8, 1.12), a0 = -.35 + (noise(x * .7, 2, z * .7) - .5) * 1.5;
    for (let b = 0; b < 3; b++) { const L = Math.min(.92, d * rr(.8, 1.1) + rr(.05, .42)), W = rr(.0085, .0125), a = a0 + rr(-.22, .22), k = T * rr(.85, 1.12), S = Math.max(7, Math.round(L / .052)), dx = Math.sin(a) * .707 + Math.cos(a) * .707, dz = Math.sin(a) * .707 - Math.cos(a) * .707; let X = x + rr(-.03, .03), Z = z + rr(-.03, .03), g = 0; for (let q = 0; q < S; q++) { const f = (q + .5) / S, up = g < d - .03 ? .93 : .06, l = L / S; g += l * up; const fl = Math.sqrt(1 - up * up) + .06; X += dx * l * fl; Z += dz * l * fl; const yy = Math.min(y + g, lv - .014); w.push(X, yy, Z, 0, 1, 0, dx * fl, up, dz * fl, l * .82, W * (1.08 - f * .35), lerp(38, 132, f) * k, lerp(74, 172, f) * k, lerp(42, 78, f) * k, 0, K.GRASS, Math.min(.99, Math.max(.02, yy - y) * 2)); } } return 1;
  });
  yield* G.pebbles(h, [-2.4, 4, C - 5, C + 6], 3000, 90, (x, z, y) => rnd() < .3);
}
export default { id: 'meadow', name: '海草湾', wade: .3, start: [-4.2, .1], raw, tint, grain, stone, spots, lights, build, soft: [112, 102, 80] };
