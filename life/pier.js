// 旧栈桥的动物，和桥头那只蟹笼。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { PV, DY, RAFT, cage } from '../zones/pier.js';
import { common } from './common.js';
import { V, G, damp, turn, m, any, dist, strand, bird, snail, crabParts } from './kit.js';

const C = V0 + ZW * 4.5, UP = V(0, 1, 0);
export const notes = [
  ['plumose', '羽状海葵', '断桩水坑，碰一下白色的「菜花」', '一整朵缩成一个矮墩墩的圆疙瘩。', '它挪地方的时候，脚底会掉下几小块，每一小块都长成一只新的。桩子上这一片，可能全是同一只。'],
  ['worm', '羽毛管虫', '断桩水坑，把手指移到那丛红羽毛上面，别碰', '影子一过，整丛羽毛同时不见了，只剩下一把空管子。', '羽毛既是鳃也是饭勺，上面有感光的小点，光一暗就缩。管子像羊皮纸，是它自己做的。'],
  ['pot', '珍宝蟹', '桥头，把蟹笼拉上来，量一量，放回去', '扑通一声，它横着沉下去，不见了。', '华盛顿州的规矩：普吉特湾里只能留硬壳的公蟹，壳要够 6¼ 英寸，大约十六厘米。母蟹肚子上的盖子又宽又圆，一律放回。'],
  ['crow', '乌鸦', '旧栈桥的卵石滩上，站着看那只乌鸦', '它叼着螺飞起来，松嘴，啪。没碎，捡起来再来一次。', '1979 年，扎克数过：乌鸦只挑最大的螺，飞到大约五米高往下扔，同一只一直摔到碎。这个高度，算下来正好最省力。'],
  ['seal', '港海豹', '栈桥边的浮台上，点一下那只海豹', '它抬起头看了看你，尾巴也翘了起来，像一根香蕉。', '2001 年，德国的一个小组给海豹蒙上眼睛，它照样追上了一艘小潜艇：胡须能摸出水里留下的尾流。把胡须套住，它就跟丢了。']
];

// 一朵「菜花」：光溜溜的柱子，顶上一大团细密的触手
function plumose(R, H, col, crown) {
  const c = new Cloud(2048), T = K.TENT, sp = .0088, ph = rr(0, 6);
  for (let y = sp / 2; y < H; y += sp) { const f = y / H, r = R * (.56 + .34 * (1 - f) ** 4 + .03 * Math.sin(f * 9) + .18 * sm(.84, 1, f)), n = Math.max(6, Math.round(6.283 * r / sp)); for (let i = 0; i < n; i++) { const a = (i + rnd() * .3) / n * 6.283, x = Math.cos(a), z = Math.sin(a), k = (.62 + .44 * f) * (i % 3 ? 1.03 : .93); c.push(x * r, y, z * r, x, .1, z, -z, 0, x, sp * .70, sp * .70, col[0] * k, col[1] * k, col[2] * k, 0, T, 0); } }
  // 一小簇一小簇地堆，每簇中间亮、边上暗，才像菜花
  for (let q = 0; q < 46; q++) { const t = Math.sqrt((q + .5) / 46), a = q * 2.39996 + rr(-.25, .25), lb = 1 + .5 * t * (noise(Math.cos(a) * 1.3 + ph, 3, Math.sin(a) * 1.3) - .5) * 2, r = R * (.06 + 1.24 * t) * lb, x = Math.cos(a) * r, z = Math.sin(a) * r, y = H + R * (.62 * (1 - t ** 2.6) - .16 * t ** 5 + rr(-.10, .10)), f = R * rr(.22, .31); for (let i = 0; i < 15; i++) { const e = Math.sqrt((i + .3) / 15), w = i * 2.39996 + q, k = (1.08 - .52 * e * e) * (.84 + .16 * t) * rr(.95, 1.05); c.push(x + Math.cos(w) * f * e, y + f * .62 * (1 - e * e), z + Math.sin(w) * f * e, Math.cos(a) * t * .6 + Math.cos(w) * e * .7, 1 - t * .4, Math.sin(a) * t * .6 + Math.sin(w) * e * .7, -Math.sin(w), 0, Math.cos(w), f * .42, f * .34, crown[0] * k, crown[1] * k, crown[2] * k, 0, T, .45 + .55 * t); } }
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, x = Math.cos(a), z = Math.sin(a), r = R * 1.30 * (1 + (noise(x * 1.3 + ph, 3, z * 1.3) - .5)), l = R * rr(.24, .50); for (let j = 0; j < 3; j++) { const f = (j + .5) / 3; c.push(x * (r + l * f * .5), H - R * .20 - l * f * .8, z * (r + l * f * .5), x, .2, z, x * .5, -.8, z * .5, l / 3 * .8, .0030, crown[0] * .92, crown[1] * .92, crown[2] * .92, 0, T, 1); } }
  return c;
}
// 管虫的羽毛：两圈往外弯的细枝，一节深一节浅
function plume(C1, C2) { const c = new Cloud(512); for (let i = 0; i < 24; i++) { const q = i > 13, a = (i % 14) / (q ? 10 : 14) * 6.283 + q * .2, l = q ? .026 : rr(.034, .040), up = q ? 1.15 : .78, x = Math.cos(a), z = Math.sin(a); for (let j = 0; j < 7; j++) { const f = (j + .5) / 7, r = .004 + l * Math.sin(f * 1.35), D = j % 3 === 1 ? C2 : C1, k = .66 + .56 * f; c.push(x * r, l * up * (f - f * f * .34), z * r, -x * .3, .9, -z * .3, x * .8, .6, z * .8, l / 7 * .80, .0054, D[0] * k, D[1] * k, D[2] * k, 0, K.BODY); } } return c; }

function sealBody() { // 一根两头尖的胖梭子。第八类片会按「离中间多远」一起往上弯，正好弯成香蕉
  const c = new Cloud(4096), sp = .021, A = [.045, .115, .165, .192, .196, .186, .162, .134, .108], L = 1.36, cream = [204, 196, 176], base = [150, 147, 140], spot = [84, 84, 90];
  for (let s = sp / 2; s < L; s += sp) { const f = s / L * 8, i = Math.min(7, f | 0), r = lerp(A[i], A[i + 1], f - i), z = s - .74, n = Math.round(6.283 * r / sp); for (let j = 0; j < n; j++) { const a = (j + rnd() * .4) / n * 6.283, x = Math.cos(a), y = Math.sin(a), yy = y < -.55 ? -.55 - (y + .55) * -.25 : y, b = noise(x * 2.2 + 9, y * 2.2 + 4, z * 9), D = b > .60 && y > -.3 ? spot : b < .34 && y > -.2 ? [176, 172, 160] : y < -.35 ? cream : base, k = rr(.93, 1.07); c.push(x * r, r * .62 + yy * r * .92, z, x, y, 0, 0, 0, 1, sp * .74, sp * .74, D[0] * k, D[1] * k, D[2] * k, 0, K.TENT, Math.min(1, Math.abs(z + .05) / .62)); } }
  for (const q of [-1, 1]) { for (let i = 0; i < 90; i++) { const t = Math.sqrt((i + .5) / 90), a = i * 2.39996; c.push(q * (.185 + Math.cos(a) * t * .050), .055 + Math.cos(a) * t * -.030, .24 + Math.sin(a) * t * .085, q * .5, .8, .1, 0, 0, 1, .012, .010, 84 * rr(.9, 1.1), 82, 86, 0, K.TENT, .45); } for (let k = 0; k < 7; k++) { const a = (k - 1) * .14; for (let j = 0; j < 7; j++) { const f = (j + .5) / 7; c.push(q * (.030 + Math.sin(a) * f * .22), .055 + f * .02, -.74 - Math.cos(a) * f * .21, q * .3, .9, 0, q * Math.sin(a), 0, -Math.cos(a), .022, .017, 84, 82, 87, 0, K.TENT, 1); } } }
  return c;
}
function sealHead() { const c = new Cloud(2048), g = m([152, 149, 142], [104, 104, 106], { f: 16 }), mz = m([196, 188, 170]); c.ball(.098, .094, .125, g, .019); c.in(0, -.022, .100).ball(.058, .044, .052, mz, .015).out(); for (const q of [-1, 1]) { c.in(q * .060, .030, .078).ball(.021, .022, .018, m([20, 17, 20], [30, 25, 28]), .0095).out(); c.push(q * .056, .044, .098, q * .3, .5, .8, 1, 0, 0, .0052, .0052, 246, 244, 236, 0, K.BODY); strand(c, [[q * .008, .004, .150], [q * .018, .012, .147]], .0062, [26, 22, 24]); for (let i = 0; i < 6; i++) strand(c, [[q * .036, -.022 - i * .005, .138 - i * .005], [q * (.085 + i * .004), -.030 - i * .012, .150 - i * .012], [q * (.128 - i * .003), -.058 - i * .013, .135 - i * .014]], .0034, [236, 230, 212], K.BODY, .010); c.push(q * .086, .012, .010, q, .1, 0, 0, 1, 0, .008, .006, 60, 58, 60, 0, K.BODY); } return c; }
function raft() {
  const c = new Cloud(4096), wd = { c: [146, 130, 106], d: [108, 96, 80], grain: .16, f: 4 }, bm = { c: [96, 80, 62], d: [72, 62, 52], grain: .14, f: 4 }, or = { c: [196, 98, 52], d: [156, 78, 50], rust: .16 }, bl = { c: [70, 104, 122], d: [58, 84, 100], rust: .12 };
  for (let j = 0; j < 10; j++) c.in(rr(-.02, .02), -.045, (j - 4.5) * .205, rr(-.02, .02)).box(1.26 + rr(-.05, .05), .045, .188, wd, .036).out(); for (const x of [-.45, .45]) c.in(x, -.125, 0).box(.10, .08, 1.98, bm, .038).out();
  for (const [x, z, k] of [[-.40, -.62, or], [.40, -.62, bl], [-.40, .62, bl], [.40, .62, or]]) c.seg([x, -.26, z - .34], [x, -.26, z + .34], .15, .15, k, .038, true);
  c.in(.52, 0, -.92).cyl(.014, .010, .42, bm, .022, 0).in(0, .43, 0).ball(.026, .026, .026, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .015).out().out(); for (const z of [-.8, .8]) c.in(-.57, 0, z).box(.04, .05, .12, { c: [104, 84, 68], rust: .4 }, .02).out(); return c;
}

// 水拍着桩子，木头隔一阵吱呀一声
export function sound(E, z) { if (E.t > (z.slap ??= E.t + 1)) { z.slap = E.t + any(1.2, 3.6); E.splash(any(.10, .24), any(240, 460), .35); } if (E.t > (z.creak ??= E.t + 5)) { z.creak = E.t + any(7, 15); const f = any(128, 168); E.blip(f, .5, f * .78, .22); } }

export function* life(L) {
  const { all, add, sit, find, far, mesh, soft, scene, U, POKE } = L, { anemone, star, sculpin, hermit, limpet, empty, wet } = common(L);

  /* ---------- 断桩水坑 ---------- */
  const W = [[214, 206, 186], [244, 238, 222]], O = [[196, 120, 66], [236, 164, 96]], B = [[132, 106, 82], [186, 158, 124]];
  // 长在桩子侧面的：桩子 (u,v,粗)，高度，朝哪边
  for (const [u, dv, r, y, a, R, H, P] of [[.72, -3.85, .085, -.10, .5, .040, .105, W], [.72, -3.85, .085, -.20, -.5, .034, .085, W], [1.18, -2.72, .08, -.13, -.8, .042, .110, O], [1.18, -2.72, .08, -.22, .3, .032, .080, O], [1.42, -3.70, .078, -.13, 1.7, .036, .090, W]]) {
    const [x, z] = XZ(u, C + dv), [dx, dz] = XZ(Math.cos(a), Math.sin(a)), c = add('plumose', 'stump', x + dx * r * .9, z + dz * r * .9, R * 2.1, { shut: 0 }), n = V(dx * .86, .52, dz * .86).normalize(); c.y = y; c.h = n.y * H; c.n.copy(n); c.root.position.set(c.x, y, c.z); c.root.quaternion.setFromUnitVectors(UP, n); c.x += n.x * H; c.z += n.z * H; c.m = soft(plumose(R, H, ...P)); c.root.add(c.m); }
  yield;
  for (const [a, b, R, H, P] of [[-.05, .02, .050, .150, W], [.28, -.22, .042, .120, W], [-.36, .20, .044, .130, W], [.12, .34, .038, .105, O], [-.20, -.40, .034, .100, B]]) { const c = add('plumose', 'stump', ...find('stump', a, b, (d, n, y, x, z) => d > .24 && n > .78 && far(all, .045)(x, z)), R * 2.0, { shut: 0, h: H }); c.m = soft(plumose(R, H, ...P)); c.root.add(c.m); }
  yield;
  { const [x, z] = find('stump', .52, .10, (d, n, y, X, Z) => d > .22 && n > .74 && far(all, .10)(X, Z)), c = add('worm', 'stump', x, z, .13, { h: .22, yaw: 0, shut: 0, k: 1, on: 0 }), tb = new Cloud(2048), F = [plume([172, 36, 62], [232, 158, 138]), plume([140, 28, 58], [206, 120, 116])].map(q => mesh(q)); c.f = [];
    for (let i = 0; i < 15; i++) { const a = i * 2.39996, r = .020 * Math.sqrt(i), H = rr(.15, .245) - r * .5, lx = Math.cos(a) * r * 1.9 + rr(-.012, .012), lz = Math.sin(a) * r * 1.9 + rr(-.012, .012), p = [[Math.cos(a) * r, -.01, Math.sin(a) * r], [Math.cos(a) * r + lx * .35, H * .5, Math.sin(a) * r + lz * .35], [Math.cos(a) * r + lx, H, Math.sin(a) * r + lz]]; tb.tube(p, .0082, m([188, 172, 138], [146, 128, 100], { f: 40, grain: .12 }), .0085); const g = G(); g.position.set(...p[2]); g.rotation.set(lz * 5, 0, -lx * 5); g.add(F[i % 2].clone()); g.p = g.position.clone(); g.w = rr(0, .10); g.f = rr(0, 6); c.f.push(g); c.root.add(g); }
    c.root.add(mesh(tb)); }
  yield; anemone('stump', -.62, -.30, .056); star('stump', -.20, .62, .15, [92, 46, 96], [196, 156, 178]); star('stump', .30, -.66, .12, [186, 86, 40], [232, 176, 118]); sculpin('stump', .1, .55); sculpin('stump', -.45, -.05); hermit('stump', .34, .62, .024, 0); hermit('stump', -.55, .45, .020, 3); empty('stump', .05, .80, .030, 1); limpet('stump', -1.05, .5); limpet('stump', -1.0, -.6);
  yield;

  /* ---------- 桥头的蟹笼 ---------- */
  const [ax, az] = XZ(5.71, PV - .05), [dx, dz] = XZ(4.98, PV - .16), [sx, sz] = XZ(4.52, PV + .16), [wx, wz] = XZ(5.35, PV + 1.75), ARM = DY + 1.74, bed = height(ax, az) + .02, SW = Math.SQRT1_2;
  { const c = add('pot', 'pot', ax, az, .30, { st: 'down', p: 0, t: 0, kind: 0, name: '蟹笼的绳子　拉上来', at: () => DY + .55, h: .01, flip: 0 }); c.root.position.set(0, 0, 0); c.root.quaternion.identity();
    const g = new Cloud(4096); cage(g, 1); g.in(.12, .03, .10).cyl(.035, .035, .10, { c: [214, 206, 180], d: [180, 170, 144] }, .02).out(); c.cg = G(); c.cg.add(mesh(g)); const rp = new Cloud(1024); for (let i = 0; i < 260; i++) rp.push(0, i * .022, 0, SW, 0, SW, 0, 1, 0, .015, .0125, 212 * rr(.9, 1.08), 192, 146, 0, K.HARD); c.rp = G(); c.rm = mesh(rp); c.rp.add(c.rm); const ck = new Cloud(256); ck.ball(.062, .085, .062, { c: [226, 108, 50], d: [196, 88, 46] }, .017); c.ck = G(); c.ck.position.set(ax, DY + .55, az); c.ck.add(mesh(ck));
    c.kr = [2.8, 3.2, 3.7].map((s, k) => { const [b, l0, l1] = crabParts(s, k === 1 ? [158, 104, 72] : [164, 88, 66], k === 1 ? [124, 78, 60] : [120, 62, 58], [214, 158, 118]), o = G(), fem = k === 1; for (let i = 0; i < 260; i++) { const t = Math.sqrt((i + .5) / 260), a = i * 2.39996; b.push(Math.cos(a) * t * .0275 * s, .0045 * s + t * t * .004 * s, Math.sin(a) * t * .0205 * s, 0, -1, 0, 1, 0, 0, .0105, .0100, 172, 150, 116, 0, K.BODY); } // 肚皮，和上面那片盖子
      const N = fem ? 150 : 70; for (let i = 0; i < N; i++) { const q = (i + .5) / N, w = fem ? .0125 * Math.sin(Math.PI * Math.min(1, .22 + q * .78)) : .0062 * (1 - q) + .0012, e = ((i * .618) % 1) * 2 - 1, ln = Math.abs(e) > .80 || (q * 6) % 1 < .20; b.push(e * w * s, .0036 * s, (-.016 + q * (fem ? .024 : .021)) * s, 0, -1, 0, 1, 0, 0, .0072, .0066, ...(ln ? [84, 52, 42] : [206, 186, 148]), 0, K.BODY); }
      o.add(mesh(b)); o.l = [mesh(l0), mesh(l1)]; o.add(...o.l); o.R = .033 * s; o.visible = false; c.root.add(o); return o; });
    const ga = new Cloud(256), br = [226, 188, 84]; strand(ga, [[-.106, .004, 0], [.106, .004, 0]], .0105, br, K.HARD, .010); for (const q of [-1, 1]) strand(ga, [[q * .104, .004, 0], [q * .104, .004, -.075]], .0085, br, K.HARD, .010); for (let i = 0; i < 9; i++) ga.push(-.080 + i * .020, .0075, .001, 0, 1, 0, 0, 0, 1, .0065, .0018, 60, 48, 30, 0, K.HARD); c.ga = G(); c.ga.add(mesh(ga)); c.ga.visible = false; c.root.add(c.cg, c.rp, c.ck, c.ga); }
  yield;

  /* ---------- 摔螺的乌鸦 ---------- */
  { const bk = [62, 66, 82], c = add('crow', 'stump', ...XZ(-1.35, C - 1.6), .24, { far: 1, any: 1, h: .20, wide: 13, st: 'look', t: 3, yaw: .6, base: 0, tries: 0, need: 3, up: 0, name: '乌鸦' });
    c.b = bird(mesh, { k: 1.15, len: .27, w: .062, h: .062, leg: .078, tail: .13, tilt: .40, nk: [.045, .035], r: .032, bill: .056, hook: .14, sp: .0112, line: -2, back: bk, back2: [104, 114, 142], belly: bk, billC: [44, 44, 50], eye: [14, 14, 18], legC: [34, 34, 40], span: .36, chord: .18, foot: 1.25, wing: (q, f) => f > .52 || q > .74 ? [48, 52, 66] : noise(q * 22, f * 26, 5) > .55 ? [104, 114, 144] : [70, 76, 96] }); c.root.add(c.b.root);
    const s = new Cloud(1024), k = new Cloud(256); snail(s, .027, [150, 134, 112], [104, 88, 80]); const sm1 = mesh(s); c.held = G(); c.held.position.set(0, .040, .142); c.held.rotation.set(1.2, 0, .4); c.held.add(sm1); c.b.head.add(c.held); c.sh = G(); c.sh.add(sm1.clone()); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .02 + .085 * Math.sqrt(i / 26); k.push(Math.cos(a) * r, .008 + .004 * (i % 3), Math.sin(a) * r, rr(-.4, .4), .9, rr(-.4, .4), Math.cos(a), 0, Math.sin(a), rr(.008, .014), rr(.006, .010), ...(i % 3 ? [168, 150, 126] : [226, 190, 160]), 0, K.BODY); } c.bits = G(); c.bits.add(mesh(k)); c.bits.visible = c.sh.visible = false; c.extra = G(); c.extra.add(c.sh, c.bits); c.extra.visible = false; scene.add(c.extra); }

  /* ---------- 浮台和海豹 ---------- */
  { const [x, z] = XZ(RAFT.u, RAFT.v), c = add('seal', 'pot', x, z, .55, { far: 1, any: 1, h: .24, wide: 14, up: 0, k: 0, yaw: -.785, fy: -.2 }); c.at = () => c.fy; c.gnd = height(x, z) + .44; c.root.add(mesh(raft())); c.s = G(); c.s.position.set(-.05, 0, -.02); c.s.rotation.y = .10; c.m = soft(sealBody()); c.m.u.uWag.value = 0; c.hd = G(); c.hd.position.set(0, .125, .665); c.hd.add(mesh(sealHead())); c.s.add(c.m, c.hd); c.root.add(c.s); }

  /* ---------- 行为 ---------- */
  const BASE = [[-1.35, C - 1.6], [-1.15, C + 2.4]], TOP = 3.1, back = o => { o.st = 'back'; o.t = 0; };
  Object.assign(U, {
    plumose(c, E) { const w = E.lvl(c.x, c.z) > c.y + .02, o = w && E.t > c.shut ? 1 : 0, u = c.m.u; u.uOpen.value = lerp(u.uOpen.value, o, damp(o ? .55 : 5, E.dt)); c.m.scale.y = lerp(.78, 1, u.uOpen.value); u.uWag.value = .004; u.uBend.value.set(.006 * Math.sin(E.t * .7 + c.x * 3), 0, .006 * Math.cos(E.t * .6 + c.z * 3)); },
    worm(c, E) { const d = dist(E.pt, c); if (d < .20) { if (c.k > .6 && !c.on) { c.on = 1; E.blip(760, .05, 420); E.rip(c.x, c.z, .35); E.note('worm'); } c.shut = E.t + 3.4; } else if (E.t > c.shut) c.on = 0; const w = E.lvl(c.x, c.z) > c.y + .2, o = w && E.t > c.shut ? 1 : 0; c.k = lerp(c.k, o, damp(o ? .9 : 16, E.dt)); c.f.forEach(g => { const q = clamp((o ? c.k * 1.25 - g.w * 2 : c.k)), s = Math.max(.02, q); g.scale.set(s, Math.max(.02, sm(0, .6, q)), s); g.position.copy(g.p); g.position.y -= .030 * (1 - q); g.visible = q > .04; g.rotation.y = Math.sin(E.t * .7 + g.f) * .12; }); },
    // 蟹笼：p 从 0（海底）到 1（吊臂底下）到 2（桥面上）
    pot(c, E) {
      c.t += E.dt; const q0 = c.p, kr = c.kr[c.kind]; if (c.st === 'up') { c.p = Math.min(2, c.p + E.dt / (c.p < 1 ? 2.1 : 1.2)); if (c.p >= 2) { c.st = 'deck'; c.t = 0; E.splash(.25, 500, .12); E.say('里面有一只。点它，翻过来看看。'); } } else if (c.st === 'back') { if (c.t > 2.4) c.p = Math.max(0, c.p - E.dt / (c.p < 1 ? 1.6 : 1.2)); if (c.p <= 0) { c.st = 'down'; c.kind = (c.kind + 1) % 3; } }
      const l = clamp(c.p), s = sm(0, 1, clamp(c.p - 1)), hi = DY + .92, y = c.p < 1 ? lerp(bed, hi, l) : lerp(hi, DY + .006, s * s) + .10 * Math.sin(Math.PI * s), x = lerp(ax, dx, s), z = lerp(az, dz, s), y0 = lerp(bed, hi, clamp(q0)); if (c.p < 1 && q0 !== c.p && (y0 - E.sea) * (y - E.sea) <= 0) { E.rip(ax, az, 2.2); E.splash(.55, 900, .5); }
      const sw = c.p > 0 && c.p < 2 ? Math.sin(E.t * 2.6) * .06 : 0; c.cg.position.set(x, y, z); c.cg.rotation.set(sw, .4 + c.p * .5, sw * .7); const from = V(x, y + .18, z), to = V(ax, ARM, az).sub(from), len = to.length(); c.rp.position.copy(from); c.rp.quaternion.setFromUnitVectors(UP, to.normalize()); c.rm.geometry.instanceCount = Math.max(1, Math.min(260, Math.ceil(len / .022))); c.ck.visible = c.st === 'down'; c.ck.position.y = DY + .55 + .01 * Math.sin(E.t * 1.4);
      // 螃蟹：笼子里 → 桥面上肚皮朝天 → 扔回海里
      const fl = c.st === 'show' ? 1 : c.st === 'back' ? 0 : 0; c.flip = lerp(c.flip, fl, damp(fl ? 9 : 14, E.dt)); let kx = x, ky = y + .035, kz = z, on = c.st !== 'down' && !(c.st === 'back' && c.t > 2.3), yaw = .785;
      if (c.st === 'show') { const f = sm(0, .38, c.t); kx = lerp(dx, sx, f); kz = lerp(dz, sz, f); ky = DY + .035 * (1 - f) + .30 * Math.sin(Math.PI * f) + (.034 * (kr.R / .033)) * c.flip; }
      if (c.st === 'back') { const f = Math.min(1, c.t / .85); kx = lerp(sx, wx, f); kz = lerp(sz, wz, f); ky = lerp(DY + .06, E.sea, f * f) + .55 * Math.sin(Math.PI * f) * (1 - f * .3); yaw += f * 5; if (f >= 1) { if (!c.fell) { c.fell = 1; E.rip(wx, wz, 2.4); E.splash(.8, 700, .5); E.note('pot'); } const g = c.t - .85; ky = E.sea - .05 - g * .42; [kx, kz] = [wx + g * .22, wz - g * .22]; } } else c.fell = 0;
      c.kr.forEach((o, i) => { o.visible = on && i === c.kind; }); kr.position.set(kx, ky, kz); kr.rotation.set(0, yaw, c.flip * Math.PI, 'YXZ'); const wg = c.st === 'show' ? 9 : c.st === 'back' ? 20 : c.p > 0 ? 5 : 0; kr.l.forEach((o, i) => { o.rotation.y = Math.sin(E.t * wg + i * 3.1) * .16; o.position.y = Math.max(0, Math.sin(E.t * wg + i * 3.1)) * .008; });
      const gg = c.st === 'show' && c.kind !== 1 && c.t > .5; c.ga.visible = gg; if (gg) { c.ga.position.set(sx + .10, DY + .012 + .075 * (1 - sm(.5, .75, c.t)), sz + .10); c.ga.rotation.y = .785; }
      if (c.st === 'deck' || c.st === 'show') { c.x = kx; c.z = kz; c.y = ky; c.r = .17; c.name = c.st === 'deck' ? '珍宝蟹　翻过来看看' : '珍宝蟹　放回海里'; c.hidden = 0; } else { c.x = ax; c.z = az; c.y = DY + .55; c.r = c.st === 'down' ? .30 : .001; c.name = c.st === 'down' ? '蟹笼的绳子　拉上来' : '蟹笼'; }
    },
    crow(c, E) {
      const b = c.b, d = Math.hypot(E.me.x - c.x, E.me.z - c.z), air = c.st === 'rise' || c.st === 'fall' || c.st === 'move'; c.t -= E.dt; const go = (s, t) => { c.st = s; c.t = t; c.t0 = t; }, at = 1 - clamp(c.t / (c.t0 || 1));
      if (!air && d < 1.45) { c.base = 1 - c.base; c.from = [c.x, c.z]; c.to = XZ(...BASE[c.base]); c.bits.visible = false; if (c.st === 'pick') c.has = 1; c.sh.visible = false; if (c.st === 'eat') { c.has = 0; c.tries = 0; } go('move', Math.max(1.4, Math.hypot(c.to[0] - c.x, c.to[1] - c.z) / 2.6)); E.splash(.22, 900, .25); E.blip(620, .10, 420); }
      let up = 0, flap = 0, peck = 0, hop = 0;
      if (c.st === 'look') { hop = Math.sin(E.t * .9 + 2) > .55 ? 1 : 0; if (c.t < 0) { if (c.has) go('rise', 1.9); else { c.has = 1; c.tries = 0; c.need = 2 + (Math.random() * 3 | 0); go('look', 1.6); } } if (!c.has && c.t < 1) peck = 1; }
      else if (c.st === 'move') { const f = sm(0, 1, at); up = Math.sin(Math.PI * f) * 1.3; flap = 1; c.yaw = turn(c.yaw, Math.atan2(c.to[0] - c.from[0], c.to[1] - c.from[1]), damp(8, E.dt)); c.x = lerp(c.from[0], c.to[0], f); c.z = lerp(c.from[1], c.to[1], f); if (c.t < 0) go('look', any(2, 4)); }
      else if (c.st === 'rise') { up = TOP * sm(0, 1, at); flap = 1; if (c.t < 0) { c.has = 0; c.fx = c.x; c.fz = c.z; c.fy = up + c.y; c.vy = 0; c.gy = height(c.x, c.z); c.sh.visible = true; c.bits.visible = false; c.hit = 0; c.from = [c.x, c.z]; const a = any(0, 6.28); c.to = [c.x + Math.cos(a) * .26, c.z + Math.sin(a) * .26]; go('fall', 1.75); } }
      else if (c.st === 'fall') { up = TOP * (1 - sm(.12, 1, at)); flap = at < .8 ? .7 : 1; c.x = lerp(c.from[0], c.to[0], sm(0, 1, at)); c.z = lerp(c.from[1], c.to[1], sm(0, 1, at)); c.yaw = turn(c.yaw, Math.atan2(c.fx - c.to[0], c.fz - c.to[1]), damp(3, E.dt)); if (c.t < 0) go(c.broke ? 'eat' : 'pick', c.broke ? 5 : 1.1); }
      else if (c.st === 'pick') { peck = at > .45 ? 1 : 0; if (c.t < 0) { c.sh.visible = false; c.has = 1; go('rise', 1.9); } }
      else if (c.st === 'eat') { peck = Math.sin(E.t * 1.7) > -.5 ? 1 : 0; if (c.t < 0) { c.broke = 0; go('look', any(5, 8)); } }
      if (c.sh.visible) { c.vy -= 9.8 * E.dt; c.fy += c.vy * E.dt; if (c.fy < c.gy + .012) { c.fy = c.gy + .012; if (!c.hit) { c.hit = 1; c.tries++; c.broke = c.tries >= c.need; const v = d < 9 ? clamp(1.2 - d / 10) : 0; E.splash(.55 * v, 3000, .05); E.blip(c.broke ? 420 : 940, .10 * v, 300); if (c.broke) { c.sh.visible = false; c.bits.visible = true; c.bits.position.set(c.fx, c.gy, c.fz); } if (c.tries > 1 && d < 9 && E.me.still > .6) E.see('crow'); c.vy = 1.5; } else c.vy = c.vy < -.5 ? -c.vy * .25 : 0; } c.sh.position.set(c.fx, c.fy, c.fz); c.sh.rotation.set(1.2 + (c.vy ? E.t * 9 : 0), 0, .4 + (c.vy ? E.t * 5 : 0)); }
      c.held.visible = !!c.has; sit(c, 1); c.root.position.y += up + (hop ? Math.abs(Math.sin(E.t * 9)) * .03 : 0); c.h = .20 + up; if (hop && !air) c.yaw += Math.sin(E.t * .7) * .8 * E.dt; b.wings.forEach((g, i) => { g.visible = !!flap; g.rotation.z = (i ? 1 : -1) * (Math.sin(E.t * (c.st === 'rise' ? 19 : 12)) * .75 * flap + .1); }); b.legs.forEach(g => { g.rotation.x = air ? 1.2 : 0; }); b.head.rotation.x = peck ? .75 + Math.max(0, Math.sin(E.t * 11)) * .55 : 0; b.body.rotation.x = peck ? .42 : air ? -.10 : 0; b.head.rotation.y = peck || air ? 0 : Math.sin(E.t * 1.1) * .7;
    },
    seal(c, E) {
      c.up = Math.max(0, c.up - E.dt); const y = Math.max(E.sea, c.gnd - .42) + .17 + .022 * Math.sin(E.t * 1.05 + 2); c.fy = lerp(c.fy, y, damp(5, E.dt)); if (Math.abs(c.fy - y) > .5) c.fy = y; sit(c); c.root.rotateZ(Math.sin(E.t * .8) * .022); c.root.rotateX(Math.sin(E.t * .63 + 1) * .016);
      const o = c.up > 0 ? 1 : .10 + .10 * Math.sin(E.t * .27); c.k = lerp(c.k, o, damp(c.up > 0 ? 3.2 : 1.1, E.dt)); c.m.u.uBend.value.set(0, .34 * c.k, 0); c.m.scale.set(1, 1 + .014 * Math.sin(E.t * 1.6), 1); c.hd.position.y = .125 + .34 * c.k; const a = Math.atan2(E.me.x - c.x, E.me.z - c.z) - c.yaw - .10, w = Math.atan2(Math.sin(a), Math.cos(a)); c.hd.rotation.set(-.50 * c.k + .10, lerp(Math.sin(E.t * .21) * .35, clamp(w, -1, 1), c.up > 0 ? 1 : .25), 0, 'YXZ');
    }
  });
  Object.assign(POKE, {
    plumose(c, E) { c.shut = E.t + 5; E.blip(150, .14, 105); E.note('plumose'); },
    worm(c, E) { c.shut = E.t + 3.4; c.on = 1; },
    pot(c, E) {
      if (c.st === 'down') { c.st = 'up'; c.t = 0; E.splash(.2, 600, .2); E.blip(170, .10, 220); E.say('往上拉。绳子上全是水。'); }
      else if (c.st === 'deck') { c.st = 'show'; c.t = 0; E.blip(210, .08, 150); E.say(['盖子窄窄的，是公的。壳宽十三厘米，不够大。再点一下，放回去。', '盖子又宽又圆，是母的。母蟹一律放回。再点一下，放回去。', '公的，十七厘米，够大了。看够了，也放它走。再点一下。'][c.kind]); }
      else if (c.st === 'show' && c.t > .5) { back(c); E.blip(320, .08, 520); }
    },
    crow(c, E) { E.say('它歪头看了你一眼。站着别动，看它拿那只螺怎么办。'); },
    seal(c, E) { c.up = 5; E.splash(.22, 420, .3); E.blip(96, .22, 78); E.note('seal'); }
  });
}
