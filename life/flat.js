// 沙底的动物：会变花纹的比目鱼、绕圈的豹纹鲨、挖坑的鹰鳐、缩进沙里的海笔。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, UV, height, profile, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { BOARD, PITS } from '../zones/flat.js';
import { YAW } from '../props.js';
import { G, damp, turn, m, any, strand } from './kit.js';
import { common } from './common.js';
import { at, loft, fin, fish, school, loop, paint, dots, glow } from './swim.js';

const C = V0 + ZW * 1.5;
export const notes = [
  ['flounder', '比目鱼', '沙底，从外边碰那条比目鱼，把它赶到棋盘上，等几秒', '它落在棋盘上，身上慢慢浮出一块块黑白格子。', '1996 年有人在实验室里真这么干过：一种热带的比目鱼，两到八秒就能换好一身花纹。加州牙鲆刚孵出来时眼睛一边一只，长到二十多天，有一只会慢慢搬到另一边去。'],
  ['leopard', '豹纹鲨', '沙底，停下来别动，等那条豹纹鲨绕过来', '它贴着沙子从你身边游过去，看了你一眼，又慢慢绕开了。', '圣迭戈的拉霍亚，夏天的浅水里挤满了它们，数过的一百四十条里有九成七是母的。有人把一些运到九公里外放掉：鼻子通的，差不多笔直往岸边游；鼻子塞住的，绕来绕去。'],
  ['batray', '鹰鳐', '沙底的沙坑边，碰一下那只扇着翅膀的鹰鳐', '它两片大翅膀使劲一扇，沙子全飞起来，叼走了底下的蛤。', '养牡蛎的人恨过它，围过栅栏，一年里捞走过两千六百多条。后来有人翻了五百零三个胃，里面多半是蛤，牡蛎很少；大个的还专吃螃蟹，而偷牡蛎的正是螃蟹。'],
  ['seapen', '海笔', '沙底，碰一下那几支橙色的羽毛，夜里再碰一次', '它一下子瘪了，整支缩进沙子里。夜里碰，还有一道绿光顺着杆子跑。', '它认得谁是敌人。2002 年有人发表了一个实验，拿海星挨个去碰它：碰到皮海星，七成三会缩进沙里；换成向日葵海星，只有两成三；赭色海星碰它，跟一根玻璃棒碰它差不多。']
];

/* ---------- 模型 ---------- */
function flatfish() { // 摊平的一片，眼睛都在朝上的这一面。顺便算好两身花纹
  const c = new Cloud(2048), sp = .0082, L = .30, W = profile([[0, .014], [.10, .046], [.30, .086], [.48, .094], [.74, .058], [.90, .020], [1, .018]]), A = [], B = [], put = (x, y, z, s, e, k = 1) => { const t = noise(x * 26 + 3, 1, z * 26), q = noise(x * 70, 2, z * 70); A.push((t > .60 ? [148, 130, 98] : t < .36 ? [206, 192, 156] : [184, 168, 130]).map(v => v * k * (q > .7 ? .86 : 1))); const g = .046, w = (noise(x * 40, 5, z * 40) - .5) * .012, d = (Math.floor((x + w) / g + 9) + Math.floor((z + w) / g + 9)) & 1; B.push((d ? [46, 42, 42] : [222, 212, 184]).map(v => v * k)); c.push(x, y, z, x * 3, 1, 0, 1, 0, 0, sp * .84 * e, sp * .84, 180, 160, 130, 0, K.TENT, s); };
  for (let z = L / 2; z > -L / 2; z -= sp) { const t = .5 - z / L, w = W(t), n = Math.max(1, Math.round(2 * w / sp)); for (let i = 0; i < n; i++) { const x = ((i + rr(.3, .7)) / n * 2 - 1) * w; put(x, .010 + .014 * (1 - (x / w) ** 2), z, clamp(Math.abs(z) / .20) * .8, 1); } if (t > .10 && t < .90) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) put(s * (w + (j + .5) * .0078), .008, z, clamp(Math.abs(z) / .20) * .8 + .1, 1.1, (z / sp | 0) % 2 ? .82 : 1.02); }
  for (let i = -3; i < 4; i++) for (let j = 0; j < 6; j++) { const a = i * .15, r = .008 + j * .0085; put(Math.sin(a) * r + i * .0035, .008, -L / 2 - Math.cos(a) * r, .85, 1, i % 2 ? .82 : 1.02); }
  for (const [x, z] of [[.010, .112], [-.014, .100]]) { for (const [r, k] of [[.0075, [232, 206, 128]], [.0040, [16, 16, 20]]]) { c.push(x, .030 + (r < .005 ? .004 : 0), z, 0, 1, .2, 1, 0, 0, r, r, ...k, 0, K.TENT, .4); A.push(k); B.push(k); } } return { c, A, B };
}
function shark() { // 豹纹鲨：背上一道道深色的鞍，鞍与鞍之间是圆点
  const c = new Cloud(4096), sp = .0165, L = 1.02, w = profile([[0, .016], [.06, .050], [.16, .074], [.32, .080], [.52, .062], [.74, .034], [.90, .017], [1, .012]]), h = profile([[0, .012], [.06, .034], [.16, .058], [.32, .074], [.52, .060], [.74, .036], [.90, .020], [1, .014]]), sw = t => clamp((t - .26) / .74 * .82), Z = t => .55 - t * L, S = t => ({ sway: () => sw(t) }), top = [152, 140, 116], dk = [66, 62, 60], F = [[128, 118, 100], [104, 98, 86]];
  loft(c, .55, L, t => [w(t), h(t)], (t, v, x) => { const b = Math.sin(t * 47 + .6), n = noise(t * 30, v * 3, x * 3); return v < -.42 ? [214, 208, 190] : b > .30 && v > -.05 ? (n > .30 && n < .42 && b < .8 ? top : dk) : v > -.2 && b < -.35 && n > .62 ? dk : top; }, sp, { sway: sw });
  const up = (t0, t1, H, q = 1) => fin(c, [0, q * h(t0) * .9, Z(t0)], [0, q * h(t1) * .9, Z(t1)], [0, q * (h(t0) + H), Z(t0) - .085], [0, q * (h(t1) + H * .72), Z(t1) - .040], F, sp * .9, S((t0 + t1) / 2)); up(.36, .47, .085); up(.64, .73, .066); up(.80, .87, .036, -1);
  for (const s of [-1, 1]) { fin(c, [s * w(.24) * .8, -.030, Z(.23)], [s * w(.33) * .8, -.034, Z(.35)], [s * .205, -.052, Z(.37)], [s * .150, -.052, Z(.41)], F, sp * .9, { ny: 1 }); fin(c, [s * .040, -.040, Z(.55)], [s * .034, -.040, Z(.61)], [s * .088, -.050, Z(.62)], [s * .066, -.050, Z(.65)], F, sp * .9, { ny: 1, sway: () => sw(.6) }); c.push(s * .046, .020, Z(.075), s, .4, .2, 0, 0, 1, .0085, .0060, 236, 214, 140, 0, K.TENT, 0); c.push(s * .0475, .021, Z(.075), s, .4, .2, 0, 0, 1, .0058, .0028, 14, 14, 18, 0, K.TENT, 0); for (let i = 0; i < 5; i++) c.push(s * w(.19 + i * .016) * .98, -.004, Z(.19 + i * .016), s, 0, 0, 0, 1, 0, .018, .0040, 58, 54, 52, 0, K.TENT, 0); }
  const e = Z(1); fin(c, [0, .010, e + .10], [0, -.008, e + .06], [0, .105, e - .215], [0, .062, e - .225], F, sp * .9, { sway: (s, t) => lerp(.78, 1, t) }); fin(c, [0, -.010, e + .08], [0, -.004, e - .06], [0, -.066, e - .02], [0, -.030, e - .085], F, sp * .9, { sway: () => .84 }); return c;
}
function ray() { // 鹰鳐：两片尖尖的翅膀，圆脑袋从前面探出来，后面拖一根长尾巴
  const c = new Cloud(6000), sp = .0135, S = .50, back = [92, 78, 64], dk = [66, 56, 48], pale = [132, 116, 96], lead = s => .19 - .02 * Math.sin(s * 3.1) - .16 * Math.pow(s, 1.7), trail = s => -.21 + .10 * Math.pow(s, .7) + .045 * Math.sin(s * 3.14) + .02 * s;
  for (const q of [-1, 1]) for (let s = sp / 2 / S; s < 1; s += sp / S) { const a = lead(s), b = trail(s), n = Math.max(1, Math.round((a - b) / sp)); for (let i = 0; i < n; i++) { const f = (i + rr(.3, .7)) / n, z = a + (b - a) * f, k = noise(s * 6 + q * 3, 2, z * 11), th = .034 * (1 - s) * Math.sin(Math.PI * Math.min(1, f * .9 + .08)); c.push(q * s * S, th, z, q * .10, 1, 0, 1, 0, 0, sp * .86, sp * .84, ...(f > .93 || s > .96 ? pale : k > .58 ? dk : back).map(v => v * rr(.94, 1.06)), 0, K.TENT, s); } }
  loft(c, .315, .56, profile2, (t, v) => v < -.3 ? [212, 204, 188] : t < .22 && v > .2 ? [104, 90, 74] : back, sp, { sway: () => 0 }); for (const q of [-1, 1]) { c.push(q * .062, .030, .262, q, .5, .1, 0, 0, 1, .0100, .0088, 214, 190, 132, 0, K.TENT, 0); c.push(q * .064, .033, .263, q, .5, .1, 0, 0, 1, .0062, .0054, 14, 14, 16, 0, K.TENT, 0); }
  strand(c, [[0, .012, -.22], [0, .014, -.42], [0, .010, -.64], [0, .008, -.86]], .0072, dk, K.BODY, .012); fin(c, [0, .016, -.215], [0, .016, -.265], [0, .050, -.255], [0, .046, -.285], [back, dk], sp * .8); return c;
}
const profile2 = t => { const w = [.030, .062, .074, .096, .106, .100, .080, .050, .022, .010], i = Math.min(8, t * 9 | 0), f = t * 9 - i, x = lerp(w[i], w[i + 1], f); return [x, x * (t < .25 ? .62 : .52), .006]; };
function pen(H) { // 海笔：一根肉杆，两边一片片叶子
  const c = new Cloud(1024), stem = [236, 150, 84], leaf = [226, 112, 44], edge = [255, 208, 158]; for (let y = -.03; y < H; y += .0075) { const f = Math.max(0, y / H), r = .0125 * (1 - .55 * f), n = 6; for (let i = 0; i < n; i++) { const a = (i + rnd() * .3) / n * 6.28, x = Math.cos(a), z = Math.sin(a), k = .72 + .34 * f; c.push(x * r, y, z * r, x, .1, z, 0, 1, 0, .0064, .0060, stem[0] * k, stem[1] * k, stem[2] * k, 0, K.TENT, f); } }
  for (let j = 0; j < 17; j++) { const f = j / 16, y = H * (.30 + .66 * f), l = .078 * Math.pow(Math.sin(Math.PI * (.12 + .80 * f)), .7); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let q = 0; q < 3; q++) { const a = (i + .5) / 6, r = l * (.18 + .82 * a), w = (q - 1) * .011 * Math.sin(a * 2.8), C = a > .8 ? edge : leaf, k = (.74 + .32 * a) * rr(.94, 1.06); c.push(s * r, y + r * .42 + w * .5, w + .010, s * .2, .55, .8, s, .42, 0, .0088, .0070, C[0] * k, C[1] * k, C[2] * k, 0, K.TENT, Math.min(1, (y + r * .42) / H)); } } return c;
}

export function* life(L) {
  const { add, all, mesh, soft, scene, U, POKE } = L, P = L.by, { star } = common(L);

  /* ---------- 比目鱼 ---------- */
  { const q = flatfish(), c = add('flounder', 'board', ...at(P.board, -.42, -.52), .13, { h: .02, k: 0, go: null, t: 0, yaw: 1.6, lift: -.004 }); c.m = soft(q.c); c.m.u.uWag.value = 0; c.A = q.A; c.B = q.B; c.root.add(c.m); c.dye = 1; }
  yield;
  /* ---------- 海笔，和旁边一只皮海星 ---------- */
  for (const [a, b, H] of [[-.10, -.18, .36], [.32, .22, .31], [-.45, .34, .33], [.05, .62, .27], [-.62, -.35, .28], [.55, -.42, .30], [-.25, -.72, .25]]) { const c = add('seapen', 'pens', ...at(P.pens, a, b), H * .36, { yaw: .785 + rr(-.35, .35), H, k: 0, shut: 0, p: 9, h: H * .55 }); c.m = soft(pen(H)); c.m.u.uWag.value = .002; const D = []; for (let i = 0; i < 18; i++) D.push([0, H * (i + .5) / 18, .014, [70, 255, 176]]); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const f = i / 8, l = .064 * Math.pow(Math.sin(Math.PI * (.12 + .80 * f)), .7); D.push([s * l, H * (.32 + .62 * f) + l * .42, .018, [120, 255, 190]]); } c.g = dots(mesh, D, .0125); c.D = D; c.root.add(c.m, c.g); yield; }
  star('pens', .30, -.12, .13, [186, 92, 72], [120, 132, 132]); star('board', .72, .62, .10, [196, 150, 96], [232, 206, 160]);
  yield;
  /* ---------- 鹰鳐，和跟着捡吃的小鱼 ---------- */
  { const c = add('batray', 'pit', ...XZ(PITS[0][0], PITS[0][1]), .34, { h: .06, st: 'dig', t: 14, f: 0, up: 0, yaw: 1.9 }); c.m = soft(ray()); c.m.u.uWag.value = 0; c.root.add(c.m); c.o = [c.x, c.z]; { const s = new Cloud(256); s.in(0, 0, 0).ball(.030, .016, .024, m([226, 214, 186], [190, 176, 146]), .007).out(); c.clam = G(); c.clam.add(mesh(s)); c.clam.visible = false; c.root.add(c.clam); } }
  school(L, 'pickers', 'pit', { cloud: fish({ L: .085, H: .0115, W: .0060, sp: .0058, col: (t, v) => (t * 12 | 0) % 3 === 0 && v > -.2 ? [96, 88, 70] : v > .2 ? [150, 140, 108] : [208, 200, 172], f: [[176, 164, 128], [140, 130, 102]] }), n: 8, u: PITS[0][0] + .2, v: PITS[0][1], ru: .3, rv: .4, y: .24, R: .34, sp: .9, more: { name: '捡吃的小鱼' } });
  yield;
  /* ---------- 豹纹鲨：两条，一前一后绕着整块沙地转 ---------- */
  const way = loop([[13.6, C + 1.2], [14.6, C + 3.9], [12.4, C + 5.2], [10.0, C + 4.6], [8.3, C + 2.6], [7.9, C - .2], [7.5, C - 3.0], [8.4, C - 5.0], [11.0, C - 4.3], [13.4, C - 4.7], [16.0, C - 4.7], [16.8, C - 2.0], [15.2, C - .4]]);
  for (const [s, k] of [[.04, 1], [.54, .86]]) { const c = add('leopard', 'flat', ...XZ(...way(s)), .36, { far: 1, wide: 13, s, h: 0, fast: 0, k, off: 0, roll: 0 }); c.m = soft(shark()); c.m.u.uWag.value = 0; c.m.scale.setScalar(k); c.root.add(c.m); yield; }

  /* ---------- 行为 ---------- */
  const TH = YAW + BOARD.yaw, [bx, bz] = XZ(BOARD.u, BOARD.v), onBoard = (x, z) => { const a = x - bx, b = z - bz, X = a * Math.cos(TH) - b * Math.sin(TH), Z = a * Math.sin(TH) + b * Math.cos(TH); return Math.abs(X) < BOARD.s / 2 - .02 && Math.abs(Z) < BOARD.s / 2 - .02; };
  Object.assign(U, {
    flounder(c, E) {
      if (c.go) { c.t += E.dt / .62; const f = sm(0, 1, clamp(c.t)); c.x = lerp(c.from[0], c.go[0], f); c.z = lerp(c.from[1], c.go[1], f); c.yaw = turn(c.yaw, c.dir, damp(14, E.dt)); c.lift = lerp(c.lift, .070, damp(9, E.dt)); c.m.u.uBend.value.y = .055 * Math.sin(E.t * 24); if (c.t >= 1) { c.go = null; c.on = onBoard(c.x, c.z); if (!c.on) E.puff(c.x, c.y + .02, c.z, 14, 2, .12); } }
      else { c.lift = lerp(c.lift, c.on ? .038 : -.004, damp(5, E.dt)); c.m.u.uBend.value.y = lerp(c.m.u.uBend.value.y, .002 * Math.sin(E.t * 1.6), damp(6, E.dt)); const w = c.on ? 1 : 0; if (c.k !== w || c.dye) { c.k = w > c.k ? Math.min(1, c.k + E.dt / 4.2) : Math.max(0, c.k - E.dt / 2.6); if ((c.q = (c.q || 0) - E.dt) < 0 || c.k === w) { c.q = .07; const { A, B, k } = c; paint(c.m, i => { const s = clamp(k * 1.7 - (i * .618 % 1) * .7); return [0, 1, 2].map(j => lerp(A[i][j], B[i][j], s)); }); c.dye = c.k !== w; } if (c.k === 1) E.note('flounder'); } }
      L.sit(c, .6);
    },
    seapen(c, E) { const o = E.t < c.shut ? 1 : 0; c.p += E.dt; if (!o || c.p > .8 || E.night < .5) c.k = lerp(c.k, o, damp(o ? 3.2 : .7, E.dt)); const k = c.k; c.m.scale.set(1 - .45 * k, 1 - .90 * k, 1 - .45 * k); c.m.position.y = -.035 * k; c.m.u.uBend.value.set(.020 * Math.sin(E.t * .8 + c.x), 0, .024 * Math.sin(E.t * .6 + c.z * 2)); const w = c.p * 1.35, on = E.night > .4 && c.p < 2.2; if (on || c.g.visible) glow(c.g, i => { if (!on) return 0; const y = c.D[i][1] / c.H, a = w % 2 < 1 ? w % 1 : 1 - w % 1; return sm(.24, .05, Math.abs(y - a)) * (1 - c.p / 2.4) * 1.5; }); c.g.scale.copy(c.m.scale); c.g.position.copy(c.m.position); },
    batray(c, E) {
      c.t -= E.dt; const go = (s, t) => { c.st = s; c.t = t; c.T = t; }; let v, amp, hz, base = 0; if (c.st === 'dig') { c.up = lerp(c.up, .045, damp(2, E.dt)); amp = .055; hz = 5.2; base = -.02; if (c.t < 0) go('fly', 15); } else if (c.st === 'burst') { c.up = lerp(c.up, .11, damp(4, E.dt)); amp = .15; hz = 11; base = -.03; if (c.t < 0) { go('fly', 15); c.clam.visible = true; for (let i = 0; i < 4; i++) setTimeout(() => { E.splash(.34, 2300, .05); E.blip(190, .03, 120, .6); }, 300 + i * 260); E.note('batray'); } } else { const f = 1 - c.t / c.T; c.up = lerp(c.up, .10 + .55 * sm(0, .15, f) * sm(1, .80, f), damp(2.5, E.dt)); amp = .15; hz = 3.0; if (f > .35) c.clam.visible = false; if (c.t < 0) go('dig', any(16, 24)); }
      const ph = c.f += E.dt * hz, b = Math.sin(ph); if (c.st !== 'fly') { if (b < -.7 && !c.dn) { c.dn = 1; E.puff(c.x, height(c.x, c.z) + .04, c.z, c.st === 'burst' ? 34 : 6, 2, .40, [158, 146, 116]); if (c.st === 'burst') E.splash(.26, 520, .22); } if (b > 0) c.dn = 0; c.x = lerp(c.x, c.o[0], damp(1.5, E.dt)); c.z = lerp(c.z, c.o[1], damp(1.5, E.dt)); c.yaw += Math.sin(E.t * .2) * .06 * E.dt; }
      else { const f = 1 - c.t / c.T, a = f * 6.2832 * 1.0 - 1, R = 1.7 * Math.sin(Math.PI * f), x = c.o[0] + Math.cos(a) * R, z = c.o[1] + Math.sin(a) * R, dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) > .001) c.yaw = turn(c.yaw, Math.atan2(dx, dz), damp(3, E.dt)); c.x = x; c.z = z; }
      c.y = Math.min(height(c.x, c.z) + c.up, E.sea - .2); c.root.position.set(c.x, c.y + .02, c.z); c.root.rotation.set(0, c.yaw, 0); c.m.u.uBend.value.set(0, base + amp * b, 0); c.root.position.y -= b * amp * .25; c.clam.position.set(0, -.012, .32);
    },
    leopard(c, E) {
      const me = E.me, d = Math.hypot(me.x - c.x, me.z - c.z); c.fast = Math.max(0, c.fast - E.dt); if (d < 1.5 && me.still < .15 && !c.fast) c.fast = 1.6; const v = (.62 + (c.fast ? 1.1 * Math.min(1, c.fast) : 0)) / 34; c.s += v * E.dt; const [u, w] = way(c.s), [u2, w2] = way(c.s + .012), [x, z] = XZ(u, w), [x2, z2] = XZ(u2, w2); let px = x, pz = z; const e = Math.hypot(x - me.x, z - me.z), n = Math.max(0, 1.05 - e); c.off = lerp(c.off, n, damp(2, E.dt)); if (e > .01) { px += (x - me.x) / e * c.off; pz += (z - me.z) / e * c.off; }
      const yw = Math.atan2(x2 - x, z2 - z); c.yaw = turn(c.yaw, yw, damp(3, E.dt)); c.x = px; c.z = pz; c.y = lerp(c.y, Math.min(height(px, pz) + .26 * c.k, E.sea - .22), damp(2, E.dt)); const hz = c.fast ? 8 : 3.6, b = Math.sin(E.t * hz + c.k * 9); c.root.position.set(px, c.y, pz); c.root.rotation.set(0, c.yaw - b * .07, 0); c.m.u.uBend.value.x = b * .20; if (d < 2.0 && me.still > 1.2 && E.dive) E.see('leopard');
    }
  });
  Object.assign(POKE, {
    // 从哪边碰，它就往反方向窜；落点挨着棋盘，就停到棋盘上。赶了三次都没赶上去，第四次一定上去
    flounder(c, E) { if (c.go) return; const p = P.board; let dx = c.x - E.pt.x, dz = c.z - E.pt.z, l = Math.hypot(dx, dz); if (l < .008) { const a = any(0, 6.28); dx = Math.sin(a); dz = Math.cos(a); l = 1; } let x = c.x + dx / l * .62, z = c.z + dz / l * .62; const [u, v] = UV(x, z), q = Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv); if (q > .86) { [x, z] = XZ(p.u + (u - p.u) / q * .8, p.v + (v - p.v) / q * .8); if (Math.hypot(x - c.x, z - c.z) < .25) [x, z] = at(p, any(-.6, .6), any(-.6, .6)); } if (Math.hypot(x - bx, z - bz) < .42 || (!c.on && c.k === 0 && (c.tries = (c.tries || 0) + 1) > 3)) { c.tries = 0; x = bx + any(-.03, .03); z = bz + any(-.03, .03); } c.from = [c.x, c.z]; c.go = [x, z]; c.dir = Math.atan2(x - c.x, z - c.z); c.t = 0; if (!c.on) E.puff(c.x, c.y + .02, c.z, 16, 2, .12); c.on = 0; E.splash(.22, 800, .2); if (c.k === 0 && !c.told) { c.told = 1; E.say('一溜烟换了个地方，又把自己埋起来。从外边碰它，能把它往棋盘上赶。'); } },
    seapen(c, E) { c.shut = E.t + 6.5; if (c.k < .3) c.p = 0; E.blip(210, .30, 90, .6); if (E.night > .5) E.blip(880, .5, 1320, .25); else E.puff(c.x, c.y + .02, c.z, 6, 2, .03); E.note('seapen'); },
    batray(c, E) { if (c.st === 'fly') return E.say('它在绕圈。等它落回坑里。'); if (c.st === 'dig') { c.st = 'burst'; c.t = 1.9; c.T = 1.9; E.splash(.4, 380, .5); } },
    leopard(c, E) { c.fast = 2.2; E.splash(.3, 380, .4); E.say('它一甩尾巴，快快地游开了。停着不动，它自己会绕回来。'); },
    pickers(c, E) { c.sc = 1; }
  });
}
