// 海带林的动物：气囊能捏的公牛藻、仰在水面上的海獭、跑得最快的海星、会走的一团海藻、守着红藻地的加里波第鱼，和装着小鲨鱼的卵。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, UV, height, profile, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { V, G, damp, turn, m, any, dist, strand, crabParts } from './kit.js';
import { common } from './common.js';
import { at, loft, fin, fish, school, spine, bloom, FLOWER, paint, dots, glow } from './swim.js';

const C = V0 + ZW * 2.5;
export const notes = [
  ['bladder', '公牛藻', '海带根，捏一下海带顶上那只圆鼓鼓的气囊', '咕噜噜，一串泡泡从里面冒了出来。', '囊里那口气有毒。2020 年有人量过，平均百分之一点二是一氧化碳；最大的那只，吸一口大约是人能受得了的十五倍。老话说它够毒死一只鸡，算下来是真的。'],
  ['otter', '海獭', '海带林，点一下仰在水面上的海獭', '它翻个身扎下去，抱着一只海胆上来，在肚皮上咚咚地敲开了。', '它胳肢窝底下有个松松的皮口袋，放石头和吃的；睡觉时拿海带把自己裹住，就不会漂走。1974 年有人比过阿留申群岛的两处海：有海獭的，海带成林；没有海獭的，遍地是海胆。'],
  ['sunstar', '向日葵海星', '石头台，碰一下那只好多条胳膊的大海星', '二十来条胳膊一起划，它跑了起来，旁边的红海胆赶紧让开。', '它一分钟能走一米，在海星里算飞快。2013 年起的一场怪病让它几乎绝迹：从下加利福尼亚到弗拉特里角，少了九成九以上。直到 2025 年才查出来，是一种弧菌。'],
  ['decor', '装饰蟹', '海带根，几丛海藻里有一丛会走，把它找出来', '那丛海藻站起来，横着挪了几步，又装成了海藻。', '它壳上有一排排钩子一样的毛，像魔术贴。海藻先用嘴咬毛了边，再按上去。换了新壳，它会把旧壳上的拆下来，重新挂好。'],
  ['gari', '加里波第鱼', '修剪过的红藻，碰一下旁边的海胆，把它推进红藻地', '橙色的鱼冲过来，叼起海胆，扔到了外面。', '这块红藻是雄鱼修出来的，齐齐的一寸来高，里面的海星、海胆都得搬走。母鱼要看过十五个以上的窝才肯下卵，专挑已经有新鲜黄卵的，空窝不要。'],
  ['swell', '绒毛鲨的卵', '挂在海带上的小包，把手指挪到它后面，透着光看', '壳亮了，里面蜷着一条小鲨鱼，尾巴一扭一扭的。', '它要在里面待九到十二个月。背上长着两排大鳞片，专门用来把自己推出去。长大以后遇上危险，它会灌一肚子水，胀成两倍粗，卡在石缝里。']
];

/* ---------- 模型 ---------- */
const stem = H => { // 公牛藻的茎：细细一根，快到顶上才变粗
  const c = new Cloud(1024), sp = .0092; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .012 + .034 * rnd(); c.push(Math.cos(a) * r, .014 * (1 - r * 18) + .008, Math.sin(a) * r, Math.cos(a) * .5, .8, Math.sin(a) * .5, Math.cos(a), -.5, Math.sin(a), .013, .0068, 128, 92, 46, 0, K.TENT, 0); }
  for (let y = 0; y < H; y += sp) { const f = y / H, r = .0065 + .0125 * f ** 5, n = Math.max(4, Math.round(6.3 * r / sp)); for (let i = 0; i < n; i++) { const a = (i + rnd() * .3) / n * 6.283, x = Math.cos(a), z = Math.sin(a), k = rr(.90, 1.08) * (.80 + .3 * f); c.push(x * r, y, z * r, x, .1, z, 0, 1, 0, sp * .74, sp * .66, 158 * k, 118 * k, 50 * k, 0, K.TENT, f); } } return c;
};
const bulb = () => { const c = new Cloud(512); c.ball(.043, .050, .043, m([196, 150, 66], [170, 122, 50], { f: 22 }), .0088); return c; };
const blades = () => { // 顶上的叶子：先往上，再顺着水流披下来
  const c = new Cloud(1024); for (let q = 0; q < 14; q++) { const a = -1.571 + ((q * .618) % 1 - .5) * 2.3, l = rr(.30, .48), W = rr(.013, .018), x = Math.cos(a), z = Math.sin(a), T = rr(.84, 1.14), up = rr(.02, .16), n = 26; for (let i = 0; i < n; i++) { const t = (i + .5) / n, r = .010 + l * t * .86, y = .040 + up * Math.sin(t * 2.4) - .10 * t * t + .012 * Math.sin(t * 11 + q), wv = .35 * Math.sin(t * 13 + q), sd = .022 * Math.sin(t * 8 + q * 2) * t; c.push(x * r - z * sd, y, z * r + x * sd, -x * .3 + wv * z, .9, -z * .3 - wv * x, x, up * 2 - .5 * t, z, l / n * 1.5, W * (1.1 - .75 * Math.abs(t - .4)), lerp(150, 208, t) * T, lerp(104, 150, t) * T, lerp(36, 54, t) * T, 0, K.TENT, t); } } return c;
};
const OL = 1.24;
function otter() { // 海獭：头在 +z，背朝上。脸画在肚皮那一侧，因为它总是仰着
  const c = new Cloud(4096), sp = .0185, w = profile([[0, .034], [.05, .074], [.12, .082], [.19, .070], [.30, .108], [.50, .130], [.68, .112], [.78, .058], [.86, .044], [.96, .036], [1, .014]]), z0 = OL * .42, Z = t => z0 - t * OL, dk = [74, 54, 42], md = [104, 78, 58], pale = [206, 188, 156];
  loft(c, z0, OL, t => [w(t), w(t) * .84], (t, v, x) => { const n = noise(t * 26, v * 2.6, x * 2.6); return t < .17 ? (n > .62 ? [178, 158, 128] : pale) : t < .22 ? (n > .5 ? pale : md) : n > .56 ? md : dk; }, sp, { sway: t => clamp((t - .30) / .70) });
  for (const s of [-1, 1]) { c.push(s * .036, -.052, Z(.052), s * .2, -1, .2, 1, 0, 0, .0120, .0105, 24, 18, 18, 0, K.TENT, 0); fin(c, [s * .030, .012, Z(.74)], [s * .034, -.020, Z(.76)], [s * .150, -.020, Z(.93)], [s * .060, -.030, Z(.95)], [[64, 48, 40], [84, 62, 50]], sp, { ny: 1, sway: () => .75 }); for (let i = 0; i < 4; i++) c.push(s * (.030 + i * .008), -.078, Z(.105) - i * .004, 0, -1, 0, s, 0, .2, .010, .0042, 244, 236, 214, 0, K.TENT, 0); }
  c.push(0, -.086, Z(.090), 0, -1, .1, 1, 0, 0, .0165, .0120, 28, 20, 20, 0, K.TENT, 0); for (const [x, z] of [[-.02, .112], [.02, .112], [0, .125]]) c.push(x, -.080, Z(z), 0, -1, 0, 1, 0, 0, .016, .014, 232, 218, 190, 0, K.TENT, 0); return c;
}
const paw = s => { const c = new Cloud(128); strand(c, [[s * .10, .02, -.05], [s * .085, -.03, .01], [s * .026, -.052, .035]], .021, [78, 56, 44], K.BODY, .014); c.push(s * .026, -.060, .040, 0, -1, 0, 1, 0, 0, .020, .017, 58, 42, 36, 0, K.BODY, 0); return c; };
const wrap = () => { const c = new Cloud(512); for (const [z, a, l] of [[.10, .10, .34], [-.04, -.16, .40], [-.20, .08, .36], [-.34, -.05, .30]]) for (let i = 0; i < 22; i++) { const t = (i + .5) / 22 * 2 - 1, x = t * l, y = -.112 * Math.sqrt(Math.max(0, 1 - (x / .150) ** 2)) + (Math.abs(x) > .13 ? .02 * (Math.abs(t) - .3) : 0), k = rr(.84, 1.12); c.push(x, y - .010, z + a * t + .02 * Math.sin(t * 7), 0, -1, 0, 1, 0, a, .021, .0165, 206 * k, 146 * k, 48 * k, 0, K.BODY, 0); } return c; };
function sunflower(R, N = 22) { // 向日葵海星：一大圈胳膊，浑身毛茸茸的
  const c = new Cloud(8192), sp = .0088, A = [238, 106, 34], B = [176, 62, 92], dot = [255, 176, 112];
  for (let r = sp / 2; r < R * .43; r += sp) { const n = Math.max(3, Math.round(6.283 * r / sp)), f = r / (R * .43); for (let i = 0; i < n; i++) { const a = (i + rnd() * .4) / n * 6.283, x = Math.cos(a), z = Math.sin(a), q = noise(x * r * 26 + 5, 2, z * r * 26), D = rnd() < .13, k = rr(.92, 1.06) * (.84 + .2 * f), C = D ? dot : q > .58 ? B : A; c.push(x * r, .052 * (1 - .42 * f * f) + (D ? .004 : 0), z * r, x * f * .5, 1, z * f * .5, -z, 0, x, sp * .86, sp * .86, C[0] * k, C[1] * k, C[2] * k, 0, K.TENT, .02); } }
  for (let q = 0; q < N; q++) { const a0 = q / N * 6.2832 + rr(-.05, .05), bend = rr(-.30, .30), l = R * rr(.90, 1.06), r0 = R * .36; for (let s = r0; s < l; s += sp) { const f = (s - r0) / (l - r0), w = R * (.074 - .042 * f), h = w * .9 + .012 * (1 - f), a = a0 + bend * f * f, x = Math.cos(a) * s, z = Math.sin(a) * s, n = Math.max(3, Math.round(w * 3.0 / sp)); for (let i = 0; i < n; i++) { const b = (i + .5) / n * Math.PI, u = Math.cos(b), v = Math.sin(b), D = rnd() < .10, C = D ? dot : noise(f * 5 + q, u, 4) > .66 ? B : A, k = (.70 + .36 * v) * rr(.93, 1.07); c.push(x - Math.sin(a) * u * w, v * h + .002, z + Math.cos(a) * u * w, -Math.sin(a) * u, v, Math.cos(a) * u, Math.cos(a), 0, Math.sin(a), sp * .86, sp * .84, C[0] * k, C[1] * k, C[2] * k, 0, K.TENT, .05 + .95 * f); } } }
  return c;
}
// 一丛海藻。长在石头上的和贴在螃蟹背上的，用的是同一个
function tuft(R) { const c = new Cloud(1024), P = [[178, 50, 72], [118, 138, 62], [176, 132, 54], [214, 140, 152]]; for (let q = 0; q < 34; q++) { const a = q * 2.39996, r = R * Math.sqrt(q / 34), l = rr(.036, .078) * (1.15 - .4 * r / R), C = P[(q * 7 + (q >> 2)) % 4], x = Math.cos(a), z = Math.sin(a), e = rr(.25, .75); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, k = (.62 + .60 * t) * rr(.93, 1.07); c.push(x * (r + e * l * t * t) , .012 * (1 - r / R) + l * t * (1 - .2 * t), z * (r + e * l * t * t), x * .3, .5, z * .3, x * t, 1, z * t, l / 6 * .82, .0072 * (1.1 - .35 * t), C[0] * k, C[1] * k, C[2] * k, 0, K.TENT, .15 + .85 * t); } } for (let q = 0; q < 5; q++) { const a = q * 1.9, r = R * .62; c.in(Math.cos(a) * r, .010, Math.sin(a) * r).ball(.013, .011, .013, m([226, 126, 52], [196, 98, 44], { k: K.TENT }), .0062).out(); } return c; }
// 绒毛鲨的卵：一只琥珀色的小皮包，四个角上是卷卷的须。返回片和每一片在包上的位置
const PH = .176, pw = profile([[0, .022], [.07, .036], [.30, .042], [.70, .043], [.93, .037], [1, .024]]);
function purse(open) {
  const c = new Cloud(4096), P = [], sp = .0052, dk = [118, 70, 20], md = [188, 126, 38];
  for (let y0 = PH / 2 - sp / 2; y0 > -PH / 2; y0 -= sp) { const n = Math.round(2 * pw(.5 - y0 / PH) / sp); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const y = y0 + rr(-.3, .3) * sp, t = .5 - y / PH, W = pw(t); const x = ((i + rr(.2, .8)) / n * 2 - 1) * W, e = Math.abs(x) / W, D = Math.sqrt(1 - e * e) * Math.min(1, 6 * Math.min(t, 1 - t) + .25), q = noise(x * 60, y * 14, s), k = rr(.95, 1.05); if (open && s > 0 && t < .16 && e < .7) continue; const L = e > .84 ? dk : q > .55 ? md : [164, 104, 30]; c.push(x, y, s * .017 * D, x / W * .8, 0, s, 0, 1, 0, sp * 1.25, sp * 1.05, L[0] * k, L[1] * k, L[2] * k, 0, K.BODY, 0); if (s > 0) P.push([x, y, .017 * D + .003]); } }
  for (const [s, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const p = []; for (let i = 0; i <= 26; i++) { const f = i / 26, a = f * 15 + s; p.push(q > 0 ? [s * .026 * (1 - f) + Math.cos(a) * .016 * Math.min(1, f * 4), PH / 2 - .006 + f * .085, -.012 * f + Math.sin(a) * .016 * Math.min(1, f * 4)] : [s * (.026 + .030 * f) + Math.cos(a) * .014 * f, -PH / 2 + .006 - f * .070 + Math.sin(a) * .014 * f, .004]); } strand(c, p, .0036, [186, 142, 66], K.BODY, .0050); } return { c, P };
}
// 挂着小包的那根海带：H 高，两边交错长着叶子
function vine(H, y0) { const c = new Cloud(1024); for (let y = 0; y < H; y += .012) for (const s of [-1, 1]) { const f = y / H, k = rr(.88, 1.08); c.push(s * .0042, y, 0, s * .5, .1, .8, 0, 1, 0, .0090, .0052, 172 * k, 122 * k, 46 * k, 0, K.TENT, f); } for (let y = .16, i = 0; y < H; y += .085, i++) { const s = i % 2 ? 1 : -1, l = rr(.17, .25), up = rr(.05, .45), f = y / H, T = rr(.86, 1.12), back = Math.abs(y - y0) < .17 ? -.05 : 0; c.in(s * .012, y, back * .2).ball(.0095, .0115, .0095, m([220, 170, 78], [190, 138, 56], { k: K.TENT }), .0058).out(); for (let j = 0; j < 19; j++) { const t = (j + .5) / 19, wv = .35 * Math.sin(t * 12 + i); c.push(s * (.02 + t * l), y + t * l * (up - t * .5), back - .02 * t + .012 * Math.sin(t * 9 + i), wv * .4, .5, .8, s, up - t, 0, l / 19 * 1.45, .0225 * (1.12 - .95 * Math.abs(t - .38)), lerp(176, 222, f) * T * (.88 + .18 * t), lerp(120, 158, f) * T * (.88 + .18 * t), lerp(38, 52, f) * T, 0, K.TENT, f); } } return c; }
// 蜷在里面的小鲨鱼：从头到尾一条弯线，s 是 0 到 1
const pup = (s, t) => { const w = Math.sin(t * 5.2 + s * 7) * .0065 * s; return s < .45 ? [-.015 + .004 * Math.sin(s * 9), .052 - s * .20, 0] : s < .72 ? [-.015 + (s - .45) / .27 * .034 + w * .5, -.038 - .016 * Math.sin((s - .45) / .27 * 3.14), 0] : [.019 + w, -.038 + (s - .72) / .28 * .078, 0]; };

export function* life(L) {
  const { add, all, mesh, soft, U, POKE } = L, P = L.by, { star } = common(L);

  /* ---------- 公牛藻 ---------- */
  { const B = mesh(bulb()); for (const [a, b, H] of [[-.30, -.42, .56], [.16, -.66, .42], [.24, -.16, .34]]) { const c = add('bladder', 'hold', ...at(P.hold, a, b), .085, { h: H, H, sq: 0, on: 0, yaw: 0 }); L.sit(c, 1); c.m = soft(stem(H)); c.m.u.uWag.value = 0; c.hd = G(); c.bl = soft(blades()); c.bl.u.uWag.value = .016; c.bb = B.clone(); c.hd.add(c.bb, c.bl); c.root.add(c.m, c.hd); } }
  yield;
  /* ---------- 装饰蟹，和几丛真的海藻 ---------- */
  { const c = add('decor', 'hold', ...at(P.hold, .50, .16), .085, { h: .05, wait: 2, ph: 0, low: 1, sp: 0 }), [b, l0, l1] = crabParts(2.5, [112, 92, 62], [84, 68, 52], [138, 108, 76]); c.home = [c.x, c.z]; c.bd = G(); c.tf = soft(tuft(.066)); c.tf.position.y = .046; c.legs = [mesh(l0), mesh(l1)]; c.bd.add(mesh(b), c.tf); c.root.add(c.bd, ...c.legs); yield;
    for (const [a, b] of [[.06, .30], [.70, -.30], [-.50, .22], [.20, .78], [-.36, .70]]) { const t = add('tuft', 'hold', ...at(P.hold, a, b), .085, { h: .04, name: '一丛海藻' }); t.m = soft(tuft(.066)); t.root.add(t.m); } }
  yield;
  bloom(L, 'hold', ...at(P.hold, .62, .52), .050, FLOWER.rose); star('hold', -.62, .62, .13, [186, 86, 40], [232, 176, 118]);
  yield;
  /* ---------- 向日葵海星，和一圈躲着它的红海胆 ---------- */
  const sun = add('sunstar', 'sun', ...at(P.sun, -.02, -.06), .27, { h: .04, run: 0, dir: 0, yaw: .2 }); sun.m = soft(sunflower(.34)); sun.m.u.uWag.value = .012; sun.root.add(sun.m); yield;
  for (const [a, b, r] of [[-.42, -.62, .050], [.52, -.52, .056], [.66, .18, .046], [-.70, .22, .052], [.30, .68, .056], [-.28, .74, .046], [.05, -.84, .050]]) { const c = spine(L, 'redu', 'sun', ...at(P.sun, a, b), r, { name: '红海胆' }); paint(c.root.children[0], (i, r, g, b) => [r * 1.02, g * .40, b * .36]); } bloom(L, 'sun', ...at(P.sun, .78, -.12), .052, FLOWER.white);
  yield;
  /* ---------- 加里波第鱼 ---------- */
  { const R0 = .34, [px, pz] = XZ(P.plot.u, P.plot.v); for (const [a, r, R] of [[.5, .50, .040], [2.5, .56, .044], [4.4, .52, .038]]) { const c = spine(L, 'gurch', 'plot', px + Math.cos(a) * r, pz + Math.sin(a) * r, R, { name: '海胆　往红藻地里推' }); c.ang = a; }
    const c = add('gari', 'plot', px, pz, .12, { h: 0, st: 'home', t: 0, R0, yaw: 0 }); c.p = V(px + .3, height(px, pz) + .2, pz); c.c = [px, pz]; c.m = soft(fish({ L: .30, H: .066, W: .029, sp: .0095, fork: .30, top: .52, bot: .60, tail: 1.05, eye: [250, 214, 150], f: [[255, 132, 26], [226, 98, 14]], col: (t, v) => v > .55 ? [240, 104, 14] : noise(t * 9, v * 3, 2) > .60 ? [255, 142, 38] : [250, 118, 20] })); c.m.u.uWag.value = 0; c.root.add(c.m); }
  yield;
  /* ---------- 美人鱼的钱包 ---------- */
  for (const [a, b, y, H, k, kind] of [[.05, -.04, .0, 1.25, 1.25, 2], [-.30, .80, .05, 1.05, .95, 1], [.55, .52, -.22, .72, .85, 0]]) { const [x, z] = at(P.purse, a, b), q = purse(!kind), hp = P.purse.rim + y - height(x, z), c = add('swell', 'purse', x, z, .105 * k, { h: hp, hp, H, yaw: .785, k, lit: 0, kind, on: 0, name: kind ? '挂在海带上的小包' : '空的卵壳' }); L.sit(c, 1); c.m = soft(vine(H, hp)); c.m.u.uWag.value = 0; c.b = G(); c.b.scale.setScalar(k); c.b.add(mesh(q.c)); c.g = dots(mesh, q.P.map(p => [...p, [200, 140, 60]]), .0076, [0, 0, 1]); c.P = q.P; c.b.add(c.g); c.root.add(c.m, c.b); }
  yield;
  /* ---------- 海獭 ---------- */
  { const food = spine(L, 'dinner', 'kelp', ...XZ(12.2, C + 1.05), .062, { far: 1, name: '海胆' }), c = add('otter', 'kelp', ...XZ(11.7, C - .5), .42, { far: 1, wide: 13, h: 0, st: 'float', t: 0, roll: Math.PI, pit: 0, yaw: 2.6, hu: 11.7, hv: C - .5 }); c.food = food; c.p = V(c.x, 0, c.z); c.b = G(); c.m = soft(otter()); c.m.u.uWag.value = 0; c.b.add(c.m); c.pw = G(); c.pw.position.set(0, -.085, .16); c.pw.add(mesh(paw(-1)), mesh(paw(1))); { const s = new Cloud(128); s.ball(.042, .016, .034, m([134, 134, 138], [104, 106, 112]), .014); c.sto = G(); c.sto.position.set(0, -.128, .10); c.sto.add(mesh(s)); } c.hold = G(); c.hold.position.set(0, -.078, .045); c.hold.scale.setScalar(.72); c.hold.add(food.root.children[0].clone()); c.hold.visible = c.sto.visible = false; c.pw.add(c.hold); c.wr = G(); c.wr.add(mesh(wrap())); c.b.add(c.pw, c.sto, c.wr); c.root.add(c.b);
    const s = new Cloud(16); for (let i = 0; i < 4; i++) s.push(i * .010 - .015, 0, .006 * (i % 2), .2, .9, .3, 1, 0, .2, .013, .0105, ...(i % 2 ? [150, 96, 160] : [216, 196, 206]), 0, K.BODY, 0); const sh = mesh(s); c.bits = Array.from({ length: 12 }, (_, i) => { const g = G(); g.add(i ? sh.clone() : sh); g.visible = false; L.scene.add(g); return g; }); c.bi = 0; }
  yield;
  school(L, 'rock', 'kelp', { cloud: fish({ L: .25, H: .044, W: .022, sp: .0105, fork: .22, top: .72, bot: .5, col: (t, v) => { const n = noise(t * 10, v * 2.4, 5); return v < -.45 ? [156, 164, 160] : n > .56 ? [50, 64, 84] : n < .38 ? [112, 128, 140] : [76, 94, 114]; }, f: [[64, 80, 100], [48, 60, 80]] }), n: 13, u: 14.7, v: C + .2, ru: 1.1, rv: 1.7, y: .92, R: .80, sp: .42, more: { name: '平鲉', far: 1 } });
  school(L, 'lady', 'kelp', { cloud: fish({ L: .15, H: .0145, W: .0095, sp: .0074, fork: .1, top: .5, bot: .4, col: (t, v) => t > .90 ? [44, 34, 34] : v < -.4 ? [250, 214, 150] : [244, 168, 62], f: [[236, 172, 84], [206, 138, 58]] }), n: 11, u: 10.4, v: C - 1.4, ru: 1.0, rv: 1.8, y: .95, R: .55, sp: .75, more: { name: '小姐鱼（señorita）', far: 1 } });

  /* ---------- 行为 ---------- */
  const inside = (p, x, z, k = .9) => { const [u, v] = UV(x, z), q = Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv); return q < k ? [x, z] : XZ(p.u + (u - p.u) / q * k, p.v + (v - p.v) / q * k); };
  const [gx, gz] = XZ(P.plot.u, P.plot.v);
  Object.assign(U, {
    bladder(c, E) {
      c.sq = Math.max(0, c.sq - E.dt * .55); const bx = .030 * Math.sin(E.t * .62 + c.x * 4) + .022, bz = .026 * Math.sin(E.t * .47 + c.z * 3) - .022, q = c.sq > .5 ? Math.sin((1 - c.sq) * 26) * .10 : 0, s = 1 - .34 * sm(0, .6, c.sq) + q; c.m.u.uBend.value.set(bx, 0, bz); c.hd.position.set(bx, c.H, bz); c.hd.rotation.set(bz * 2.4, 0, -bx * 2.4); c.bb.scale.set(s, 1 + (1 - s) * .5, s); c.bl.u.uBend.value.set(.05 * Math.sin(E.t * .8 + c.H * 9), .02 * Math.sin(E.t * 1.1), .05 * Math.cos(E.t * .7));
      if (c.sq > .28 && (c.q = (c.q || 0) - E.dt) < 0) { c.q = any(.035, .10); E.puff(c.x + bx, c.y + c.H + .05, c.z + bz, 1, 0, .010); E.blip(any(320, 620), .05, any(700, 1300), .30); }
    },
    tuft(c, E) { c.m.u.uBend.value.set(.012 * Math.sin(E.t * .9 + c.x * 5), 0, .012 * Math.cos(E.t * .8 + c.z * 4)); },
    decor(c, E) {
      const d = dist(E.pt, c); c.run = Math.max(0, (c.run || 0) - E.dt); let mv = 0; if (c.go && (c.run || d > .26)) { mv = 1; if (L.step(c, c.go, c.fast ? .24 : .036, E.dt, Math.PI / 2)) { c.go = null; c.fast = 0; c.run = 0; c.wait = any(2.5, 6); } } else if (!c.go && d > .26 && (c.wait -= E.dt) < 0) { const a = any(0, 6.28); c.go = inside(P.hold, c.home[0] + Math.cos(a) * .22, c.home[1] + Math.sin(a) * .22, .8); }
      c.low = lerp(c.low, mv ? 0 : 1, damp(mv ? 9 : 4, E.dt)); c.ph += mv * E.dt * (c.fast ? 22 : 8); c.bd.position.y = -.026 * c.low + mv * .004 * Math.sin(c.ph); c.legs.forEach((l, i) => { const s = Math.sin(c.ph + i * 3.14); l.position.y = -.022 * c.low + mv * Math.max(0, s) * .010; l.rotation.y = mv * s * .14; l.scale.setScalar(1 - .22 * c.low); }); L.sit(c, .5); c.tf.u.uBend.value.set(.012 * Math.sin(E.t * .9 + 2) + mv * .008 * Math.sin(c.ph), 0, .012 * Math.cos(E.t * .8));
    },
    sunstar(c, E) {
      if (c.run > 0) { c.run -= E.dt; const v = .085 * Math.min(1, c.run), x = c.x + Math.sin(c.dir) * v * E.dt, z = c.z + Math.cos(c.dir) * v * E.dt, q = inside(P.sun, x, z, .62); if (q[0] !== x) c.dir += E.dt * 1.6; c.x = q[0]; c.z = q[1]; c.yaw += E.dt * .10; } L.lay(c, .20, .012); const r = c.run > 0 ? 1 : 0; c.k = lerp(c.k || 0, r, damp(3, E.dt)); c.m.u.uWag.value = .010 + .020 * c.k; c.m.u.uBend.value.y = .006 * Math.sin(E.t * .7) + .016 * c.k * Math.sin(E.t * 5);
    },
    // 红海胆离它一近就挪开
    redu(c, E) { const dx = c.x - sun.x, dz = c.z - sun.z, d = Math.hypot(dx, dz) || 1; if (d < .56) { const v = .070 * E.dt * sm(.56, .44, d) + .02 * E.dt, a = Math.atan2(dx, dz); let [x, z] = [c.x + dx / d * v, c.z + dz / d * v]; const q = inside(P.sun, x, z, 1.02); if (q[0] !== x) { x = q[0] + Math.cos(a) * v * 1.4 * (c.R > .05 ? 1 : -1); z = q[1] - Math.sin(a) * v * 1.4 * (c.R > .05 ? 1 : -1); } c.x = x; c.z = z; c.yaw += E.dt * .5; L.sit(c, .5); } },
    dinner() { },
    /* 推海胆、叼海胆 */
    gurch(c, E) { if (c.held) return; if (c.go) { c.t += E.dt / c.T; const f = Math.min(1, c.t); c.x = lerp(c.from[0], c.go[0], f); c.z = lerp(c.from[2], c.go[1], f); L.sit(c, .5); c.root.position.y += c.drop ? (c.from[1] - c.y) * (1 - f * f) : .02 * Math.abs(Math.sin(f * 9)); c.root.rotateX(c.drop ? f * 3 : f * 5); if (f >= 1) { c.go = null; c.drop = 0; L.sit(c, .5); E.blip(150, .05, 90, .6); if (c.back) { c.back = 0; E.puff(c.x, c.y + .02, c.z, 5, 2, .04); } } } },
    gari(c, E) {
      const p = c.p, gy = height(gx, gz); c.t += E.dt; const bad = c.has || all.find(o => o.type === 'gurch' && !o.go && Math.hypot(o.x - gx, o.z - gz) < c.R0), hand = E.pt.on && Math.hypot(E.pt.x - gx, E.pt.z - gz) < .30; let tx, ty, tz, v = 1.5, face = null, w = 9;
      if (c.has) { const o = c.has, a = o.ang; tx = gx + Math.cos(a) * .60; tz = gz + Math.sin(a) * .60; ty = gy + .26; v = 1.9; w = 16; if (Math.hypot(p.x - tx, p.z - tz) < .10) { c.has = null; o.held = 0; o.from = [o.root.position.x, o.root.position.y, o.root.position.z]; const [X, Z] = inside(P.plot, gx + Math.cos(a) * any(.56, .66), gz + Math.sin(a) * any(.56, .66), 1.05); o.go = [X, Z]; o.t = 0; o.T = .55; o.drop = 1; o.back = 1; E.note('gari'); } }
      else if (bad) { tx = bad.x; tz = bad.z; ty = bad.y + .075; v = 3.6; w = 24; face = Math.atan2(bad.x - p.x, bad.z - p.z); const d = Math.hypot(p.x - tx, p.z - tz), k = .140; tx -= Math.sin(face) * k; tz -= Math.cos(face) * k; if (d < k + .035 && c.t > .3) { c.has = bad; bad.held = 1; c.t = 0; E.blip(120, .06, 70); E.splash(.2, 900, .10); } }
      else if (hand) { const a = Math.atan2(p.x - E.pt.x, p.z - E.pt.z), r = Math.sin(c.t * 7) > .2 ? .150 : .23; tx = E.pt.x + Math.sin(a) * r; tz = E.pt.z + Math.cos(a) * r; ty = P.plot.rim + .03; v = 7; w = 22; face = a + Math.PI; const l = Math.hypot(p.x - E.pt.x, p.z - E.pt.z); if (l < .170 && !c.hit) { c.hit = 1; E.blip(105, .05, 66, .9); if (!c.told) { c.told = 1; E.say('它拿嘴顶你的手指：这块红藻地是它的。'); } } if (l > .20) c.hit = 0; }
      else { const a = c.t * .42; tx = gx + Math.cos(a) * .24; tz = gz + Math.sin(a) * .24; ty = gy + .19 + .02 * Math.sin(c.t * 1.1); }
      const k = damp(v, E.dt), dx = (tx - p.x) * k, dz = (tz - p.z) * k; p.x += dx; p.z += dz; p.y = lerp(p.y, ty, damp(v * 1.2, E.dt)); if (face === null && Math.hypot(dx, dz) > .0004) face = Math.atan2(dx, dz); if (face !== null) c.yaw = turn(c.yaw, face, damp(bad || hand ? 10 : 3, E.dt)); c.x = p.x; c.z = p.z; c.y = p.y; c.root.position.copy(p); c.root.rotation.set(0, c.yaw + .05 * Math.sin(E.t * w), 0); c.m.u.uBend.value.set(Math.sin(E.t * w + 1) * .030, 0, 0);
      if (c.has) { const o = c.has, s = Math.sin(c.yaw), q = Math.cos(c.yaw); o.x = p.x + s * (.148 + o.R * .8); o.z = p.z + q * (.148 + o.R * .8); o.y = p.y - o.R * .9; o.root.position.set(o.x, o.y, o.z); o.root.rotation.set(0, E.t * 2, 0); }
    },
    swell(c, E) {
      const f = (c.hp / c.H) ** 2, bx = .055 * Math.sin(E.t * .61 + c.k * 9) + .02, bz = .030 * Math.sin(E.t * .47 + c.k * 5); c.m.u.uBend.value.set(bx, 0, bz); c.b.position.set(bx * f, c.hp, bz * f + .026); c.b.rotation.set(0, .10 * Math.sin(E.t * .5 + c.k * 5), .06 * Math.sin(E.t * .61 + c.k * 9 + .6)); if (!c.kind) return; const d = dist(E.pt, c), on = d < .15 * c.k + .03; c.lit = lerp(c.lit, on ? 1 : 0, damp(on ? 2.6 : 3.5, E.dt)); if (on && c.lit > .85) { if (c.kind === 2) E.note('swell'); else if (!c.told) { c.told = 1; E.say('里面还只有一团蛋黄，小鲨鱼刚刚开始长。'); } } if (on && !c.on) E.blip(420, .4, 640, .3); c.on = on;
      if (c.lit < .02) { if (c.g.visible) glow(c.g, () => 0); return; } if ((c.q = (c.q || 0) - E.dt) > 0) return; c.q = .055; const N = 26, B = Array.from({ length: N }, (_, i) => pup(i / (N - 1), E.t)), full = c.kind === 2; glow(c.g, () => c.lit); paint(c.g, i => { const [x, y] = c.P[i], e = Math.abs(x) / pw(.5 - y / PH); let r = 236 - 110 * e * e, g = 150 - 84 * e * e, b = 44 - 20 * e; const yk = full ? Math.hypot(x - .006, y - .012) / .015 : Math.hypot(x, y + .022) / .031; if (yk < 1) { r = 255; g = 214 - 30 * yk; b = 92; } if (full) for (let j = 0; j < N; j++) { const s = j / (N - 1), t = .0128 * (1 - .72 * s) * (j < 2 ? .8 : 1); if (Math.hypot(x - B[j][0], y - B[j][1]) < t) { const bar = (j % 5) < 2; r = bar ? 66 : 112; g = bar ? 34 : 62; b = bar ? 24 : 34; if (j === 2 && x < B[j][0]) { r = 14; g = 10; b = 12; } break; } } else if (Math.hypot(x - .012, y + .002) < .010) { r = 120; g = 60; b = 34; } return [r * .62, g * .62, b * .62]; });
    },
    otter(c, E) {
      c.t += E.dt; const top = E.sea - .165, F = c.food, p = c.p, go = s => { c.st = s; c.t = 0; }, hx = c.hu + .22 * Math.sin(E.t * .11), hv = c.hv + .28 * Math.sin(E.t * .083 + 1), [X, Z] = XZ(hx, hv), gy = height(F.x, F.z) + .16, ox = p.x, oy = p.y, oz = p.z; let roll = Math.PI, pit = 0, yw = c.yaw, beat = 0, kick = 0;
      if (c.st === 'float' || c.st === 'eat') { p.x = lerp(p.x, X, damp(1, E.dt)); p.z = lerp(p.z, Z, damp(1, E.dt)); p.y = lerp(p.y, top + .014 * Math.sin(E.t * 1.2), damp(3, E.dt)); yw += .04 * Math.sin(E.t * .17) * E.dt; beat = .02 * Math.sin(E.t * .8); }
      if (c.st === 'eat') { const q = c.t % 1.5, n = Math.floor(q / .17); if (c.t < 4.6) { const k = q < 1.02 ? Math.abs(Math.sin(q / .17 * Math.PI)) : 0; c.pw.position.y = -.085 - .055 * k; if (q < 1.02 && n !== c.n) { c.n = n; E.blip(230, .03, 120, 1); E.splash(.24, 2400, .035); if (c.t > .5) E.see('otter'); if (c.t > 1.4) { const b = c.bits[c.bi++ % 12]; b.visible = true; b.position.set(p.x + any(-.08, .08), p.y - .1, p.z + any(-.08, .08)); b.w = any(0, 6); b.vx = any(-.05, .05); b.vz = any(-.05, .05); b.t = 9; } } } else { c.pw.position.y = lerp(c.pw.position.y, -.085, damp(5, E.dt)); c.hold.visible = false; } if (c.t > 6.5) { c.sto.visible = false; c.wr.visible = true; go('float'); } }
      else if (c.st === 'down' || c.st === 'up') { const T = c.st === 'down' ? 2.3 : 2.1, f = Math.min(1, c.t / T), a = c.st === 'down' ? [c.sx, top, c.sz] : [F.x, gy, F.z], b = c.st === 'down' ? [F.x, gy, F.z] : [X, top, Z], h = sm(0, 1, f), v = c.st === 'down' ? sm(.08, 1, f) : sm(0, .92, f); p.set(lerp(a[0], b[0], h), lerp(a[1], b[1], v), lerp(a[2], b[2], h)); roll = 0; kick = 1; if ((c.q = (c.q || 0) - E.dt) < 0) { c.q = .09; E.puff(p.x, p.y + .08, p.z, 1, 0, .08); } if (f >= 1) { if (c.st === 'down') go('grab'); else { go('eat'); c.sto.visible = true; c.n = -1; E.splash(.25, 700, .3); } } }
      else if (c.st === 'grab') { roll = 0; pit = .9; p.y = gy + .02 * Math.sin(E.t * 9); kick = .5; if (c.t > .55 && !F.hidden) { F.hidden = 1; c.hold.visible = true; c.back = 14; E.puff(F.x, F.y + .03, F.z, 10, 2, .08); E.splash(.2, 500, .2); } if (c.t > .95) go('up'); }
      if (roll === 0 && c.st !== 'grab') { const dx = p.x - ox, dy = p.y - oy, dz = p.z - oz, l = Math.hypot(dx, dz); if (l + Math.abs(dy) > .0005) { if (l > .0003) yw = turn(c.yaw, Math.atan2(dx, dz), damp(7, E.dt)); pit = clamp(Math.atan2(-dy, l), -1.1, 1.2); } else pit = c.pit; }
      c.yaw = yw; c.roll = lerp(c.roll, roll, damp(7, E.dt)); c.pit = lerp(c.pit, pit, damp(6, E.dt)); if (c.back > 0 && (c.back -= E.dt) <= 0) { [F.x, F.z] = XZ(12.2 + any(-.25, .25), C + 1.05 + any(-.3, .3)); F.hidden = 0; L.sit(F); }
      c.x = p.x; c.z = p.z; c.y = p.y; c.root.position.copy(p); c.root.rotation.set(c.pit, c.yaw, 0, 'YXZ'); c.b.rotation.z = c.roll + .07 * Math.sin(E.t * .9) * (roll ? 1 : 0); c.m.u.uBend.value.set(0, beat + kick * .13 * Math.sin(E.t * 9), 0);
      for (const b of c.bits) if (b.visible) { b.t -= E.dt; const g = height(b.position.x, b.position.z) + .008; if (b.position.y > g) { b.position.y = Math.max(g, b.position.y - .26 * E.dt); b.position.x += (b.vx + .10 * Math.sin(E.t * 3 + b.w)) * E.dt; b.position.z += (b.vz + .10 * Math.cos(E.t * 2.6 + b.w)) * E.dt; b.rotation.set(Math.sin(E.t * 4 + b.w), E.t * 2 + b.w, 0); } if (b.t < 0) b.visible = false; }
    }
  });
  Object.assign(POKE, {
    bladder(c, E) { c.sq = 1; E.blip(260, .10, 150); E.note('bladder'); },
    tuft(c, E) { c.m.u.uBend.value.x += .03; E.blip(300, .05, 240, .5); E.say('真的只是一丛海藻。会走的那丛在别处，手拿远一点，等它动。'); },
    decor(c, E) { let dx = c.x - E.pt.x, dz = c.z - E.pt.z, a = Math.hypot(dx, dz) > .008 ? Math.atan2(dx, dz) : any(0, 6.28), q; for (let i = 0; i < 9; i++) { q = [c.x + Math.sin(a) * .34, c.z + Math.cos(a) * .34]; if (inside(P.hold, ...q, .85)[0] === q[0]) break; a += .8; } c.go = inside(P.hold, ...q, .85); c.home = c.go; c.fast = 1; c.run = 4; for (let i = 0; i < 6; i++) setTimeout(() => E.blip(1500, .012, 900, .5), i * 90); E.note('decor'); },
    sunstar(c, E) { const dx = c.x - E.pt.x, dz = c.z - E.pt.z; c.dir = Math.hypot(dx, dz) > .02 ? Math.atan2(dx, dz) : any(0, 6.28); c.run = 6; E.blip(170, .35, 230, .7); E.note('sunstar'); },
    redu(c, E) { E.blip(1300, .02, 900, .5); E.say('红海胆。只要那只大海星一靠近，它就挪开。'); },
    dinner(c, E) { E.say('一只海胆。水面上那位，说不定正惦记着它。'); },
    gurch(c, E) { if (c.held || c.go) return; const a = Math.atan2(c.z - gz, c.x - gx), out = Math.hypot(c.x - gx, c.z - gz) > .30; if (!out) return; c.ang = a; const r = any(.05, .17), b = a + any(-.5, .5); c.from = [c.x, c.y, c.z]; c.go = [gx + Math.cos(b) * r, gz + Math.sin(b) * r]; c.t = 0; c.T = .8; c.drop = 0; E.blip(320, .10, 220, .6); },
    gari(c, E) { E.blip(105, .05, 66, .9); E.say('它一点也不怕你。旁边那几只海胆，倒是让它很不放心。'); },
    swell(c, E) { E.say(c.kind ? '韧韧的，像皮子做的，四个角上的须紧紧缠着海带。把手指挪到它后面照一照。' : '上面裂开了一道口子，里面的小鲨鱼已经走了。'); },
    otter(c, E) { if (c.st !== 'float' || c.food.hidden) return E.say(c.st === 'float' ? '它吃饱了，歇一会儿。' : '它正忙着。'); c.sx = c.p.x; c.sz = c.p.z; c.wr.visible = false; c.st = 'down'; c.t = 0; E.splash(.35, 520, .5); },
    rock(c, E) { c.sc = 1; }, lady(c, E) { c.sc = 1; }
  });
}
