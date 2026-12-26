// 暗礁：石拱湾的六角石柱一直伸到水下，像沉下去的半座城。缝里、洞里都住着东西。
import { K, rnd, rr, noise, fbm, sm } from '../splat.js';
import { XZ, height, mix, near, blend, rockAt, SOLID, lerp } from '../coast.js';
import { scatter, pebbles } from '../growth.js';
import { at, YAW, screen } from '../props.js';
import { cellAt, hash, poly, pillars } from './columns.js';
import { floor, sand, grain as ripples, reefy, turf, snow } from './sea.js';
import { V0, ZW } from '../grid.js';

const C = 14; // 这块地正中间的 v
const spots = [
  { id: 'den', name: '石缝里的洞', u: 10.75, v: C - 2.9, ru: .7, rv: 1.0, rim: -1.18, h: 1.6, el: .50, stand: [11.6, C - 1.5] },
  { id: 'wall', name: '开满花的石壁', u: 13.15, v: C + 2.6, ru: .5, rv: 1.15, rim: -.98, h: 1.7, el: .48, stand: [13.9, C + 4.1] },
  { id: 'crack', name: '龙虾的缝', u: 9.3, v: C + 3.6, ru: .6, rv: 1.0, rim: -1.18, h: 1.6, el: .54, stand: [9.95, C + 5.0] },
  { id: 'rubble', name: '噼啪响的碎石地', u: 15.4, v: C - 1.5, ru: .7, rv: .95, rim: -1.34, h: 1.6, el: .74, stand: [14.2, C - 1.4] }
];
const P = Object.fromEntries(spots.map(p => [p.id, p]));
// 一道弯弯的石柱墙，和它前面几丛矮的。每根柱子按自己的中心算高度，顶上才是平的
const seg = (u, v, a, b, c, d) => { const x = c - a, y = d - b, t = Math.max(0, Math.min(1, ((u - a) * x + (v - b) * y) / (x * x + y * y))); return Math.hypot(u - a - x * t, v - b - y * t); };
function ridge(u, v) { const w = (noise(u * .9, 4, v * .9) - .5) * .7; let h = 0; const add = (d, r, H) => { h = Math.max(h, H * sm(r, r * .55, d + w)); }; add(seg(u, v, 9.6, C - 4.7, 9.9, C - 2.6), 1.15, .98); add(seg(u, v, 9.9, C - 2.6, 11.7, C + .6), .95, .80); add(seg(u, v, 11.7, C + .6, 12.2, C + 4.5), 1.10, .92); add(seg(u, v, 8.5, C + 2.8, 8.5, C + 4.7), .95, .72); add(Math.hypot(u - 16.6, v - C - 3.4), 1.5, .62); add(Math.hypot(u - 16.8, v - C + 3.9), 1.45, .74); add(Math.hypot(u - 7.6, v - C + 1.0), .8, .46); return h; }
// 狼鳗的洞、龙虾的缝：地面和外面的沙子一样平，头顶上悬着石柱。[中心 u, v, 半径 u, 半径 v, 洞多高]
const HOLES = [[P.den.u - .28, P.den.v, .66, .50, .44], [P.crack.u - .30, P.crack.v, .58, .78, .33]];
function shape(c) { // 每根柱子算一次：顶多高，悬着的那截从哪到哪
  if (c.s) return c.s; const h = ridge(c.u, c.v), f = floor(c.x, c.z, -1.42); let t = h < .10 ? f + (h > .04 ? .03 * c.q : 0) : Math.max(f + .05, -1.42 + h * (.78 + .5 * c.q) - (c.u > 10.2 && h < .35 ? .1 * c.q : 0)), hang = null;
  for (const [a, b, ru, rv, H] of HOLES) if (h >= .10 && Math.hypot((c.u - a) / ru, (c.v - b) / rv) < 1) { const y = f + H + .10 * hash(c.i, c.j, 3); hang = c.u > a + ru * .72 ? null : [y, Math.max(t, y + .22 + .12 * c.q)]; t = f - .03; } return c.s = { h, t, hang };
}
// 从镜头那边沿着 -u 往里看，v、y 这个位置最先碰到哪根石柱的侧面。返回 [u, 朝外的方向 u, v]
export function wallAt(v, y, u0 = 14.6) { let p = cellAt(u0, v); for (let u = u0; u > 8; u -= .004) { const c = cellAt(u, v); if (c === p) continue; const s = shape(c); if (s.h >= .10 && s.t > y) { const nu = p.u - c.u, nv = p.v - c.v, l = Math.hypot(nu, nv); return [u, nu / l, nv / l]; } p = c; } return null; }
const top = c => shape(c).t, raw = (x, z, u, v) => { const c = cellAt(u, v), s = shape(c); return s.h < .10 ? floor(x, z, -1.42) + s.t - floor(c.x, c.z, -1.42) : s.t; };
const basalt = (x, y, z) => mix([84, 86, 94], [114, 106, 100], sm(.35, .68, fbm(x * 1.1, y * 1.1, z * 1.1)));
const stone = (x, y, z, ny) => reefy(basalt(x, y, z), x, y, z, ny, .95);
const whole = (u, v) => { const [X, Z] = XZ(u, v), [k, t] = blend(X, Z, v); return !t && V0 + ZW * (k + .5) === C; };
const { own, draw } = pillars({ top, hang: c => shape(c).hang, tint: stone, low: -9, mine: c => c.u > 7.4 && c.u < 19 && shape(c).h >= .10 && poly(c).every(p => whole(p[0], p[1])), fat: 1.20, step: c => near(c.x, c.z, 1.3) ? .026 : .037, wall: c => near(c.x, c.z, 1.3) ? .025 : .036 });
const tint = (x, y, z, ny, lv, u, v) => { const s = mix(sand(x, y, z, u, [188, 176, 146], [150, 138, 112]), [98, 92, 82], sm(.45, .62, fbm(x * .8 + 9, 1, z * .8)) * .5); return ny > .8 && y < -1.2 ? s : mix(s, stone(x, y, z, ny), sm(-1.42, -1.34, y - floor(x, z, 0))); };
const grain = (o, x, z, u, v, y) => { if (y < -1.25) return ripples(o, x, z, u); o.bx = (noise(x * 13, 3, z * 13) - .5) * .36; o.bz = (noise(x * 13 + 40, 3, z * 13) - .5) * .36; o.su = o.sv = 1.2; o.along = 0; };
const lights = [{ p: [0, 0, 0], c: [.45, 1.3, 1.25], r: 2.8, on: n => .5 + .6 * n }];
// 倒下来的石柱：六个面，断口平齐
function column(h, u, v, y, yaw, rz, L, R, sd) {
  const [x, z] = XZ(u, v); h.in(x, height(x, z) + y, z, YAW + yaw, 0, Math.PI / 2 + rz); const sp = .030, nl = Math.round(L / sp); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + sd, b = (k + 1) / 6 * 6.2832 + sd, A = [Math.cos(a) * R, Math.sin(a) * R], B = [Math.cos(b) * R, Math.sin(b) * R], m = (a + b) / 2, nw = Math.round(R / sp); for (let i = 0; i < nl; i++) for (let j = 0; j < nw; j++) { const s = (j + rr(.2, .8)) / nw, t = (i + rr(.2, .8)) / nl, px = lerp(A[0], B[0], s), pz = lerp(A[1], B[1], s), py = (t - .5) * L, W = h.world(px, py, pz), e = h.m.elements, ny = e[1] * Math.cos(m) + e[9] * Math.sin(m), jt = (py / .34 + sd) % 1, ed = Math.min(s, 1 - s) * R, q = (Math.abs(jt) < .09 ? .55 : ed < .02 ? 1.14 : 1) * rr(.95, 1.05), c = reefy(basalt(W.x, W.y, W.z), W.x, W.y, W.z, ny); h.push(px, py, pz, Math.cos(m), 0, Math.sin(m), 0, 1, 0, L / nl * 1.1, R / nw * 1.1, c[0] * q, c[1] * q, c[2] * q, 0, K.HARD, 0); } }
  for (const s of [-1, 1]) for (let i = 0; i < 260 * R * R / .06; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * R * .92, W = h.world(Math.cos(a) * r, s * L / 2, Math.sin(a) * r), c = reefy(basalt(W.x, W.y, W.z), W.x, W.y, W.z, .3); h.push(Math.cos(a) * r, s * L / 2, Math.sin(a) * r, 0, s, 0, 1, 0, 0, .034, .034, c[0] * .92, c[1] * .92, c[2] * .92, 0, K.HARD, 0); } h.out();
}
// 听水的机器：三脚架上一只水听器，屏幕绿着；线一直连到石拱湾的洞里
export const EAR = { u: 14.75, v: C - 2.75 };
function ear(h) {
  const leg = { c: [150, 146, 132], d: [118, 112, 100], rust: .3 }, dark = { c: [32, 36, 36], d: [44, 48, 46] }, cas = { c: [206, 132, 56], d: [176, 108, 48], rust: .2, edge: .2 }; at(h, EAR.u, EAR.v, 0, -.3); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5; h.seg([0, .62, 0], [Math.cos(a) * .30, -.02, Math.sin(a) * .30], .013, .013, leg, .020, true); } h.in(0, .60, 0).box(.26, .20, .18, cas, .018).in(0, .035, .094).box(.20, .13, .010, dark, .014).in(0, .010, .008); screen(h, .17, .105); h.out().out().out(); h.in(0, .80, 0).cyl(.012, .012, .16, leg, .018).in(0, .16, 0).ball(.034, .058, .034, dark, .012).out().out(); lights[0].p = h.world(0, .74, .42).toArray(); h.out(); const [x, z] = XZ(EAR.u, EAR.v); SOLID.push({ x, z, r: .18 });
  const [X, Z] = XZ(5.0, C - 2.0), p = [[x, height(x, z) + .5, z]]; for (let i = 0; i <= 26; i++) { const t = i / 26, a = lerp(x + .1, X, t) + .34 * Math.sin(t * 11), b = lerp(z + .15, Z, t) + .3 * Math.cos(t * 9); p.push([a, height(a, b) + .02, b]); } h.tube(p, .011, dark, .030);
}
function* build(g, h, w) {
  yield* draw(g, h, 7.4, 19, C - 7, C + 7); for (const [a, b, ru, rv] of HOLES) { const [x, z] = XZ(a - .05, b); SOLID.push({ x, z, r: Math.min(ru, rv) * .9 }); }
  for (const a of [[11.5, C - 4.25, -.02, .35, .10, 1.7, .22, .2], [11.1, C - 2.3, .16, -.85, .14, 1.5, .20, .5], [10.0, C + 2.75, .06, 1.2, .20, 1.3, .21, .1], [14.6, C + 5.3, .10, .2, .04, 1.6, .22, .3], [17.4, C - 1.0, .10, 1.0, -.08, 1.4, .20, .7], [13.2, C - 5.6, .10, -.4, .05, 1.8, .22, .9]]) { column(h, ...a); yield; } { const S = (u, v, r) => { const [x, z] = XZ(u, C + v); SOLID.push({ x, z, r }); }; S(11.7, -4.3, .24); S(11.4, -4.9, .24); S(14.4, 5.0, .3); S(14.8, 5.6, .3); S(17.3, -.7, .28); S(17.5, -1.3, .28); S(13.4, -5.9, .3); S(13.0, -5.2, .3); }
  for (const a of [[14.6, C + 1.0, .42, .30, .38, .06, 801], [8.0, C - 4.4, .46, .34, .42, .08, 807], [15.6, C + .4, .26, .20, .24, .04, 811], [18.0, C + .9, .48, .36, .44, .08, 817], [12.6, C - 1.6, .24, .17, .22, .03, 821]]) { rockAt(g, ...a); yield; }
  ear(h); yield;
  // 碎石地：大大小小的石片，缝里就是枪虾的洞
  yield* scatter([P.rubble.u - 1.1, P.rubble.u + 1.1, P.rubble.v - 1.4, P.rubble.v + 1.4], 900, 260, (x, z, y, u, v) => { if (Math.hypot((u - P.rubble.u) / 1.1, (v - P.rubble.v) / 1.4) > 1) return 0; const r = rr(.012, .052), c = reefy([124, 116, 104], x + u * 9, y, z + v * 7, rr(.2, 1), .8); h.in(x, y + r * .2, z, rr(0, 6), rr(-.3, .3), rr(-.3, .3)); h.ball(r, r * .42, r * rr(.6, 1), { c, d: mix(c, [90, 86, 80], .3), f: 9 }, Math.max(.007, r * .36)); h.out(); return 1; });
  yield* turf(w, [6.6, 19, C - 7, C + 7], 9000, 520, (x, z, y, u, v) => { const c = cellAt(u, v); return shape(c).h > .3 && !shape(c).hang && y > -1.12 && fbm(x * 1.2 + 31, 1, z * 1.2) > .49 && Math.hypot((u - P.wall.u) / .5, (v - P.wall.v) / 1.2) > 1 && !(u > 9.5 && u < 12.8 && Math.abs(v - P.crack.v) < 1.05); });
  // 石柱顶上几把海扇
  yield* scatter([8, 18.5, C - 6.6, C + 6.6], 1400, 26, (x, z, y, u, v) => { const c = cellAt(u, v); if (shape(c).h < .45 || shape(c).hang || Math.hypot(c.u - u, c.v - v) > .12) return 0; const k = rnd() < .5 ? [188, 74, 96] : [214, 140, 60], a0 = rr(-.4, .4), S = rr(.8, 1.25); for (let b = -4; b <= 4; b++) { let a = b * .20, X = 0, Y = 0; for (let i = 0; i < 9; i++) { a += rr(-.10, .10) + b * .010; X += Math.sin(a) * .032 * S; Y += Math.cos(a) * .032 * S; const dx = Math.cos(a0 + .785) * X, dz = Math.sin(a0 - .785) * X, j = rr(.82, 1.12); w.push(x + dx, y + Y, z + dz, Math.sin(a0 + .785), .2, Math.cos(a0 + .785), Math.sin(a) * .7, Math.cos(a), Math.sin(a) * -.7, .022 * S, .0085, k[0] * j, k[1] * j, k[2] * j, 3, K.GRASS, Math.min(.99, Y / 2.6)); } } return 1; });
  yield* pebbles(h, [6.6, 19, C - 7, C + 7], 3000, 170, (x, z, y, u, v) => y < -1.3 && rnd() < .35); snow(w, { u0: 7, u1: 21, v0: C - 7, v1: C + 7 }, 600);
}
export default { id: 'shoal', name: '暗礁', rock: 1, start: [14.0, .2], raw, tint, own, grain, stone, spots, lights, build };
