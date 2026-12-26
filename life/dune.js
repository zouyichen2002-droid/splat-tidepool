// 沙丘上的动物，和会流的沙坡。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { ridge, PITS, NEST } from '../zones/dune.js';
import { V, G, damp, turn, m, any, dist, strand, bird } from './kit.js';

const C = V0 + ZW * 1.5, SAND = [206, 184, 144];
export const notes = [
  ['plover', '雪鸻', '沙丘上走走，看见一只小鸟拖着翅膀，就跟过去', '它拖着一边翅膀扑腾，把你引出好几米，忽然好端端地飞走了。', '翅膀没断，是演的。蛋就在你刚才站的地方附近：沙上一个浅坑，常常是三枚。孵出来第六天前后，雌鸟就走了，另找一个再生一窝，小鸟归爸爸带。'],
  ['verbena', '沙马鞭草', '贴着沙长的那一片，用手指把叶子上的沙搓掉', '手指上又黏又涩：叶子上全是黏黏的细毛，粘了一层沙。', '沙是它的盔甲。有人把一部分叶子上的沙擦掉，那些叶子被啃得多了一倍。换成绿色的沙也一样管用，所以不是为了藏起来，是为了硌牙。'],
  ['antlion', '蚁狮', '沙上的小漏斗，拨一拨坑边', '沙子一滑，坑底两根弯钳扬起沙来，一下接一下。', '坑壁差不多是沙子立得住的最陡，蚂蚁一踩就往下滑；想爬，它就扬沙把路弄塌。它长成飞虫以前，一次也不拉屎。'],
  ['legless', '没有腿的蜥蜴', '掀开沙上半埋的旧木板，看完放回去', '看着像条小蛇，可它冲你眨了一下眼，钻进沙里不见了。', '蛇没有眼皮，不会眨眼，它是没有腿的蜥蜴。2013 年，加州的这类蜥蜴从一种变成了五种，其中一种来自洛杉矶机场跑道尽头的沙丘。'],
  ['slope', '会流的沙坡', '沙坡最陡的那面，在顶上推一把', '一小片沙子流下去，铺开，停住，坡还是那么陡。', '干沙子堆不过三十来度，再陡就往下流，流完又回到这个角度。沙漠里有几座大沙丘，这么一塌会嗡嗡地响，像低音提琴，全北美只有七处。'],
  ['suncup', '月见草', '黄色的小花跟前，蹲着别动，等蜜蜂来', '蜜蜂嗡嗡地落下来，花瓣跟着轻轻地颤。', '以色列海边有一种月见草：听过三分钟蜜蜂录音的花，花蜜里的糖有百分之十九，没听的只有十六。加州这种还没人放给它听过。']
];

// 风贴着沙面吹
export function sound(E, z) { if (E.t < (z.next ??= E.t + 1)) return; const t = any(2.2, 4.5); z.next = E.t + t * .8; E.splash(any(.05, .12), any(380, 760), t); }

/* 雪鸻把人往外引的路：从窝边起，顺着沙坡底下走。s 是走了几米 */
const PATH = [[-12.55, -4.75], [-12.45, -3.9], [-12.65, -2.9], [-12.95, -1.8], [-13.05, -.6]].map(([u, b]) => [u, C + b]), SEG = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1])), LEN = SEG.reduce((a, b) => a + b);
const walk = s => { let i = 0; while (i < SEG.length - 1 && s > SEG[i]) s -= SEG[i++]; const f = clamp(s / SEG[i]); return [lerp(PATH[i][0], PATH[i + 1][0], f), lerp(PATH[i][1], PATH[i + 1][1], f)]; };
const along = (u, v) => { let b = 9, q = 0; for (let i = 0; i <= 40; i++) { const s = LEN * i / 40, [a, c] = walk(s), d = Math.hypot(a - u, c - v); if (d < b) { b = d; q = s; } } return [q, b]; }; // 人走到这条路的第几米了、离路多远

export function* life(L) {
  const { by, add, sit, find, mesh, step, scene, U, POKE } = L, flat = (x, z) => height(x, z), world = c => { const g = G(); g.visible = false; scene.add(g); c.extra = g; return g; };
  /* ---------- 雪鸻和它的窝 ---------- */
  { const sand = [138, 122, 104], ink = [44, 38, 38], [x, z] = XZ(NEST.u, NEST.v), c = add('plover', 'cup', x, z, .16, { far: 1, any: 1, h: .07, wide: 14, st: 'sit', s: 0, t: 0, ph: 0, up: 0, yaw: 2.3, name: '雪鸻', away: 0 });
    c.b = bird(mesh, { k: 2.2, len: .098, w: .031, h: .031, leg: .036, tail: .020, tilt: .10, nk: [.019, .013], r: .0182, bill: .016, hook: .05, sp: .0076, line: .06, back: sand, back2: [112, 98, 84], belly: [224, 219, 208], throat: [224, 219, 208], cap: [130, 114, 96], front: .5, billC: [26, 24, 26], legC: [70, 70, 76], span: .134, chord: .067, wing: (s, f) => f < .40 ? sand : s > .7 ? [58, 50, 46] : f < .56 ? [226, 222, 212] : [88, 74, 62] });
    { const k = new Cloud(256), r = .0182 * 2.2, y0 = .019 * 2.2, z0 = .013 * 2.2 + r * .3, dab = (x, y, z, s) => k.push(x * r * 1.02, y0 + y * r * .96, z0 + z * r * 1.22, x, y, z, 0, 1, 0, s, s * .8, ...ink, 0, K.BODY, 0); for (let i = 0; i < 26; i++) { const a = rr(-.62, .62); dab(Math.sin(a) * .80, .62 + rr(-.10, .10), Math.cos(a) * .58, .0085); } for (const q of [-1, 1]) for (let i = 0; i < 16; i++) dab(q * .96, .10 + rr(-.16, .16), rr(-.42, .02), .0085); for (const q of [-1, 1]) for (let i = 0; i < 22; i++) { const a = rr(.35, 1.35); dab(q * Math.sin(a) * 1.04, -1.02 + rr(-.16, .14), Math.cos(a) * .55 - .25, .0095); } c.b.head.add(mesh(k)); } c.root.add(c.b.root); // 前额、耳朵后头、胸口两边各一块黑，是它的记号
    const n = new Cloud(1024); for (let k = 0; k < 150; k++) { const t = Math.sqrt((k + .5) / 150), a = k * 2.39996, r = .085 * t, q = rr(.9, 1.06); n.push(Math.cos(a) * r, .003 + .014 * t * t, Math.sin(a) * r, -Math.cos(a) * .4, .9, -Math.sin(a) * .4, 1, 0, 0, .0105, .0090, 178 * q, 154 * q, 116 * q, 0, K.BODY); } for (let i = 0; i < 22; i++) { const a = rr(0, 6.28), r = rr(.07, .12); n.in(Math.cos(a) * r, .012, Math.sin(a) * r, a).ball(.008, .003, .006, m([232, 224, 206]), .0050).out(); }
    for (const [a, b, q] of [[0, .016, .2], [.017, -.012, 2.2], [-.017, -.011, 4.1]]) n.in(a, .013, b, q).ball(.0118, .0112, .0158, 0, .0040, (X, Y, Z) => noise(X * 7 + a * 90, Y * 7, Z * 7 + q) > .64 ? m([92, 78, 60]) : m([208, 188, 150])).out(); // 三枚沙色的蛋，斑点和沙子一个样
    const g = world(c); g.add(mesh(n)); g.position.set(x, flat(x, z), z); } yield;
  /* ---------- 沙马鞭草：每一片叶子有两种颜色，沾着沙的和搓干净的 ---------- */
  { const p = by.mat, [x, z] = XZ(p.u, p.v), y0 = flat(x, z), c = add('verbena', 'mat', x, z, .30, { at: flat, yaw: 0, h: .05, rub: 0, name: '沙马鞭草' }), k = new Cloud(4096), A = [], B = [], put = (X, Y, Z, n, t, w, l, a, b) => { k.push(X, Y, Z, ...n, ...t, l, w, ...a, 0, K.BODY); A.push(a); B.push(b || a); };
    for (let i = 0; i < 210; i++) { const a = i * 2.39996, r = .31 * Math.sqrt((i + .5) / 210), X = Math.cos(a) * r, Z = Math.sin(a) * r, y = flat(x + X, z + Z) - y0, d = a + rr(-.7, .7), g = rr(.022, .060) * (1.15 - r * 1.6), S = rr(.8, 1.15), cx = Math.cos(d), sx = Math.sin(d), lean = rr(.15, .5); const own = rr(.92, 1.08); for (let j = 0; j < 3; j++) { const lx = (j - 1) * .014 * S, f = own * (1 - .05 * j), dk = .62 + .44 * g / .06, tip = j === 1 ? 1.12 : .94; put(X + cx * lx, y + g + lx * lean, Z + sx * lx, [-cx * lean, .9, -sx * lean], [cx, lean, sx], .0165 * S * tip, .0150 * S, (j === 1 ? [204, 186, 144] : [138, 146, 98]).map(v => v * f * dk), [74 * f * dk, 126 * f * dk, 64 * f * dk]); } if (i % 2) strand2(X, y, Z, g); }
    function strand2(X, y, Z, g) { for (let j = 0; j < 3; j++) put(X, y + g * (j + .5) / 3, Z, [0, .3, 1], [0, 1, 0], .0040, g / 4, [150, 84, 78]); }
    for (const [a, r] of [[.6, .10], [2.3, .20], [3.6, .13], [4.9, .22], [5.7, .06]]) { const X = Math.cos(a) * r, Z = Math.sin(a) * r, y = flat(x + X, z + Z) - y0 + .088; for (let j = 0; j < 14; j++) { const q = j * 2.39996, e = Math.sqrt((j + .5) / 14), f = rr(.94, 1.06); put(X + Math.cos(q) * e * .030, y + .014 * (1 - e * e), Z + Math.sin(q) * e * .030, [Math.cos(q) * .5, .85, Math.sin(q) * .5], [Math.cos(q), 0, Math.sin(q)], .0100, .0125, [222 * f, 104 * f, 164 * f]); put(X + Math.cos(q) * e * .030, y + .017 * (1 - e * e) + .002, Z + Math.sin(q) * e * .030, [0, 1, 0], [1, 0, 0], .0042, .0042, [248, 220, 232]); } }
    c.m = mesh(k); c.root.add(c.m); c.cl = new Float32Array(A.length); c.A = A; c.B = B; } yield;
  /* ---------- 蚁狮：坑是地形里挖好的，这里只有坑底那对弯钳 ---------- */
  { const j = new Cloud(256), br = [104, 70, 46]; for (const q of [-1, 1]) strand(j, [[q * .005, .002, -.006], [q * .015, .010, .004], [q * .012, .018, .016], [q * .002, .022, .022]], .0048, br, K.BODY, .0042); j.in(0, .004, -.010).ball(.011, .006, .010, m([150, 122, 88], [110, 86, 62]), .0052).out(); const M = mesh(j); PITS.forEach(([u, v, r], i) => { const [x, z] = XZ(u, v), c = add('antlion', 'lion', x, z, r * 1.25, { at: flat, yaw: .785 + rr(-.8, .8), f: 0, h: .01, pr: r, name: '小漏斗　拨一拨坑边' }); c.j = G(); c.j.add(i ? M.clone() : M); c.j.scale.setScalar(.001); c.root.add(c.j); }); } yield;
  /* ---------- 旧木板，和底下没有腿的蜥蜴 ---------- */
  for (const [type, a, b, l, w, q] of [['legless', -.18, .06, .56, .135, .10], ['slat', .52, -.50, .36, .10, -.34], ['slat', .40, .72, .32, .09, .42]]) {
    const p = by.plank, c = add(type, 'plank', ...XZ(p.u + a * p.ru, p.v + b * p.rv), type === 'slat' ? .15 : .21, { k: 0, to: 0, v: 0, h: .03, yaw: .785 + q, name: '旧木板　掀开' }), k = new Cloud(2048), mt = { c: [164, 148, 122], d: [122, 108, 88], k: K.BODY, grain: .18, f: 5, edge: .15 }; k.in(0, .016, 0).box(l, .022, w, mt, .017, '+').out(); for (const s of [-1, 1]) k.in(s * l * .40, .029, 0).ball(.006, .003, .006, m([120, 72, 48]), .005).out(); for (let i = 0; i < 60; i++) { const X = rr(-.5, .5) * l, Z = rr(-.5, .5) * w; if (noise(X * 14, 3, Z * 14) > .5) k.push(X, .029, Z, 0, 1, 0, 1, 0, 0, .012, .009, 204, 182, 142, 0, K.BODY); }
    c.b = G(); c.b.add(mesh(k)); c.root.add(c.b); c.w = w; c.home = [c.x, c.z]; const s = new Cloud(512); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) s.push(((i + .5) / 9 - .5) * l * .92, .007, ((j + .5) / 4 - .5) * w * .80, 0, 1, 0, 1, 0, 0, l / 9 * 1.0, w / 4 * .95, 176, 152, 114, 0, K.BODY); const g = world(c); g.add(mesh(s)); g.position.copy(c.root.position); g.quaternion.copy(c.root.quaternion); // 木板底下的沙是潮的，颜色深一点
    if (type === 'slat') continue; const z0 = new Cloud(1024), Z = []; c.L = .33; for (let i = 0; i < 74; i++) { const t = (i + .5) / 74, r = .0122 * Math.pow(Math.sin(Math.PI * clamp(.10 + t * .86)), .45) * (t > .9 ? .92 : 1); for (let j = 0; j < 7; j++) { const e = -.35 + j / 6 * (Math.PI + .7), y = Math.sin(e), col = y > .93 ? [84, 66, 50] : y > .3 ? [206, 190, 158] : y > -.1 ? [176, 146, 104] : [226, 206, 132], f = rr(.92, 1.07); Z.push([t, Math.cos(e) * r, r * .8 + y * r * .8, 0]); z0.push(0, 0, 0, Math.cos(e), y + .2, 0, 0, 0, 1, .0056, .0052, ...col.map(v => v * f), 0, K.BODY); } } for (const q of [-1, 1]) { Z.push([.968, q * .0088, .0166, 1]); z0.push(0, 0, 0, q * .5, .8, .2, 1, 0, 0, .0046, .0046, 18, 14, 12, 0, K.BODY); } c.Z = Z; c.lz = mesh(z0); g.add(c.lz); } yield;
  /* ---------- 沙坡：几百片沙，推一把就从坡顶流下来 ---------- */
  { const N = 560, k = new Cloud(N), F = []; for (let i = 0; i < N; i++) { const a = Math.pow(rnd(), .72), e = (rnd() + rnd() + rnd()) / 1.5 - 1, t = rnd(), c = t < .3 ? [226, 207, 169] : t < .8 ? [216, 195, 156] : [198, 175, 136]; F.push([a, e, (1 - a) * .95 + rnd() * .3, rr(.004, .016)]); k.push(0, -99, 0, .39 + rr(-.08, .08), .83, -.39 + rr(-.08, .08), .7071, 0, .7071, rr(.026, .044), rr(.020, .032), ...c, 0, K.BODY); } const M = mesh(k), run = { t: 99, u: -16, M, F }; M.visible = false;
    [-16.75, -16.05, -15.35].forEach((u, i) => { const c = add('slope', 'slip', ...XZ(u, C + ridge(u) + .10), .36, { at: flat, h: .02, yaw: 0, u, run, first: !i, name: '沙脊　推一把' }); if (!i) world(c).add(M); }); } yield;
  /* ---------- 月见草和蜜蜂 ---------- */
  { const leaf = [122, 138, 104], pet = (k, x, y, z, R) => { for (let p = 0; p < 4; p++) { const a = p * 1.5708 + .4; for (let j = 0; j < 11; j++) { const q = j * 2.39996, e = Math.sqrt((j + .5) / 11), d = R * .58 + Math.cos(q) * e * R * .46, s = Math.sin(q) * e * R * .46, f = rr(.92, 1.06) * (d < R * .4 ? .86 : 1); k.push(x + Math.cos(a) * d - Math.sin(a) * s, y + .34 * d * d / R + .002, z + Math.sin(a) * d + Math.cos(a) * s, -Math.cos(a) * .35, .92, -Math.sin(a) * .35, Math.cos(a), 0, Math.sin(a), .0074, .0066, 246 * f, 214 * f, 62 * f, 0, K.BODY); } } for (let j = 0; j < 7; j++) k.push(x + rr(-.004, .004), y + .006 + rr(0, .006), z + rr(-.004, .004), 0, 1, 0, 1, 0, 0, .0042, .0042, 224, 160, 40, 0, K.BODY); }; let first;
    for (const [a, b] of [[-.30, -.45], [.35, -.15], [-.45, .38], [.12, .62], [.55, -.78]]) { const p = by.cup, c = add('suncup', 'cup', ...XZ(p.u + a * p.ru, p.v + b * p.rv), .13, { at: flat, yaw: 0, h: .06, name: '月见草', f: [] }), k = new Cloud(2048), S = rr(.9, 1.15); for (let i = 0; i < 26; i++) { const w = i * 2.39996, l = rr(.05, .115) * S, X = Math.cos(w), Z = Math.sin(w), up = rr(.012, .04); for (let j = 0; j < 5; j++) { const t = (j + .5) / 5, f = rr(.86, 1.1), g = (flat(c.x + X * l * t, c.z + Z * l * t) - c.y); k.push(X * l * t, g + .006 + up * Math.sin(t * 2.4), Z * l * t, -X * .2, .95, -Z * .2, X, .2, Z, l / 5 * .8, .0100 * Math.sin(.5 + t * 2.4), leaf[0] * f, leaf[1] * f, leaf[2] * f, 0, K.BODY); } } c.root.add(mesh(k));
      for (let i = 0; i < 3; i++) { const w = i * 2.1 + a * 5, r = rr(.03, .075), g = G(), q = new Cloud(512), y = rr(.050, .078), X = Math.cos(w) * r, Z = Math.sin(w) * r; strand(q, [[-X * .7, -y + .01, -Z * .7], [-X * .2, -y * .3, -Z * .2], [0, 0, 0]], .0034, [150, 104, 84]); pet(q, 0, 0, 0, .027 * S); g.position.set(X, y, Z); g.add(mesh(q)); c.root.add(g); c.f.push(g); } first ??= c; }
    const k = new Cloud(256), w = new Cloud(64), Y = [218, 160, 60], D = [40, 32, 30]; k.in(0, .008, -.004).ball(.0072, .0066, .0110, 0, .0036, (x, y, z) => z < 0 && Math.sin(z * 11) > 0 ? m(D) : m(Y)).out(); k.in(0, .009, .009).ball(.0058, .0056, .0056, m([176, 132, 62], [120, 88, 48]), .0034).out(); k.in(0, .008, .0165).ball(.0040, .0040, .0032, m(D), .0030).out(); for (const q of [-1, 1]) for (let i = 0; i < 6; i++) w.push(q * (.005 + i * .0026), .0155, .002 - i * .0008, 0, 1, 0, 1, 0, 0, .0044, .0044, 226, 226, 218, 0, K.BODY); const g = world(first), o = G(); o.scale.setScalar(1.25); o.add(mesh(k)); o.w = mesh(w); o.add(o.w); o.visible = false; g.add(o); first.bee = { o, st: 'gone', t: 0, p: V(), k: 0, on: null, n: 0 }; }
  yield;

  /* ---------- 行为 ---------- */
  const cups = L.all.filter(c => c.type === 'suncup'), P = (u, v, h = 0) => { const [x, z] = XZ(u, v); return V(x, height(x, z) + h, z); }; let quiet = 0;
  Object.assign(U, {
    // 坐窝 → 有人走近就拖着翅膀往外引 → 引远了飞走 → 绕一圈回来，等人走开再坐回去
    plover(c, E) {
      const me = E.me, b = c.b, dt = E.dt, dn = Math.hypot(me.u - NEST.u, me.v - NEST.v), away = Math.hypot(me.x - c.x, me.z - c.z); let fly = 0, act = 0, mv = 0, duck = 0; c.t += dt; c.name = c.st === 'sit' ? '沙上一只小鸟' : '雪鸻';
      if (c.st === 'sit') { duck = 1; [c.x, c.z] = XZ(NEST.u, NEST.v); if (dn < 2.5 && !me.focus) { c.st = 'run'; c.s = 0; c.t = 0; c.away = 0; } }
      else if (c.st === 'run') {
        const [q, d] = along(me.u, me.v), want = Math.min(LEN, Math.max(c.s, q + 1.25)), go = want - c.s > .01 && d < 3.4; act = c.s > .25 ? 1 : 0; if (go) { c.s = Math.min(want, c.s + dt * (act ? .62 + .3 * Math.sin(E.t * 5) : 1.5)); mv = 1; }
        const p = walk(c.s), [x, z] = XZ(...p); if (go) c.yaw = turn(c.yaw, Math.atan2(x - c.x, z - c.z) + (act ? Math.sin(E.t * 7) * .35 : 0), damp(9, dt)); c.x = x; c.z = z; if (E.t > (c.nx || 0)) { c.nx = E.t + any(.35, .8); E.blip(any(2100, 2500), .06, 1800, .3 * clamp(1.3 - away / 6)); }
        if (c.s > 3.0 && q > 1.9 && d < 2.2) { c.st = 'fly'; c.t = 0; c.a = P(...p); c.m = P(-15.6, C - 2.6, 2.4); c.e = P(-14.3, C - 5.7); E.blip(1900, .14, 2900, .6); E.splash(.12, 1300, .25); } c.away = away > 4.6 || me.focus ? c.away + dt : 0; if (c.away > 4) { c.st = 'back'; }
      } else if (c.st === 'fly') { const f = clamp(c.t / 3.4), g = 1 - f, p = V().addScaledVector(c.a, g * g).addScaledVector(c.m, 2 * f * g).addScaledVector(c.e, f * f); fly = 1; c.yaw = turn(c.yaw, Math.atan2(p.x - c.x, p.z - c.z), damp(10, dt)); c.x = p.x; c.z = p.z; c.up = p.y - height(p.x, p.z); if (c.t > .7) E.see('plover'); if (f >= 1) { c.st = 'watch'; c.t = 0; } }
      else if (c.st === 'watch') { if (dn > 3.2) { if (c.t > 3) c.st = 'back'; } else c.t = 0; }
      else if (c.st === 'back') { mv = 1; if (step(c, XZ(NEST.u, NEST.v), .9, dt)) { c.st = 'sit'; c.yaw = 2.3; } }
      if (!fly) c.up = lerp(c.up, 0, damp(14, dt)); sit(c, .6); c.lo = lerp(c.lo || 0, act, damp(7, dt)); c.root.position.y += c.up - duck * .062 - c.lo * .056; c.h = .07 + c.up; c.ph += dt * (mv ? 26 : 0); b.legs.forEach((g, i) => { g.visible = !duck; g.rotation.x = fly ? 1.3 : mv ? Math.sin(c.ph + i * 3.14) * .7 : 0; });
      const w = E.t * 24; b.wings.forEach((g, i) => { const q = i ? 1 : -1; g.visible = !!fly || !!act; if (fly) { g.scale.set(1, 1, 1); g.rotation.set(0, 0, q * (.12 + .85 * Math.sin(w))); } else { g.scale.set(i ? .8 : 1, 1, 1); g.rotation.set(i ? -.1 : .12, q * (i ? .35 : .62), q * (i ? .30 + .4 * Math.max(0, Math.sin(E.t * 9)) : -.02 + .22 * Math.max(0, Math.sin(E.t * 17)) * Math.max(0, Math.sin(E.t * 2.3)))); } }); b.body.rotation.z = act ? .24 - .08 * Math.sin(E.t * 8) : 0; b.body.rotation.x = act ? .10 : 0; b.head.rotation.y = act ? -.9 : duck ? .5 * Math.sin(E.t * .6) : mv || fly ? 0 : Math.sin(E.t * 1.3) * .8;
    },
    // 手指搓到的地方，沙子掉下来，露出底下的绿；放一阵，风又吹上一层
    verbena(c, E) {
      const px = E.pt.x - c.x, pz = E.pt.z - c.z, on = E.pt.on && E.me.focus?.id === 'mat' && E.pt.v > .10 && Math.hypot(px, pz) < .32; let ch = 0; const P = c.m.geometry.attributes.aPos.array || c.P0, cl = c.cl; c.P0 = P;
      if (on) { c.rub += E.dt; for (let i = 0; i < cl.length; i++) if (cl[i] < 1 && Math.hypot(P[i * 3] - px, P[i * 3 + 2] - pz) < .062) { cl[i] = Math.min(1, cl[i] + E.dt * 1.7); ch = 1; } if (E.t > (c.nx || 0)) { c.nx = E.t + .12; E.puff(E.pt.x, c.y + .05, E.pt.z, 2, 2, .02, SAND); E.splash(.05, 3200, .08); } if (c.rub > .3 && !c.said) { c.said = 1; E.say('沾了一手沙，黏糊糊的。再搓搓。'); } if (c.rub > 1.5) E.see('verbena'); }
      else if (E.t > (c.bk || 0)) { c.bk = E.t + .5; for (let i = 0; i < cl.length; i++) if (cl[i] > 0) { cl[i] = Math.max(0, cl[i] - .006); ch = 1; } }
      if (ch) { const a = c.m.geometry.attributes.aC, D = a.array; for (let i = 0; i < cl.length; i++) for (let j = 0; j < 3; j++) D[i * 4 + j] = Math.min(255, lerp(c.A[i][j], c.B[i][j], cl[i])); a.needsUpdate = true; }
    },
    antlion(c, E) {
      if (E.me.focus?.id === 'lion' && E.pt.v > .28 && dist(E.pt, c) < c.pr * 1.3 && c.f < .6) c.f = 1.9; if (c.f > 0) { c.f -= E.dt; if (E.t > (c.nx || 0)) { c.nx = E.t + .17; E.puff(c.x, c.y + .025, c.z, 3, 2, .018, SAND); E.splash(.09, 2600, .06); } if (c.f < 1.1) E.see('antlion'); }
      const k = sm(0, .25, c.f); c.j.scale.setScalar(Math.max(.001, k * 2.3)); c.j.rotation.x = -.5 + .75 * Math.sin(E.t * 37) * k; c.j.position.y = -.004 + .006 * k;
    },
    slat(c, E) { const w = c.k; c.k = clamp(c.k + Math.sign(c.to - c.k) * E.dt * 1.5, 0, 1); if (w !== c.k) { const s = sm(0, 1, c.k); c.b.rotation.x = -s * 2.85; c.b.position.set(0, Math.sin(s * Math.PI) * .10 + s * .052, -s * c.w * 1.3); if (c.k === c.to) { E.splash(.18, 700, .12); E.puff(c.x, c.y + .03, c.z, 5, 2, .10, SAND); } } c.name = c.to ? '旧木板　放回去' : '旧木板　掀开'; },
    legless(c, E) {
      U.slat(c, E); c.v = c.k > .8 ? c.v + E.dt : c.k < .02 && c.v > 1 ? 0 : c.v; if (c.k === 0 && c.seen) { c.seen = 0; E.note('legless'); } c.lz.visible = c.k > .02; if (!c.lz.visible) return; const t = c.v, shut = (t > .9 && t < 1.12) || (t > 1.45 && t < 1.6), adv = Math.max(0, t - 2.2) * .17, a = c.lz.geometry.attributes.aPos, A = a.array, Ln = c.L; if (t > 1.7) c.seen = 1;
      c.Z.forEach(([s, x, y, eye], i) => { const q = s * Ln - Ln / 2 + Math.min(adv, Ln + .05), d = sm(Ln / 2 - .002, Ln / 2 + .040, q), wv = .024 * Math.sin(q * 38) * (1 - d * .5), nx = Math.cos(q * 38) * .9; A[i * 3] = q; A[i * 3 + 1] = y + .003 - d * .034 - (eye && shut ? .012 : 0); A[i * 3 + 2] = wv + x; A[i * 3] -= x * nx * .4; }); a.needsUpdate = true; if (t > 2.3 && adv < Ln && E.t > (c.nx || 0)) { c.nx = E.t + .22; const h = V(Ln / 2 + .01, .01, 0).applyQuaternion(c.root.quaternion); E.puff(c.home[0] + h.x, c.y + .015, c.home[1] + h.z, 2, 2, .012, SAND); }
    },
    slope(c, E) {
      if (!c.first) return; const r = c.run; if (r.t > 30) { r.M.visible = false; return; } r.t += E.dt; r.M.visible = true; if (r.t > 2.9 && r.live) { r.live = 0; E.see('slope'); } if (r.t > 3.2 && r.t < 18) return; const a = r.M.geometry.attributes.aPos, A = a.array, sink = sm(18, 24, r.t) * .05, v0 = C + ridge(r.u) + .02;
      r.F.forEach(([k, e, d, h], i) => { const T = r.t - d, end = .22 + k * 1.55, s = Math.min(end, .02 + Math.max(0, T) * .95), w = .05 + .15 * Math.sqrt(s), [x, z] = XZ(r.u + e * w + .05 * Math.sin(s * 5 + r.u), v0 + s); A[i * 3] = x; A[i * 3 + 1] = T < 0 ? -99 : height(x, z) + h + (s < end ? .008 * Math.abs(Math.sin(T * 30 + i)) : 0) - sink; A[i * 3 + 2] = z; }); a.needsUpdate = true; if (r.t < 1.9 && E.t > (r.nx || 0)) { r.nx = E.t + .14; const [x, z] = XZ(r.u + any(-.12, .12), v0 + Math.min(1.7, r.t * .95)); E.puff(x, height(x, z) + .03, z, 2, 2, .05, SAND); }
    },
    // 蜜蜂：没有大动静就飞来，一朵一朵地落，花瓣跟着它的翅膀颤
    suncup(c, E) {
      const near = E.me.focus?.id === 'cup'; if (c.bee) {
        const b = c.bee, dt = E.dt; quiet = near && E.pt.on && E.pt.v > .5 ? 0 : quiet + dt; b.t += dt; const pick = () => { const q = cups[Math.random() * cups.length | 0], i = Math.random() * q.f.length | 0; b.on = { q, g: q.f[i] }; b.to = q.root.position.clone().add(q.f[i].position); b.to.y += .009; b.a = b.p.clone(); b.t = 0; b.T = clamp(b.a.distanceTo(b.to) * 1.3, .7, 2.4); b.st = 'fly'; };
        if (b.st === 'gone') { b.o.visible = false; if (near && quiet > 3.2 && b.t > 3) { const [x, z] = XZ(by.cup.u - .9, by.cup.v + any(-1.2, 1.2)); b.p.set(x, c.y + .75, z); b.n = 0; pick(); } } else {
          b.o.visible = true; if (b.st !== 'off' && quiet < .1) { b.st = 'off'; b.t = 0; b.on = null; b.a = b.p.clone(); }
          if (b.st === 'fly') { const f = sm(0, 1, clamp(b.t / b.T)); b.p.lerpVectors(b.a, b.to, f); b.p.y += Math.sin(f * 3.14) * .10; b.p.x += Math.sin(E.t * 9) * .020 * (1 - f); b.p.z += Math.cos(E.t * 7.3) * .020 * (1 - f); b.yaw = turn(b.yaw || 0, Math.atan2(b.to.x - b.a.x, b.to.z - b.a.z), damp(8, dt)); if (b.t > b.T) { b.st = 'sit'; b.t = 0; b.n++; } }
          else if (b.st === 'sit') { b.yaw += Math.sin(E.t * 2) * dt * 1.4; if (near && b.t > .9) E.see('suncup'); if (b.t > 3.1) { if (b.n > 5) { b.st = 'off'; b.t = 0; b.a = b.p.clone(); } else pick(); } }
          else { b.p.set(b.a.x - b.t * .5, b.a.y + b.t * .55, b.a.z - b.t * .5); if (b.t > 2.2) { b.st = 'gone'; b.t = -any(2, 6); b.on = null; } }
          b.o.position.copy(b.p); b.o.rotation.y = b.yaw || 0; b.o.w.scale.y = b.st === 'sit' && b.t > 1.4 ? .4 : 1 + 2.2 * Math.abs(Math.sin(E.t * 61)); if (near && E.t > (b.nx || 0)) { b.nx = E.t + .28; const f = b.st === 'sit' ? 226 : 248 + 20 * Math.sin(E.t * 3); E.blip(f, .30, f * 1.02, .34); }
        } c.on = b.st === 'sit' ? b.on : null; for (const q of cups) q.on = b.st === 'sit' && b.on.q === q ? b.on.g : null; }
      c.f.forEach((g, i) => { const h = c.on === g ? 1 : 0; g.k = lerp(g.k || 0, h, damp(h ? 9 : 4, E.dt)); g.rotation.set(Math.sin(E.t * 1.3 + i * 2 + c.x) * .07 + Math.sin(E.t * 71) * .10 * g.k, 0, Math.cos(E.t * 1.1 + i) * .06 + Math.cos(E.t * 83) * .10 * g.k + .10 * g.k); });
    }
  });
  Object.assign(POKE, {
    plover(c, E) { E.say(c.st === 'sit' ? '沙子一样的颜色，一动不动。再走近几步看看。' : c.st === 'run' ? '它拖着翅膀往前挪，一边挪一边回头看你。跟上去。' : '它看着你，等你走开。'); },
    verbena(c, E) { E.puff(E.pt.x, c.y + .05, E.pt.z, 4, 2, .03, SAND); c.rub += .2; if (c.rub < 1.5) E.say('沙子粘得牢，手指来回搓。'); },
    antlion(c, E) { c.f = 1.9; E.splash(.12, 1900, .2); for (let i = 0; i < 4; i++) { const a = any(0, 6.28); E.puff(c.x + Math.cos(a) * c.pr * .8, c.y + c.pr * .5, c.z + Math.sin(a) * c.pr * .8, 2, 2, .02, SAND); } },
    slat(c, E) { c.to = c.to ? 0 : 1; E.blip(150, .12, 110); if (c.to) E.say('底下的沙凉丝丝的，什么也没有。记得放回去。'); },
    legless(c, E) { c.to = c.to ? 0 : 1; E.blip(150, .12, 110); if (c.to) E.say('木板底下盘着一条细细的东西。看完放回去。'); },
    slope(c, E) { const r = c.run; r.t = 0; r.u = c.u + any(-.12, .12); r.live = 1; E.splash(.30, 1500, 2.4); E.blip(86, 2.3, 94, .9); E.blip(172, 2.0, 188, .4); },
    suncup(c, E) { quiet = 0; E.say('轻点。手拿开，等一会儿，蜜蜂会来。'); }
  });
}
