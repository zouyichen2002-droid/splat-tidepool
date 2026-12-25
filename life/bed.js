// 海草床的动物，和那座还通着电的电话亭。灰鲸只在潮水涨高的时候来。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, UV, height, profile, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { BOOTH } from '../zones/bed.js';
import { G, damp, turn, any, dist, strand } from './kit.js';
import { at, loft, fin, fish, school } from './swim.js';

const C = V0 + ZW * .5;
export const notes = [
  ['hare', '加州海兔', '海草床，碰一下趴在草边上那团褐色的大家伙', '它喷出一团紫色的墨，在水里慢慢化开。', '颜色是从它吃的红藻里来的。它全身只有两万来个神经细胞，坎德尔就用它弄清了记忆是怎么存下来的，2000 年拿了诺贝尔奖。'],
  ['scallop', '扇贝', '海草床，碰一下张着嘴的扇贝', '它啪嗒啪嗒拍着两片壳游走了，像一副假牙。', '壳边那圈蓝点全是眼睛。2017 年有人看清了欧洲大扇贝的：最多两百只，每只底下铺着一面凹镜，用方方的小晶体拼成，和天文望远镜一个道理。'],
  ['stickle', '三刺鱼', '海草床，把手指伸到草边那个小窝跟前', '红肚皮的雄鱼冲过来，照着你的手指就撞。', '窝是它用肾里分泌的胶粘起来的。廷贝亨写过，九十米外开过一辆红色邮车，他鱼缸里的雄鱼全朝玻璃冲过去。2026 年有人重做：光是一块红，只有饿了的鱼来啃一口；要做得像条真鱼，才会挨打。'],
  ['skel', '麦秆虫', '海草床的小窝旁边，凑近看那几根高的草叶，碰一下', '草叶上站着一排细瘦的小拳手，冲你一下一下鞠躬。', '雄的钳子里有毒腺，打起来会出命案。草却离不开它们：鱼缸里没有它们，海草叶子上糊的那层东西能多出四倍。'],
  ['whale', '灰鲸', '潮水涨高的时候，在海草床外面等着', '一头灰鲸从你眼前过去，侧过身子，贴着海底吸了一大口沙。', '每年春天，总有十来头灰鲸拐进普吉特湾，趁满潮在两米多深的水里找沙里的小虾，留下一个个浴缸大的坑。它们几乎总是向右侧身。']
];

/* ---------- 模型 ---------- */
function valve(R, up, A, B) { // 一片扇贝壳：棱从合页往外散开，合页在原点，嘴朝 +z
  const c = new Cloud(1024), sp = .0062; for (let r = sp * .7; r < R * 2; r += sp) { const n = Math.max(2, Math.round(2.7 * r / sp)); for (let i = 0; i < n; i++) { const a = ((i + .5) / n - .5) * 2.7, x = Math.sin(a) * r, z = Math.cos(a) * r, e = Math.hypot(x, z - R) / R; if (e > 1) continue; const rib = Math.sin(a * 21), D = Math.sqrt(1 - e * e), sk = noise(x * 60, 3, z * 60) > .60, k = (.80 + .24 * (rib > 0)) * rr(.94, 1.06), q = sk ? B : A; c.push(x, up * R * .36 * D, z, x / R * .7, up, (z - R) / R * .7, Math.sin(a), 0, Math.cos(a), sp * .80, sp * .74, q[0] * k, q[1] * k, q[2] * k, 0, K.BODY, 0); } }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) c.push(s * R * (.10 + .055 * (i % 4)), up * R * .05, R * .06 + (i >> 2) * R * .12, 0, up, 0, 1, 0, 0, sp * .8, sp * .7, A[0] * .86, A[1] * .86, A[2] * .86, 0, K.BODY, 0);
  // 壳边：一圈橙色的须，须中间一颗颗蓝眼睛
  for (let i = 0; i < 46; i++) { const a = (i / 45 - .5) * 4.5, r = R * .95, x = Math.sin(a) * r, z = R + Math.cos(a) * r; if (i % 3 === 1) c.push(x, up * R * .05, z, 0, 0, 1, 1, 0, 0, .0036, .0036, 64, 168, 255, 0, K.BODY, 0); else c.push(x * 1.05, up * R * .035, R + (z - R) * 1.05, 0, up, 0, Math.sin(a), 0, Math.cos(a), .0062, .0026, 232, 158, 92, 0, K.BODY, 0); }
  return c;
}
function hare() { // 海兔：圆滚滚的一团，头上两只「耳朵」，背上两片裙边
  const c = new Cloud(4096), sp = .0092, L = .33, w = profile([[0, .020], [.10, .034], [.26, .046], [.56, .072], [.82, .054], [1, .012]]), shape = t => [w(t), w(t) * .92, w(t) * .86], dark = [70, 50, 38], mid = [124, 92, 56], pale = [186, 158, 108];
  loft(c, L * .5, L, shape, (t, v, x) => { const n = noise(t * 8, v * 1.7 + 5, x * 1.7), q = noise(t * 13 + 7, v * 2.6, x * 2.6); return q > .66 ? pale : n > .52 ? dark : mid; }, sp, { sway: t => Math.max(0, .55 - t) * .5 });
  for (const s of [-1, 1]) { const z = L * .5 - L * .15; for (let j = 0; j < 7; j++) for (let i = -1; i < 2; i++) { const f = (j + .5) / 7; c.push(s * (.016 + f * .016) + i * .006 * (1 - f * .3), .062 + f * .052, z + f * .006 + Math.abs(i) * .004, s * .3, .2, .9, 0, 1, 0, .0080, .0066, ...(j > 4 ? pale : mid), 0, K.TENT, .3 + f * .3); } for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const f = (j + .5) / 5; c.push(s * (.012 + f * .026), .016 + i * .008, L * .5 + .004 + f * .010 - i * .003, s * .4, .5, .8, s, 0, .3, .0082, .0070, ...(i ? mid : dark), 0, K.TENT, .55); } }
  // 裙边：从腰上翻起来，盖住背
  for (const s of [-1, 1]) for (let i = 0; i < 36; i++) for (let j = 0; j < 12; j++) { const f = (i + .5) / 36, t = .30 + f * .60, r = (j + .5) / 12, W = w(t), rf = 1 + .30 * Math.sin(f * 17 + s) * r, x = s * (W * .86 + .030 * Math.sin(r * 2.6) * rf - .012 * r), y = W * 1.25 + r * .062 * rf, n = noise(f * 6, r * 2, s * 3 + 9); c.push(x, y, L * .5 - t * L, s * .85, .5, 0, 0, .3, -1, .0102, .0096, ...(r > .86 ? [214, 176, 122] : n > .56 ? dark : mid).map(q => q * rr(.92, 1.08)), 0, K.TENT, r * .95); }
  return c;
}
function shrimp() { // 麦秆虫：一根细竿子，顶上两只大拳头，两根长须。脚在原点
  const c = new Cloud(256), a = [206, 150, 112], b = [232, 190, 150], P = [[0, 0, 0], [0, .008, .003], [0, .017, .002], [0, .027, .003], [0, .036, .008], [0, .042, .014]]; strand(c, P, .0030, a, K.BODY, .0030); for (const p of P.slice(1, 5)) c.push(...p, 0, .3, .9, 0, 1, 0, .0040, .0036, ...b, 0, K.BODY, 0); c.push(0, .044, .017, 0, .5, .8, 0, 0, 1, .0048, .0042, ...b, 0, K.BODY, 0); c.push(.0020, .0455, .0185, .5, .5, .7, 0, 0, 1, .0018, .0018, 160, 34, 40, 0, K.BODY, 0); c.push(-.0020, .0455, .0185, -.5, .5, .7, 0, 0, 1, .0018, .0018, 160, 34, 40, 0, K.BODY, 0);
  for (const s of [-1, 1]) { strand(c, [[0, .033, .008], [s * .006, .030, .016], [s * .005, .036, .021]], .0024, b, K.BODY, .003); c.push(s * .0050, .034, .020, s * .4, .3, .9, 0, 1, 0, .0050, .0040, ...a, 0, K.BODY, 0); strand(c, [[s * .002, .046, .018], [s * .007, .056, .024], [s * .010, .064, .034]], .0013, b, K.BODY, .004); for (const y of [.002, .006]) strand(c, [[0, y, 0], [s * .006, y - .002, -.006]], .0018, a, K.BODY, .003); }
  return c;
}
const WL = 7.4;
function whale() { // 灰鲸，七米多长，还没长大。头窄，前三分之一最宽，尾巴根很细
  const c = new Cloud(1 << 14), sp = .064, w = profile([[0, .10], [.05, .25], [.12, .37], [.22, .52], [.38, .74], [.52, .70], [.68, .48], [.84, .24], [.94, .12], [1, .10]]), h = profile([[0, .11], [.05, .28], [.12, .42], [.22, .56], [.38, .76], [.52, .74], [.68, .54], [.84, .30], [.94, .17], [1, .10]]), y = profile([[0, -.14], [.10, -.04], [.24, 0], [1, .04]]), sw = t => clamp((t - .34) / .66), Z = t => WL * .5 - t * WL * .93;
  const grey = [92, 100, 108], deep = [62, 70, 80], pale = [142, 148, 148], barn = [214, 204, 172], lice = [214, 150, 84];
  loft(c, WL * .5, WL * .93, t => [w(t), h(t) * (1 + (t > .66 && t < .93 ? .10 * Math.max(0, Math.sin((t - .66) * 74)) : 0)), y(t)], (t, v, x) => { const n = noise(t * 15, v * 2.2 + 4, x * 2.2), q = noise(t * 38, v * 5 + 9, x * 5), jaw = Math.abs(v - (.02 - 1.5 * Math.max(0, t - .10))) < .055 && t < .21; if (jaw) return [40, 44, 52]; if (q > .70 && (t < .30 || v > .2)) return q > .77 && t < .3 ? lice : barn; return v < -.55 && n > .42 ? pale : n > .58 ? pale : n < .40 ? deep : grey; }, sp, { sway: sw, fat: .92 });
  // 喉咙底下几道沟，眼睛，胸鳍，尾巴
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) c.push(s * .12, y(.1) - .36 - i * .012, Z(.10 + i * .011), 0, -1, 0, 0, 0, 1, .06, .020, 44, 48, 56, 0, K.TENT, 0); c.push(s * w(.2) * .96, -.12, Z(.205), s, 0, 0, 0, 0, 1, .042, .034, 16, 16, 20, 0, K.TENT, 0); c.push(s * w(.2) * .97, -.09, Z(.20), s, .3, 0, 0, 0, 1, .058, .018, ...pale, 0, K.TENT, 0);
    fin(c, [s * .48, -.30, Z(.25)], [s * .56, -.34, Z(.33)], [s * 1.12, -.62, Z(.40)], [s * .92, -.60, Z(.45)], (a, t) => noise(a * 4, t * 5, 3) > .6 ? pale : a < .14 ? grey : deep, sp * .92);
    const Fz = Z(1) + .10, S = (a, t) => 1; fin(c, [0, .05, Fz], [0, .05, Fz - .42], [s * .98, .05, Fz - .50], [s * .90, .05, Fz - .68], (a, t) => a > .85 || noise(a * 5, t * 6, 8) > .66 ? pale : deep, sp * .92, { sway: S, ny: 1 }); }
  return c;
}
function phoneBell(E) { for (const d of [0, .42]) for (let i = 0; i < 6; i++) setTimeout(() => E.blip(i % 2 ? 1180 : 980, .05, 0, .5), (d + i * .055) * 1000); }

export function* life(L) {
  const { add, all, mesh, soft, U, POKE } = L, P = L.by;

  /* ---------- 海兔 ---------- */
  for (const [a, b, yaw, k] of [[.05, .05, 1.9, 1.3], [-.62, -.50, 2.9, .85]]) { const c = add('hare', 'hare', ...at(P.hare, a, b), .15 * k, { yaw, ink: 0, open: 0, h: .06, k }); c.home = [c.x, c.z]; c.m = soft(hare()); c.m.u.uWag.value = .010; c.root.scale.setScalar(k); c.root.add(c.m); }
  // 一团它下的蛋，像黄色的面条
  { const g = new Cloud(1024), p = []; for (let i = 0; i < 60; i++) p.push([Math.sin(i * 1.7) * .040 + Math.sin(i * .31) * .022, .010 + .018 * Math.abs(Math.sin(i * .9)) + i * .0004, Math.cos(i * 1.3) * .038 + Math.cos(i * .23) * .020]); strand(g, p, .0044, [222, 186, 112], K.BODY, .0075); const [x, z] = at(P.hare, .62, .52), c = add('eggs', 'hare', x, z, .07, { name: '海兔的蛋' }); c.root.add(mesh(g)); U.eggs = () => { }; POKE.eggs = (c, E) => E.say('一团细面条，是海兔下的蛋。'); }
  yield;

  /* ---------- 扇贝 ---------- */
  for (const [a, b, R, i] of [[-.35, -.30, .062, 0], [.30, .10, .057, 1], [-.10, .52, .054, 0], [.62, -.45, .050, 1], [-.55, .20, .047, 0]]) { const c = add('scallop', 'scallop', ...at(P.scallop, a, b), R * 1.7, { open: .3, t: 9, h: .02 }), [A, B] = i ? [[204, 128, 84], [240, 214, 176]] : [[178, 96, 84], [226, 170, 140]]; c.R = R; const lo = mesh(valve(R, -1, [226, 208, 178], A)); c.up = G(); c.up.add(mesh(valve(R, 1, A, B))); const o = G(); o.position.set(0, R * .30, -R); o.add(lo, c.up); c.root.add(o); c.o = o; }
  yield;

  /* ---------- 三刺鱼和它的窝 ---------- */
  { const [x, z] = at(P.nest, -.10, -.18), g = new Cloud(2048), G1 = [[104, 116, 62], [142, 122, 74], [78, 88, 50], [176, 160, 112]]; for (let i = 0; i < 330; i++) { const a = rr(0, 6.28), r = .098 * Math.sqrt(rnd()), h = .072 * Math.sqrt(1 - (r / .101) ** 2), X = Math.cos(a) * r, Z = Math.sin(a) * r; if (Math.abs(X) < .026 && Z > .005) { if (h < .056) continue; } const d = a + 1.57 + rr(-.6, .6), l = rr(.012, .030), y = h * rr(.55, 1); strand(g, [[X - Math.cos(d) * l, y * .8, Z - Math.sin(d) * l], [X, y, Z], [X + Math.cos(d) * l, y * .85, Z + Math.sin(d) * l]], .0034, G1[i % 4], K.BODY, .008); }
    for (let i = 0; i < 26; i++) g.push(rr(-.022, .022), rr(.004, .040), rr(-.02, .050), 0, .3, .9, 1, 0, 0, .009, .008, 30, 30, 26, 0, K.BODY, 0); const n = add('nest', 'nest', x, z, .075, { yaw: 1.0, name: '粘起来的窝', h: .03 }); n.root.add(mesh(g));
    const c = add('stickle', 'nest', x, z, .06, { h: 0, t: 0, hit: 0, sp: 0 }); c.m = soft(fish({ L: .135, H: .0175, W: .0105, sp: .0058, fork: .15, top: .35, bot: .5, eye: [96, 226, 236], f: [[196, 196, 166], [150, 156, 132]], col: (t, v) => v < .02 && t < .62 && t > .02 ? [222, 54, 40] : v > .45 ? [72, 110, 108] : (t * 26 | 0) % 2 ? [186, 188, 164] : [156, 162, 146] })); { const s = new Cloud(64); for (const [z0, h] of [[.024, .018], [.006, .020], [-.018, .010]]) strand(s, [[0, .015, z0], [0, .017 + h, z0 - .008]], .0022, [214, 214, 190], K.BODY, .003); c.root.add(mesh(s)); } c.root.add(c.m); c.n = n; c.fx = x; c.fz = z; }
  yield;

  /* ---------- 麦秆虫：站在四根高草叶上 ---------- */
  { const [x, z] = at(P.nest, .05, .56), c = add('skel', 'nest', x, z, .16, { yaw: 0, h: .30, mad: 0 }), g = new Cloud(1024), B = [[-.050, .012, .46, .10], [-.012, -.020, .54, -.08], [.030, .016, .50, .13], [.062, -.012, .42, .02]], pos = (b, y) => { const f = y / b[2]; return [b[0] + b[3] * f * f * .5, y, b[1] + .05 * f * f]; }; for (const b of B) for (let y = .004; y < b[2]; y += .011) { const f = y / b[2], p = pos(b, y), k = rr(.93, 1.06); for (const q of [-1, 1]) g.push(p[0] + q * .0050 * .7, p[1], p[2] + q * .0050 * .7, .7, .1, .7, 0, 1, 0, .0078, .0052, lerp(54, 140, f) * k, lerp(92, 178, f) * k, lerp(48, 78, f) * k, 0, K.TENT, f); }
    c.m = soft(g); c.m.u.uWag.value = 0; c.root.quaternion.identity(); c.root.add(c.m); const s = mesh(shrimp()); c.fs = Array.from({ length: 11 }, (_, i) => { const b = B[i % 4], y = b[2] * (.34 + .60 * ((i * .381) % 1)), o = G(); o.add(i ? s.clone() : s); o.p = pos(b, y); o.f = y / b[2]; o.w = rr(0, 6.28); o.yw = .8 + rr(-1.2, 1.2); o.scale.setScalar(rr(1.5, 2.0)); c.root.add(o); return o; }); }
  yield;

  /* ---------- 灰鲸 ---------- */
  { const c = add('whale', 'whale', ...XZ(17, C), 1.2, { far: 1, wide: 16, h: 0, on: 0, wait: 5, v: 0, d: 1, roll: 0, hidden: 1 }); c.m = soft(whale()); c.m.u.uWag.value = 0; c.b = G(); c.b.add(c.m); c.root.add(c.b); }
  yield;
  { const c = add('phone', 'booth', ...XZ(BOOTH.u, BOOTH.v), .62, { far: 1, h: 1.05, name: '电话亭　拿起听筒', ring: 6, up: 0 }); c.root.visible = false; }
  school(L, 'smelt', 'bed', { cloud: fish({ L: .105, H: .0105, W: .0068, sp: .0062, col: (t, v) => v > .35 ? [92, 122, 118] : v > .05 ? [226, 236, 232] : [196, 206, 200], f: [[176, 190, 184], [148, 164, 160]] }), n: 26, u: 12.2, v: C + 3.6, ru: 1.8, rv: 1.9, y: .62, R: .62, sp: .9, more: { name: '胡瓜鱼' } });

  /* ---------- 行为 ---------- */
  Object.assign(U, {
    hare(c, E) { c.open = Math.max(0, c.open - E.dt * .35); const u = c.m.u; u.uWag.value = .008 + .012 * c.open; u.uBend.value.set(.010 * Math.sin(E.t * .5 + c.k * 9), .006 * Math.sin(E.t * .8), 0); if (c.open > 0) { const s = .045 * E.dt, x = c.x + Math.sin(c.yaw) * s, z = c.z + Math.cos(c.yaw) * s; if (Math.hypot(x - c.home[0], z - c.home[1]) < .32) { c.x = x; c.z = z; } else c.yaw += E.dt * .8; L.sit(c, .4); } if (c.ink > 0) { c.ink -= E.dt; if ((c.q = (c.q || 0) - E.dt) < 0) { c.q = .09; const y = c.y + .10 * c.k; E.puff(c.x, y, c.z, 3, 3, .045); } } },
    scallop(c, E) {
      if (c.go) { c.t += E.dt; const T = 2.1, f = Math.min(1, c.t / T), n = f * 6, cl = Math.abs(Math.sin(Math.PI * n)); if ((n | 0) !== c.n) { c.n = n | 0; if (c.n < 6) { E.blip(230, .04, 90, .8); E.splash(.10, 1100, .06); } } const q = sm(0, 1, f); c.x = lerp(c.from[0], c.go[0], q); c.z = lerp(c.from[1], c.go[1], q); L.sit(c, 1); c.root.position.y += .30 * Math.sin(Math.PI * f) * (1 - .10 * cl); c.root.rotateX(-.5 * Math.sin(Math.PI * f)); c.open = .08 + .55 * cl; if (f >= 1) { c.go = null; c.t = 0; E.puff(c.x, c.y + .02, c.z, 9, 2, .05); E.note('scallop'); } }
      else { c.t += E.dt; const d = dist(E.pt, c), o = d < .20 ? .07 : c.t < 1 ? .1 : .34 + .03 * Math.sin(E.t * .9 + c.R * 900); c.open = lerp(c.open, o, damp(d < .20 ? 14 : 2, E.dt)); } c.up.rotation.x = -c.open; },
    nest() { },
    stickle(c, E) {
      const d = Math.hypot(E.pt.x - c.n.x, E.pt.z - c.n.z), mad = E.pt.on && d < .34; c.t += E.dt; let tx, tz, ty = .055, v = 1.2;
      if (mad) { const a = Math.atan2(c.n.x - E.pt.x, c.n.z - E.pt.z), r = Math.sin(c.t * 9) > 0 ? .012 : .10; tx = E.pt.x + Math.sin(a) * r; tz = E.pt.z + Math.cos(a) * r; v = 9; const l = Math.hypot(c.fx - E.pt.x, c.fz - E.pt.z); if (l < .035 && !c.hit) { c.hit = 1; E.blip(150, .04, 80); E.puff(E.pt.x, c.y + .06, E.pt.z, 2, 0, .01); E.note('stickle'); } if (l > .07) c.hit = 0; }
      else { tx = c.n.x + Math.sin(c.t * .55) * .13; tz = c.n.z + Math.cos(c.t * .73) * .11; ty = .075 + .012 * Math.sin(c.t * 1.3); }
      const k = damp(v, E.dt), dx = tx - c.fx, dz = tz - c.fz; c.fx += dx * k; c.fz += dz * k; const face = mad ? Math.atan2(E.pt.x - c.fx, E.pt.z - c.fz) : Math.hypot(dx, dz) > .02 ? Math.atan2(dx, dz) : c.yaw; c.yaw = turn(c.yaw, face, damp(mad ? 16 : 3, E.dt)); c.x = c.fx; c.z = c.fz; c.y = lerp(c.y || 0, height(c.fx, c.fz) + ty, damp(5, E.dt)); c.root.position.set(c.fx, c.y, c.fz); c.root.rotation.set(0, c.yaw, 0); c.m.u.uBend.value.x = Math.sin(E.t * (mad ? 34 : 13)) * (mad ? .016 : .008); c.m.u.uWag.value = 0;
    },
    skel(c, E) { c.mad = Math.max(0, c.mad - E.dt); const w = .050 * Math.sin(E.t * .9) + .02 * Math.sin(E.t * 2.1), q = .036 * Math.sin(E.t * .8 + 1); c.m.u.uBend.value.set(w, 0, q); c.fs.forEach((o, i) => { const f = o.f * o.f, a = c.mad ? 9 : 1.7 + (i % 3) * .3, s = Math.max(0, Math.sin(E.t * a + o.w)); o.position.set(o.p[0] + w * f, o.p[1], o.p[2] + q * f); o.rotation.set(.15 + (c.mad ? .75 : .85) * s * s, o.yw + (c.mad ? .5 * Math.sin(E.t * 5 + i) : .1 * Math.sin(E.t * .6 + i)), 0, 'YXZ'); }); },
    // 一趟：从地块的一头游到另一头，中间那几米侧过身去吸沙
    whale(c, E) {
      const me = E.me, here = Math.abs(me.v - C) < 8 && me.u > 7.4 && E.sea > .10; if (!c.on) { c.hidden = 1; if (here && (c.wait -= E.dt) < 0) { c.on = 1; c.d = c.d > 0 ? -1 : 1; c.v = C - c.d * 13; c.u = me.u < 14.4 ? clamp(me.u + 3.0, 14.2, 17) : clamp(me.u - 4.0, 11.6, 13.4); c.roll = 0; E.splash(.30, 150, 4); E.blip(58, 1.8, 44, .4); } return; }
      c.hidden = 0; const s = c.v * c.d - C * c.d, eat = sm(-5.2, -3.4, s) * sm(5.6, 3.8, s); c.v += c.d * E.dt * lerp(1.7, 1.05, eat); c.roll = lerp(c.roll, eat, damp(1.6, E.dt)); const u = c.u + .35 * Math.sin(c.v * .4), [x, z] = XZ(u, c.v), g = height(x, z), top = E.sea - .86; c.x = x; c.z = z; c.y = Math.min(top, g + lerp(1.02, .80, c.roll)); const beat = Math.sin(E.t * 1.7);
      c.root.position.set(x, c.y + .05 * beat, z); c.yaw = c.d > 0 ? Math.PI * .75 : -Math.PI * .25; c.root.rotation.set(.05 * c.roll, c.yaw + .05 * Math.cos(c.v * .4), 0, 'YXZ'); c.b.rotation.z = c.roll * 1.35; c.m.u.uBend.value.set(0, .52 * beat, 0);
      if (c.roll > .55) { const q = 2.6 * c.d, [hx, hz] = XZ(u, c.v + q); if ((c.q = (c.q || 0) - E.dt) < 0) { c.q = .10; E.puff(hx, height(hx, hz) + .08, hz, 5, 2, .34, [156, 144, 114]); const [bx, bz] = XZ(u, c.v + q * .4); E.puff(bx, height(bx, bz) + .18, bz, 2, 3, .30, [128, 118, 92]); } if (Math.abs(c.v - me.v) < 2.6) { if (!c.said) { c.said = 1; E.splash(.4, 240, 2.4); } E.see('whale'); } }
      if (s > 13) { c.on = 0; c.wait = 24; c.said = 0; c.hidden = 1; [c.x, c.z] = XZ(17, C); }
    },
    phone(c, E) { c.hidden = 0; c.up = Math.max(0, c.up - E.dt); const d = Math.hypot(E.me.x - c.x, E.me.z - c.z); if (E.night > .6 && !c.up && d < 5 && (c.ring -= E.dt) < 0) { c.ring = 5; phoneBell(E); } if (c.hum && c.up > 0 && E.t > c.hum) { c.hum = E.t + .7; E.blip(96, .8, 95, .45); E.blip(192, .8, 190, .22); } if (!c.up) c.hum = 0; }
  });
  Object.assign(POKE, {
    hare(c, E) { c.ink = 1.3; c.open = 3.2; E.blip(120, .18, 70); E.splash(.22, 420, .5); E.note('hare'); },
    scallop(c, E) { if (c.go) return; const p = P.scallop, [cu, cv] = [p.u, p.v]; let best = null, bd = -1; for (let i = 0; i < 24; i++) { const a = any(0, 6.28), r = any(.45, .75), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, [u, v] = UV(x, z); if (Math.hypot((u - cu) / p.ru, (v - cv) / p.rv) > .85) continue; const e = Math.min(...all.filter(o => o.type === 'scallop' && o !== c).map(o => Math.hypot(o.x - x, o.z - z))); if (e > bd) { bd = e; best = [x, z, a]; } } if (!best) return; c.go = best; c.from = [c.x, c.z]; c.yaw = best[2]; c.t = 0; c.n = -1; E.puff(c.x, c.y + .02, c.z, 12, 2, .05); },
    nest(c, E) { E.say('草屑一根一根粘在一起，中间留了一条过道。主人就在旁边。'); },
    stickle(c, E) { E.blip(150, .04, 80); },
    skel(c, E) { c.mad = 3; E.blip(1900, .02, 1500, .5); E.blip(1700, .02, 1300, .4); E.note('skel'); },
    whale(c, E) { E.say('别去碰它，看着就好。'); },
    phone(c, E) { c.up = 5; E.blip(1500, .02, 700); if (E.night > .6) { c.hum = E.t + .3; E.say('听筒里没有人说话，只有一个低低的音，嗡——，一直哼着。像是从桥桩那边传来的。', 7); } else E.say('听筒里只有沙沙的水声。夜里再来听听。', 5); },
    smelt(c, E) { c.sc = 1; }
  });
}
