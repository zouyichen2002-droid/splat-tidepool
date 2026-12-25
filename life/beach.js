// 沉船滩上的动物。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, pool, clamp, lerp } from '../coast.js';
import { YAW, wrack } from '../props.js';
import { edge, flat, rip, TIMBER } from '../zones/beach.js';
import { V0, ZW } from '../grid.js';
import { common } from './common.js';
import { G, damp, turn, m, any, dist, snail, strand, bird } from './kit.js';
import { fish } from './swim.js';

const C = V0 + ZW * 1.5;
export const notes = [
  ['mole', '沙蟹', '浪边，碰一下沙里冒出来的两根小羽毛', '它不掉头，倒着往下挖，一眨眼就没了。', '从动手到完全埋住，大约只要一秒半；慢一点，下一个浪就把它卷走了。那两根羽毛是触角，浪往回退的时候张开，滤水里的浮游生物吃。'],
  ['sander', '三趾滨鹬', '浪边，站住别动，等它们自己跑过来', '浪退它们追，浪来它们逃，趁沙子还软，飞快地啄几口。', '浪刚退的时候沙子最松，里面的沙蟹最好找。它们比别的滨鹬少一根朝后的脚趾，所以叫三趾滨鹬。'],
  ['hopper', '跳虾', '把最大那堆海草掀开；或者夜里过来，站着等一会儿', '一群小东西四处乱蹦，几秒钟就钻进沙里不见了。', '它们是虾的亲戚，却不能一直泡在水里，会淹死。加州大学圣巴巴拉分校的人算过，它们挖洞翻动的沙子，一米长的海滩上一天最多有五十公斤。'],
  ['ripple', '沙纹', '沙沟边，用手指把沙纹抹平，等一会儿', '抹平的地方，又一道一道长了回来。', '水来回晃，平平的沙子上自己就会起波纹。1904 年，英国皇家学会第一次有女性宣读自己的论文，写的就是沙纹。她叫赫莎·艾尔顿，在海边看着看着迷上了它。'],
  ['dollar', '沙钱', '沙沟里，用手指来回搅水；涨潮时它自己也会', '水一流动，它们一个个竖起来，半截插在沙里，像架子上的盘子。', '站着，才能从流过的水里捞吃的。水不动就平躺，浪太大也平躺。小沙钱还会吞下粗沙粒，给自己压重。'],
  ['moon', '月螺', '沙沟里，按一下那个鼓鼓的大身子', '水从身子里喷出来，脚越缩越小，最后整个收进壳里。', '它的脚里有空腔，灌满水就胀开，几乎能把壳盖住。要躲的时候先把水排掉，再用一片硬盖子把门关上。'],
  ['collar', '沙领子', '沙沟边上，碰一下那圈灰色的软圈', '软软的一圈，全是沙子粘成的，中间空着。', '这是月螺的卵：一层沙，一层卵，再一层沙，一圈里最多能有五十万颗。小螺离开以后，它自己就散了。'],
  ['drill', '带圆洞的贝壳', '沙沟边上，把那片贝壳翻过来', '洞又圆又齐，边上还有一圈斜坡，像用钻头打的。', '凶手是月螺。它一点一点地磨，一天大约只能钻进去半毫米，吃一只蛤平均要四天。'],
  ['teredo', '船蛆', '船边的水坑，碰一下旧木梁上的小白须', '一排小白须同时缩进木头里，只剩下针眼大的洞。', '它不是虫，是蛤：两片小壳长在头上当钻头。据说布鲁内尔看了它怎么挖洞，才想出盾构的办法；1825 年动工的泰晤士河隧道，就是这样挖通的。'],
  ['grunion', '银汉鱼', '沉船滩，夜里，潮水涨到最高的时候，在船头右边的水边站着等', '浪一退，沙上全是银光闪闪的小鱼。母鱼竖着往沙里钻，公鱼弯着身子围住它。', '它们只在满月、新月之后的三四个晚上来，每晚一到三个小时。卵埋在沙里，等下一回大潮把沙子掀开，浪一摇，两三分钟就全孵出来了。']
];

export function* life(L) {
  const { all, by, add, sit, find, far, mesh, soft, step, U, POKE } = L, { hermit, empty, sculpin, anemone, wet } = common(L);

  /* ---------- 浪边 ---------- */
  { const b = new Cloud(512), f = new Cloud(256); b.in(0, .013, 0).ball(.021, .015, .034, 0, .0058, (x, y, z) => m(Math.sin(z * 11) > .55 ? [150, 146, 150] : y < 0 ? [222, 212, 196] : [184, 178, 176])).out(); for (const q of [-1, 1]) { strand(b, [[q * .007, .018, .030], [q * .009, .030, .040]], .0026, [90, 80, 84]); strand(b, [[q * .012, .006, .02], [q * .030, .002, .030]], .0036, [206, 190, 172]); for (let i = 0; i < 7; i++) { const t = i / 6; f.push(q * (.006 + t * .034), .005 + t * .022, .008 + t * .024, 0, .7, .7, q, .4, .4, .0062, .0042 + .002 * (i % 2), 92, 70, 66, 0, K.BODY); } }
    const B = mesh(b), F = mesh(f); for (let i = 0; i < 11; i++) { const c = add('mole', 'swash', ...XZ(by.swash.u + .3, by.swash.v), .05, { a: rr(-.12, .62), b: rr(-1.05, 1.05), up: 0, dig: 1, u0: -99, ph: rr(0, 6) }); c.body = G(); c.body.add(i ? B.clone() : B); c.fe = G(); c.fe.add(i ? F.clone() : F); c.root.scale.setScalar(1.45); c.root.add(c.body, c.fe); } }
  yield;
  const flock = { v: C - 2.2, t: 3 };
  for (let i = 0; i < 6; i++) { const b = bird(mesh, { len: .125, w: .032, h: .032, leg: .042, tail: .018, tilt: .12, nk: [.030, .020], r: .0165, bill: .030, sp: .0068, line: .05, back: [158, 150, 140], back2: [122, 116, 112], belly: [240, 236, 226], throat: [240, 236, 226], cap: [176, 168, 158], billC: [30, 28, 30], legC: [34, 32, 34], span: .13, chord: .05, wing: (s, f) => f > .42 && f < .62 ? [242, 240, 232] : [92, 90, 94] }), c = add('sander', 'swash', ...XZ(3, flock.v + i * .3), .09, { far: 1, h: .07, b, o: rr(0, .5), dv: (i - 2.5) * .34 + rr(-.1, .1), ph: rr(0, 6), run: 0, fly: 0, peck: 0, wide: 13 }); c.root.add(b.root); }
  yield;

  /* ---------- 海草堆和跳虾 ---------- */
  { const p = by.wrack, [x, z] = XZ(p.u + .1, p.v), y = height(x, z), c = add('pile', 'wrack', x, z, .42, { at: () => y, yaw: 0, k: 0, to: 0, h: .06, name: '海草堆　掀开' }), w = new Cloud(4096), pv = XZ(-.24, 0); w.in(-x - pv[0], -y, -z - pv[1]); wrack(w, p.u + .1, p.v, .52, .115, 190); w.out(); c.body = G(); c.body.position.set(pv[0], 0, pv[1]); c.body.rotation.order = 'YXZ'; c.g = G(); c.g.rotation.y = -YAW; c.g.add(mesh(w)); c.body.rotation.y = YAW; c.body.add(c.g); c.root.add(c.body); L.sit(c);
    const h = new Cloud(128); for (let i = 0; i < 7; i++) { const f = i / 6, k = 1 - Math.abs(f - .45) * .8; h.push(0, .006 + .009 * Math.sin(f * 3.1), .014 - f * .028, 0, .8, .4, 0, .3, 1, .0052, .0056 * k, 168 - f * 40, 136 - f * 36, 98 - f * 26, 0, K.BODY); } strand(h, [[0, .006, -.012], [0, .001, -.004], [0, .002, .008]], .0022, [170, 140, 100]); const H = mesh(h); for (let i = 0; i < 18; i++) { const c2 = add('hop', 'wrack', x, z, .035, { name: '跳虾', at: null, hidden: true, n: 0, f: 1, wait: rr(0, 6), P: c }); c2.root.scale.setScalar(1.5); c2.root.add(i ? H.clone() : H); } }
  yield;

  /* ---------- 沙沟 ---------- */
  { const d = new Cloud(1024); d.ball(.036, .0065, .036, 0, .0052, (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return m(y > 0 && r > .16 && r < .72 && Math.abs(Math.sin(a * 2.5 + .4)) > .93 - r * .2 ? [176, 140, 150] : noise(x * 6, 2, z * 6) > .55 ? [92, 62, 84] : [116, 80, 100]); }); const D = mesh(d); for (let i = 0; i < 17; i++) { const [x, z] = find('runnel', rr(-.35, .35), -.55 + i * .058 + rr(-.03, .03), wet(.09, .9, .012)), c = add('dollar', 'runnel', x, z, .042, { k: 0, st: 0, ry: -.4 + rr(-.25, .25) }); c.yaw = c.ry; c.body = G(); c.body.add(i ? D.clone() : D); c.root.add(c.body); } }
  yield;
  { const c = add('moon', 'runnel', ...find('runnel', .05, .62, wet(.09, .9)), .095, { hide: 0, h: .04 }), s = new Cloud(4096), f = new Cloud(2048); snail(s, .040, [206, 184, 152], [172, 146, 116]); f.in(0, .010, .012).ball(.066, .017, .088, m([188, 168, 146], [164, 142, 122], { f: 30 }), .0062).out(); for (const q of [-1, 1]) strand(f, [[q * .012, .018, .092], [q * .018, .020, .112]], .0030, [196, 176, 156]); c.sh = G(); c.sh.add(mesh(s)); c.sh.rotation.set(-.35, .4, .2); c.sh.position.set(0, .012, -.012); c.foot = G(); c.foot.add(mesh(f)); c.root.add(c.foot, c.sh); c.home = [c.x, c.z]; c.t = 0; }
  { const c = add('collar', 'runnel', ...XZ(by.runnel.u + .80, by.runnel.v - .62), .10, { wob: 0 }), k = new Cloud(2048); for (let i = 0; i < 90; i++) for (let j = 0; j < 8; j++) { const a = i / 90 * 5.7, f = (j + .5) / 8, r = lerp(.088, .050, f) + .005 * Math.sin(a * 9) * (1 - f), y = .004 + f * .034 + .003 * Math.sin(a * 7), x = Math.cos(a) * r, z = Math.sin(a) * r, q = rr(.86, 1.1); for (const s of [1, -1]) k.push(x + Math.cos(a) * .002 * s, y, z + Math.sin(a) * .002 * s, Math.cos(a) * s, .5, Math.sin(a) * s, -Math.sin(a), 0, Math.cos(a), .0062, .0040, 164 * q, 150 * q, 126 * q, 0, K.BODY); } c.body = G(); c.body.add(mesh(k)); c.root.add(c.body); }
  { const c = add('drill', 'runnel', ...XZ(by.runnel.u + .78, by.runnel.v + .95), .07, { k: 0, to: 0, yaw: .5 }), s = new Cloud(2048), hx = .010, hz = -.012; for (let i = 0; i < 520; i++) { const t = Math.sqrt((i + .5) / 520), a = i * 2.39996, x = Math.cos(a) * t * .046, z = Math.sin(a) * t * .036 + .004 * Math.cos(a), y = .020 * (1 - t * t) + .002, d = Math.hypot(x - hx, z - hz), g = Math.round(t * 13) % 2 ? .90 : 1.03; if (d < .0036) continue; for (const q of [1, -1]) { const C2 = d < .0072 ? [246, 240, 226] : q > 0 ? [214 * g, 196 * g, 166 * g] : [238, 226, 214]; s.push(x, y - (q > 0 ? 0 : .0025), z, x * 9 * q, q, z * 9 * q, 1, 0, 0, .0038, .0036, ...C2, 0, K.BODY); } } for (let i = 0; i < 6; i++) s.push(hx + rr(-.002, .002), .0125, hz + rr(-.002, .002), 0, 1, 0, 1, 0, 0, .0032, .0032, 34, 28, 26, 0, K.BODY); c.body = G(); c.body.add(mesh(s)); c.root.add(c.body); }
  yield;
  // 沙纹：找一块纹路最清楚的地方，盖一层「抹平了的沙」，平时缩成零
  { let bx = 0, bz = 0, bk = -1; for (let i = 0; i < 500; i++) { const u = by.runnel.u + rr(-.95, .75), v = by.runnel.v + rr(-1.4, 1.4), [x, z] = XZ(u, v), y = height(x, z), k = rip(x, z, u, y)[0] - (pool(x, z) > y ? .3 : 0) - Math.abs(v - by.runnel.v) * .05; if (k > bk && far(all, .3)(x, z)) { bk = k; bx = x; bz = z; } } const k = new Cloud(1024), c = add('ripple', 'runnel', bx, bz, .26, { a: null, dirty: 0, was: 0, yaw: 0, at: () => 0 }); for (let i = 0; i < 520; i++) { const r = Math.sqrt((i + .5) / 520) * .34, a = i * 2.39996, x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r, y = height(x, z), q = flat(x, y, z); k.push(x - bx, y + .007, z - bz, 0, 1, 0, .707, 0, -.707, 0, .024, ...q, 0, K.GROUND); } c.g = mesh(k); c.g.frustumCulled = false; c.a = new Float32Array(520); c.y0 = height(bx, bz); c.at = () => 0; c.root.add(c.g); sit(c); c.h = c.y0; }
  yield;

  /* ---------- 船边的水坑 ---------- */
  { const T = TIMBER, [x, z] = XZ(T.u, T.v), yw = YAW + T.yaw, on = t => [x + Math.cos(yw) * (t - .5) * T.L, T.y - .06 * t * T.L, z - Math.sin(yw) * (t - .5) * T.L], p0 = on(.66), c = add('teredo', 'wreck', p0[0], p0[2], .30, { at: () => p0[1], yaw: 0, k: 1, shut: 0, h: .06 }); c.sip = []; for (let i = 0; i < 15; i++) { const p = on(.38 + i * .040 + rr(-.012, .012)), a = rr(.9, 2.0), ny = Math.sin(a), n = Math.cos(a), g = G(), s = new Cloud(64), dx = Math.sin(yw) * n, dz = Math.cos(yw) * n; g.position.set(p[0] + dx * T.r - p0[0], p[1] + ny * T.r * .92 - p0[1], p[2] + dz * T.r - p0[2]); for (const q of [-1, 1]) strand(s, [[0, 0, 0], [dx * .020 + Math.cos(yw) * q * .006, ny * .024, dz * .020 - Math.sin(yw) * q * .006], [dx * .032 + Math.cos(yw) * q * .018, ny * .044, dz * .032 - Math.sin(yw) * q * .018]], .0052, [250, 244, 230], K.BODY, .006); g.add(mesh(s)); c.root.add(g); c.sip.push(g); } sit(c); }
  yield; anemone('wreck', .52, -.52, .055); sculpin('runnel', -.15, -.05); sculpin('wreck', .1, -.55); hermit('runnel', .25, .30, .022, 0); hermit('wreck', .35, .40, .021, 2); empty('runnel', -.25, .42, .028, 3);

  yield;
  /* ---------- 银汉鱼：夜里潮水高的时候，跟着浪冲上来产卵。母鱼带着几条公鱼凑成一堆，别的在水边扑腾 ---------- */
  { const F = k => { const L = .20 * k, H = .0190 * k, W = .0140 * k, c = fish({ L, H, W, sp: .0085, fork: .5, top: .5, bot: .45, eye: [20, 22, 26], f: [[214, 226, 224], [176, 192, 194]], col: (t, v) => v > .6 ? [112, 156, 158] : v > .1 ? [255, 255, 255] : [228, 236, 240] }); for (const q of [-1, 1]) for (const [t, r] of [[.30, .012], [.46, .016], [.60, .010]]) c.push(q * W * 1.02, H * .30, L * (.5 - t * .8), q, .45, 0, 0, 0, 1, r * k, .0042 * k, 214, 238, 255, .55, K.GLOW, clamp((t * .8 - .28) / .72)); return c; };
    const one = mesh(F(.92)), put = (v, d, n) => { const c = add('grunion', 'beach', ...XZ(1, v), n ? .20 : .13, { far: 1, h: .04, v, d, st: 'sea', t: 0, wait: rr(0, 5), hidden: true, flop: 0, solo: !n }); c.fs = Array.from({ length: n || 1 }, (_, j) => { const g = G(); g.rotation.order = 'YXZ'; if (n) { g.q = soft(F(j ? rr(.86, .98) : 1.14)); g.q.u.uWag.value = 0; } else g.q = one.clone(); g.add(g.q); g.a = c.a0 = j < 2 ? rr(0, 6.28) : c.a0 + rr(1.5, 2.6); g.r = rr(.036, .056); g.s = rnd() < .5 ? -1 : 1; g.ph = rr(0, 6); c.root.add(g); return g; }); };
    for (let i = 0; i < 9; i++) put(C + 1.40 + i * .50 + rr(-.16, .16), rr(.06, .44), 2 + (i * 7 % 3)); for (let i = 0; i < 24; i++) put(C + 1.30 + i * .186 + rr(-.1, .1), rr(-.16, .40), 0); }

  /* ---------- 行为 ---------- */
  const hopOut = (c, x, z, n) => { c.hidden = false; c.n = n; c.f = 1; c.x = x; c.z = z; };
  Object.assign(U, {
    mole(c, E) {
      const p = by.swash, tu = p.u + c.a; c.up = Math.max(0, c.up - E.dt); if (!c.go && Math.abs(tu - c.u0) > .30) { if (c.u0 < -9) { [c.x, c.z] = XZ(tu, p.v + c.b); } else c.go = XZ(tu, p.v + c.b); c.u0 = tu; }
      if (c.go) { c.dig = lerp(c.dig, 0, damp(7, E.dt)); if (c.dig < .25 && step(c, c.go, .55, E.dt, Math.PI)) { c.go = null; c.yaw = YAW + any(-.4, .4); } } else c.dig = c.up > 1.5 ? lerp(c.dig, 0, damp(14, E.dt)) : Math.min(1, c.dig + E.dt / 1.5);
      if (c.up > 0 && c.up < 1.5 && !c.go) { const [a, b] = XZ(-.05, 0); c.x += a * E.dt; c.z += b * E.dt; } sit(c, .3); c.body.position.y = -.040 * c.dig; c.body.rotation.x = .5 * sm(0, .5, c.dig) + (c.dig > .05 && c.dig < .95 ? Math.sin(E.t * 40) * .1 : 0); const w = c.dig > .92 ? (c.sub > 0 ? .75 + .5 * Math.sin(E.t * 2.1 + c.ph) : .30) : .01; c.fe.scale.setScalar(lerp(c.fe.scale.x, Math.max(.01, w), damp(4, E.dt))); c.body.visible = c.dig < .98;
    },
    sander(c, E) {
      if (c.dv < -.8 && (flock.t -= E.dt) < 0) { flock.t = any(4, 9); flock.to = clamp(flock.v + any(-1.8, 1.8), C - 5.4, C + 4.2); } const [, mv] = [0, E.me.v], near = Math.hypot(E.me.x - c.x, E.me.z - c.z), calm = E.me.still > 2.5;
      if (c.dv < -.8) { if (calm && Math.abs(mv - flock.v) < 6) flock.to = clamp(mv + .2, C - 5.6, C + 4.6); flock.v += clamp((flock.to ?? flock.v) - flock.v, -.45 * E.dt, .45 * E.dt); }
      if (near < (E.me.still > .5 ? .55 : 1.5) && !c.fly) { c.fly = 1; const s = Math.sign(flock.v - mv) || 1; flock.v = flock.to = clamp(mv + s * 4.5, C - 5.6, C + 4.8); if (Math.abs(flock.v - mv) < 2.5) flock.v = flock.to = clamp(mv - s * 4.5, C - 5.6, C + 4.8); for (const o of all) if (o.type === 'sander') o.fly = 1; E.blip(2100, .05, 1700); }
      const w = Math.sin(E.t * 1.05 + 2.2), v = flock.v + c.dv, u = edge(E.sea + .05 * w + .02, v) - .16 - c.o * .5 + (w < -.2 ? .25 : 0), [tx, tz] = XZ(u, v), dx = tx - c.x, dz = tz - c.z, l = Math.hypot(dx, dz);
      if (c.fly) { c.fly = Math.max(.001, c.fly - E.dt * .25); const s = Math.min(1, 3.4 * E.dt / Math.max(l, .001)); c.x += dx * s; c.z += dz * s; c.up = lerp(c.up || 0, l > .7 ? .75 : 0, damp(l > .7 ? 4 : 5, E.dt)); if (l > .05) c.yaw = turn(c.yaw, Math.atan2(dx, dz), damp(9, E.dt)); if (l < .3 && c.up < .03) { c.fly = 0; c.up = 0; } c.run = 0; }
      else { const go = c.run ? l > .05 : l > .16; c.run = go ? 1 : 0; if (go) step(c, [tx, tz], Math.min(1.25, .35 + l * 1.6), E.dt); else c.yaw = turn(c.yaw, YAW + Math.sin(E.t * .7 + c.ph) * 1.2, damp(3, E.dt)); c.up = 0; }
      sit(c, 1); c.root.position.y += c.up; const b = c.b, ph = E.t * 34 + c.ph, pk = !c.run && !c.fly && Math.sin(E.t * 1.3 + c.ph * 3) > -.3 ? 1 : 0; b.legs.forEach((g, i) => { g.rotation.x = c.fly ? 1.3 : c.run ? Math.sin(ph + i * 3.14) * .9 : 0; }); b.head.rotation.x = pk ? .9 + Math.max(0, Math.sin(E.t * 19 + c.ph)) * .75 : 0; b.body.rotation.x = pk ? .25 : 0; b.wings.forEach((g, i) => { g.visible = !!c.fly; g.rotation.z = (i ? 1 : -1) * Math.sin(E.t * 36 + c.ph) * .8; });
      if (E.me.still > 3 && near < 3.2 && !c.fly && !(E.me.focus && E.me.focus.id !== 'swash')) E.see('sander');
    },
    // 等浪：sea；冲上来：ride；竖着钻沙：dance；跟着后面的浪回去：go
    grunion(c, E) {
      c.t += E.dt; c.flop = Math.max(0, c.flop - E.dt); const ok = E.night > .6 && E.sea > .16, w = Math.sin(E.t * .7 + c.v * .35), near = Math.hypot(E.me.x - c.x, E.me.z - c.z);
      if (c.st === 'sea') { c.hidden = true; if (!ok || w < .9 || c.t < c.wait) return; c.st = 'ride'; c.t = 0; c.hidden = false; c.u1 = edge(E.sea + .02, c.v) - c.d; c.u0 = c.u1 + c.d + .9; c.dv = any(-.25, .25); c.stay = c.solo ? any(3, 9) : any(9, 13); c.yaw = YAW + Math.PI + any(-.6, .6); E.splash(clamp(.22 - near * .03, 0, .18), 900, .3); if (near < 7 && !c.told) { for (const o of all) if (o.type === 'grunion') o.told = 1; E.say('浪里有东西一闪一闪的。站着别动。', 5); } }
      if (c.st === 'dance' && (c.t > c.stay || !ok) && (w > .8 || !ok)) { c.st = 'go'; c.t = 0; }
      const k = c.st === 'ride' ? sm(0, 1, c.t / 1.1) : c.st === 'go' ? 1 - sm(0, 1, c.t / 1.5) : 1, up = c.solo ? 0 : c.st === 'dance' ? sm(.6, 2.0, c.t) : c.st === 'go' ? sm(.35, 0, c.t) : 0; [c.x, c.z] = XZ(lerp(c.u0, c.u1, k), c.v + c.dv * (1 - k)); sit(c, .4); if (c.st !== 'dance' && Math.random() < E.dt * 4) E.rip(c.x, c.z, .45);
      const back = c.st === 'go' ? sm(0, .4, c.t) * 3.1 : 0, fl = c.flop > 0 ? 1 : 0; c.fs.forEach((g, j) => {
        const s = Math.sin(E.t * (c.st === 'dance' ? 11 : 19) + g.ph), q = g.q.u && g.q.u.uBend.value;
        if (c.solo) { const jump = c.st === 'dance' ? Math.max(0, Math.sin(E.t * 2.3 + g.ph) - .55) * 2 : 1, h = Math.abs(Math.sin(E.t * 13 + g.ph)) * (jump + fl); g.position.set(0, .016 + .030 * h, 0); g.rotation.set(.35 * s * jump, back + Math.sin(E.t * .9 + g.ph) * .5 + .34 * s * jump, 1.15 * g.s * (c.st === 'dance' ? 1 : 0)); }
        else if (!j) { g.position.set(0, lerp(.018, .050, up) + fl * .05 * Math.abs(s), 0); g.rotation.set(-1.30 * up, back + up * (g.a + .8 * Math.sin(E.t * 6.5 + g.ph)), 0); q.set(.030 * s, 0, 0); }
        else { const r = lerp(.075, g.r, up); g.position.set(Math.cos(g.a) * r, .016 + fl * .06 * Math.abs(s), Math.sin(g.a) * r); g.rotation.set(-.12 * up, back + up * (1.571 - g.a + (g.s > 0 ? 1.571 : -1.571) + .12 * s), up * .85 * g.s); q.set(-g.s * .055 * up + .022 * s, 0, 0); }
      });
      if (c.st === 'ride' && c.t > 1.1) { c.st = 'dance'; c.t = 0; } else if (c.st === 'go' && c.t > 1.5) { c.st = 'sea'; c.t = 0; c.wait = any(0, 5); }
      if (c.st === 'dance' && !c.solo && c.t > 2.6 && near < 4.2 && E.me.still > 1 && !E.dive && !E.me.focus) E.see('grunion');
    },
    pile(c, E) { c.k = clamp(c.k + Math.sign(c.to - c.k) * E.dt * 1.9, 0, 1); const s = sm(0, 1, c.k); c.body.rotation.x = -2.0 * s; c.body.position.y = .05 * s; c.name = c.to ? '海草堆　放回去' : '海草堆　掀开'; if (c.to && (c.open = (c.open || 0) + E.dt) > 9) { c.to = 0; c.open = 0; } },
    hop(c, E) {
      if (c.hidden) { if (E.night > .7 && (c.wait -= E.dt) < 0) { const a = any(0, 6.28), r = any(.3, 1.3); hopOut(c, c.P.x + Math.cos(a) * r, c.P.z + Math.sin(a) * r, 2 + Math.random() * 6 | 0); c.wait = any(1, 5); } return; }
      c.f += E.dt / .27; if (c.f >= 1) { if (c.p1) { c.x = c.p1[0]; c.z = c.p1[1]; c.p1 = null; c.rest = E.night > .7 ? any(0, .9) : any(0, .12); } if ((c.rest -= E.dt) > 0) { sit(c); return; } if (c.n-- <= 0) { c.hidden = true; return; } const a = c.dir != null && c.n > 1 ? c.dir + any(-.7, .7) : any(0, 6.28), r = any(.10, .26); c.p0 = [c.x, c.z]; c.p1 = [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; c.hh = any(.07, .24); c.f = 0; c.yaw = Math.atan2(Math.cos(a), Math.sin(a)); }
      c.x = lerp(c.p0[0], c.p1[0], c.f); c.z = lerp(c.p0[1], c.p1[1], c.f); sit(c, 1); c.root.position.y += Math.sin(Math.PI * c.f) * c.hh; if (E.night > .7 && E.me.still > 2 && Math.hypot(E.me.x - c.x, E.me.z - c.z) < 2.4) E.see('hopper');
    },
    dollar(c, E) { const d = dist(E.pt, c), flow = E.sea > pool(c.x, c.z) + .02; c.st = d < .50 && E.pt.v > .30 ? Math.min(1.7, c.st + E.dt * 1.5) : Math.max(0, c.st - E.dt * .16); const o = flow || c.st > .55 ? 1 : 0; c.k = lerp(c.k, o, damp(o ? 1.1 : .5, E.dt)); c.body.rotation.x = -1.22 * c.k; c.body.position.y = lerp(.0035, .016, c.k); if (c.k > .75 && E.me.focus === by.runnel && all.filter(q => q.type === 'dollar' && q.k > .75).length > 3) E.see('dollar'); },
    moon(c, E) { c.hide = Math.max(0, c.hide - E.dt); const o = c.hide > 0 ? 0 : 1; c.o = lerp(c.o ?? 1, o, damp(o ? .8 : 5, E.dt)); c.foot.scale.set(Math.max(.05, c.o), Math.max(.2, c.o), Math.max(.05, c.o)); c.sh.position.y = lerp(-.004, .012, c.o); if (o && c.o > .9) { c.t += E.dt * .035; const x = c.home[0] + Math.sin(c.t) * .22, z = c.home[1] + Math.cos(c.t * .7) * .22 - .22; c.yaw = turn(c.yaw, Math.atan2(x - c.x, z - c.z), damp(.8, E.dt)); if (L.okFloor(x, z, c.y)) { c.x = x; c.z = z; } sit(c, .3); } },
    collar(c, E) { c.wob = Math.max(0, c.wob - E.dt); c.body.rotation.x = Math.sin(E.t * 17) * .10 * c.wob; c.body.rotation.z = Math.cos(E.t * 14) * .08 * c.wob; },
    drill(c, E) { c.k = clamp(c.k + Math.sign(c.to - c.k) * E.dt * 2.2, 0, 1); const s = sm(0, 1, c.k); c.body.rotation.z = s * Math.PI; c.body.position.y = Math.sin(s * Math.PI) * .05 + .021 * s; },
    ripple(c, E) {
      const g = c.g.geometry.attributes, on = E.pt.on && E.me.focus === by.runnel, px = E.pt.x - c.x, pz = E.pt.z - c.z; if (!c.dirty && !(on && Math.hypot(px, pz) < .4)) return; let mx = 0;
      for (let i = 0; i < c.a.length; i++) { if (on && E.pt.v > .08 && Math.hypot(g.aPos.getX(i) - px, g.aPos.getZ(i) - pz) < .075) c.a[i] = 1.25; else if (c.a[i] > 0) c.a[i] = Math.max(0, c.a[i] - E.dt / 7); mx = Math.max(mx, c.a[i]); g.aS.setX(i, .125 * sm(0, .8, c.a[i])); } g.aS.needsUpdate = true;
      if (mx > 1 && !c.dirty) { c.dirty = 1; E.say('抹平了。手拿开，等一等。'); } if (c.dirty && mx < .06) { c.dirty = 0; E.note('ripple'); }
    },
    teredo(c, E) { if (dist(E.pt, c) < .5 && E.pt.v > 1.6) c.shut = E.t + 2.5; const o = E.t > c.shut ? 1 : 0; c.k = lerp(c.k, o, damp(o ? 1 : 16, E.dt)); c.sip.forEach((g, i) => g.scale.setScalar(Math.max(.02, c.k * (.85 + .2 * Math.sin(E.t * 1.4 + i))))); }
  });
  Object.assign(POKE, {
    mole(c, E) { c.up = 1.75; E.blip(500, .05, 300); E.splash(.12, 2400, .1); E.note('mole'); },
    sander(c, E) { if (!c.fly) { flock.v = flock.to = clamp(flock.v + (E.me.v > flock.v ? -3.5 : 3.5), C - 5.6, C + 4.8); for (const o of all) if (o.type === 'sander') o.fly = 1; E.blip(2100, .05, 1700); } E.say('飞起来了。站住不动，它们一会儿就自己跑回来。'); },
    pile(c, E) { c.to = c.to ? 0 : 1; c.open = 0; E.splash(.16, 2600, .2); if (!c.to) return; for (const o of all) if (o.type === 'hop') { const a = any(0, 6.28), r = any(0, .3); hopOut(o, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 3 + Math.random() * 4 | 0); o.dir = a; o.rest = any(0, .5); } E.note('hopper'); },
    hop(c, E) { c.n = 3; E.blip(900, .04); E.note('hopper'); },
    dollar(c, E) { E.blip(300, .05); c.k > .7 ? E.note('dollar') : E.say('毛茸茸的，全是会动的短刺。在旁边的水里搅一搅试试。'); },
    moon(c, E) { c.hide = 7; E.rip(c.x, c.z, 1.1); E.splash(.3, 900, .3); E.note('moon'); }, collar(c, E) { c.wob = 1; E.blip(210, .08, 180); E.note('collar'); },
    drill(c, E) { c.to = c.to ? 0 : 1; E.blip(700, .04); E.note('drill'); }, ripple(c, E) { E.say('用手指在沙纹上来回抹一抹。'); for (let i = 0; i < c.a.length; i++) c.a[i] = Math.max(c.a[i], 1.2 - Math.hypot(c.g.geometry.attributes.aPos.getX(i), c.g.geometry.attributes.aPos.getZ(i)) * 6); c.dirty = 1; },
    teredo(c, E) { c.shut = E.t + 5; E.blip(260, .06, 200); E.note('teredo'); },
    grunion(c, E) { c.flop = 1.3; E.splash(.22, 1900, .12); c.st === 'dance' ? E.note('grunion') : E.say('滑溜溜的，一挣就脱手了。'); }
  });
}
