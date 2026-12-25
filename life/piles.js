// 桥桩下的动物：绕着桩子转的海鲫、会滋水的海鞘、夜里哼歌的蟾鱼、住在酒瓶里的章鱼。旧车的驾驶座上也有一位。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, profile, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { CAR, POSTS, SLAB } from '../zones/piles.js';
import { PV } from '../zones/pier.js';
import { YAW } from '../props.js';
import { V, G, damp, m, any, dist, snail } from './kit.js';
import { common } from './common.js';
import { at, loft, fin, fish, school, spine, paint, dots, glow } from './swim.js';

const C = V0 + ZW * 4.5;
export const notes = [
  ['shiner', '海鲫', '桥桩下，游进那群银色的小鱼里，或者伸手划一下', '哗地散开，绕过你，又在你身后合上了。', '它不下卵，直接生小鱼，一窝十来条。有人给二十七窝小鱼做过亲子鉴定：一窝平均有四五个爸爸，最多的一窝有八个。'],
  ['squirt', '海鞘', '长满东西的桩子，捏一下桩子上那些软软的小瓶子', '滋——两股水从上面的小口里喷出来，它缩成了一团。', '它小时候像只蝌蚪，会游，背上有一根脊索，算起来是我们的远亲。找到落脚的地方就一头粘上去，尾巴收掉，一百七十七个神经细胞大半拆了重装，改成一副只管坐着喝水的身子。'],
  ['toad', '蟾鱼', '桥桩下的石板底下，夜里听见嗡嗡声的时候，碰它一下', '嗡嗡声停了，它身上亮起一排排小点。手拿开，它又哼了起来。', '雄鱼在夜里哼着歌等母鱼来，一声能拖一个小时。加州索萨利托的船屋住户被吵得睡不着，怀疑过发电机，怀疑过军方做试验。1985 年有人往水底下了一网，捞上来的就是它。'],
  ['bottle', '红章鱼', '车边的酒瓶，碰一下颜色最深的那只瓶子', '瓶口伸出几条胳膊，把小石头一块块拖过来，把门堵上了。', '2011 年有人给它们摆出各种瓶子：它最想回自己原来那只，不然就挑深色的、看不透的。到了夜里，它会拖些碎壳碎石过来，盖住瓶口。']
];

/* ---------- 模型 ---------- */
function squirt(R, H, C1, C2, rim) { // 海鞘：一只软瓶子，顶上一个口进水，旁边一个口出水
  const c = new Cloud(1024), T = K.TENT, sp = .0070, r = profile([[0, .80], [.12, .92], [.45, 1], [.75, .82], [.92, .50], [1, .40]]); for (let y = sp / 2; y < H; y += sp) { const f = y / H, q = R * r(f), n = Math.max(6, Math.round(6.283 * q / sp)); for (let i = 0; i < n; i++) { const a = (i + rnd() * .4) / n * 6.283, x = Math.cos(a), z = Math.sin(a), st = Math.round(a / 6.283 * 9 + noise(f * 3, i, 2) * .5) % 3 === 0, k = (.74 + .34 * f) * rr(.94, 1.06), C = st ? C2 : C1; c.push(x * q, y, z * q, x, .25 * (f - .5), z, 0, 1, 0, sp * 1.12, sp * 1.08, C[0] * k, C[1] * k, C[2] * k, 0, T, 0); } }
  const tube = (x0, y0, dx, dy, l, w) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, t = (j + .5) / 4, X = Math.cos(a), Z = Math.sin(a), q = w * (1 - .15 * t), end = j === 3, C = end ? rim : C1, k = end ? 1.05 : .95; c.push(x0 + dx * l * t + X * q * dy, y0 + dy * l * t - X * q * dx, Z * q, X * dy, .4 - X * dx, Z, dx, dy, 0, l / 4 * .95, sp * .86, C[0] * k, C[1] * k, C[2] * k, 0, T, .35 + .4 * t); } for (let i = 0; i < 4; i++) c.push(x0 + dx * l * .92 + rr(-.3, .3) * w, y0 + dy * l * .92, rr(-.3, .3) * w, dx, dy, .1, dy, -dx, 0, w * .5, w * .5, 58, 48, 42, 0, T, .7); }; tube(0, H * .96, 0, 1, H * .16, R * .40); tube(R * .62, H * .70, .82, .57, H * .20, R * .32); return c;
}
function toad() { // 蟾鱼：大扁头，嘴一直咧到腮，尾巴细细的
  const c = new Cloud(4096), sp = .0078, L = .30, w = profile([[0, .030], [.08, .058], [.22, .064], [.40, .044], [.70, .019], [1, .005]]), h = profile([[0, .020], [.08, .034], [.22, .042], [.40, .036], [.70, .018], [1, .006]]), a = [138, 108, 100], b = [94, 70, 76], pl = [214, 188, 138], Z = t => L * .32 - t * L;
  const lip = x => .06 - .50 * x * x, hd = (x, y, q = 1.03) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return [x * .068 * q, .039 + y * .041 * q, .042 + z * .058 * q, x, y, z]; };
  c.in(0, .039, .042).ball(.068, .041, .058, 0, .0066, (x, y, z) => { const n = noise(x * 5 + 3, y * 5, z * 5), d = y - lip(x), o = { k: K.TENT, grain: .08 }; return z > .05 && Math.abs(d) < .085 ? m([44, 28, 36], undefined, o) : z > 0 && Math.abs(d) < .20 ? m([198, 150, 122], undefined, o) : d < 0 && z > -.2 ? m(n > .56 ? [186, 152, 116] : pl, undefined, o) : m(n > .56 ? b : a, undefined, o); }).out(); for (let i = -4; i < 5; i++) { const x = i * .165, p = hd(x, lip(x) + .035); c.push(...p, 1, 0, 0, .0044, .0036, 246, 238, 216, 0, K.TENT, 0); }
  loft(c, L * .32, L, t => [w(t), h(t), .034], (t, v, x) => { const n = noise(t * 11, v * 2 + 3, x * 2); return t < .22 ? null : v < -.35 ? pl : (t > .3 && Math.sin(t * 38) > .5) || n > .57 ? b : a; }, sp, { sway: t => clamp((t - .35) / .65), fat: 1.02 });
  for (const s of [-1, 1]) { c.in(s * .028, .076, .062).ball(.0140, .0125, .0140, m([232, 202, 126], [206, 170, 98], { k: K.TENT }), .0056).out(); c.push(s * .030, .0845, .0705, s * .25, .7, .65, 1, 0, 0, .0074, .0066, 18, 14, 22, 0, K.TENT, 0);
    fin(c, [s * .050, .026, Z(.27)], [s * .046, .030, Z(.36)], [s * .128, .010, Z(.30)], [s * .118, .010, Z(.50)], [[176, 138, 118], [118, 86, 86]], sp, { ny: 1 }); }
  for (let i = 0; i < 9; i++) { const t = .36 + i * .068, u = t + .068, y = q => .034 + h(q) * .95; fin(c, [0, y(t), Z(t)], [0, y(u), Z(u)], [0, y(t) + .018, Z(t) - .010], [0, y(u) + .018, Z(u) - .010], [b, a], sp, { sway: q => clamp((lerp(t, u, q) - .35) / .65) }); } return c;
}
const BOT = [[0, .044], [.015, .056], [.62, .056], [.70, .048], [.78, .026], [.96, .022], [1, .025]];
function bottle(col, k = 1, open = 0) { // 横躺的瓶子，瓶口朝 +z。朝上的那面只画几道反光，里面的东西就看得见
  const c = new Cloud(4096), L = .40, sp = .0082, r = profile(BOT), dk = col.map(v => v * .55), hi = col.map(v => Math.min(255, v * .5 + 150)); for (let z = 0; z < L; z += sp) { const t = z / L, R = r(t), n = Math.round(6.283 * R / sp), nz = (r(Math.max(0, t - .03)) - r(Math.min(1, t + .03))) / (.06 * L); for (let i = 0; i < n; i++) { const a = (i + rnd() * .3) / n * 6.283, x = Math.cos(a), y = Math.sin(a), win = open && t > .06 && t < .97 && y > .05, line = win && (Math.abs(a - 2.05) < .085 || (Math.abs(a - 1.15) < .05 && t < .6)); if (win && !line && Math.abs(x) < .80) continue; const C = line || t > .965 ? hi : y < 0 ? dk : col, q = rr(.93, 1.07) * (.84 + .2 * y); c.push(x * R, R * .86 + y * R, z - L * .5, x, y, clamp(nz, -1.5, 1.5), 0, 0, 1, sp * .92, sp * .92, C[0] * q, C[1] * q, C[2] * q, 0, K.BODY, 0); if (open && y < -.1) c.push(x * R * .93, R * .86 + y * R * .93, z - L * .5, -x, -y, 0, 0, 0, 1, sp * .92, sp * .92, C[0] * .9, C[1] * .9, C[2] * .9, 0, K.BODY, 0); } }
  for (let i = 0; i < 60; i++) { const q = Math.sqrt(i / 60) * .046, a = i * 2.4; c.push(Math.cos(a) * q, .050 + Math.sin(a) * q, -L * .5, 0, 0, -1, 1, 0, 0, .009, .009, ...dk, 0, K.BODY, 0); } return c;
}
function octo() { // 瓶子里的那一团：身子、两只眼睛
  const c = new Cloud(2048), sp = .0074, A = [222, 92, 52], B = [176, 60, 44], P = [246, 176, 130], M = (x, y, z) => { const n = noise(x * 5 + 2, y * 5, z * 5); return m(n > .62 ? P : n < .42 ? B : A); }; c.in(0, .050, -.075).ball(.044, .040, .062, 0, sp, M).out(); c.in(0, .050, .020).ball(.041, .038, .046, 0, sp, M).out(); c.in(0, .048, .085).ball(.030, .028, .044, 0, sp, M).out(); c.in(0, .046, .135).ball(.020, .018, .034, 0, sp, M).out();
  for (const s of [-1, 1]) { c.in(s * .021, .082, .040).ball(.0120, .0100, .0130, m([250, 206, 150]), .0055).out(); c.push(s * .021, .0935, .041, 0, 1, .2, 1, 0, 0, .0072, .0034, 20, 14, 18, 0, K.BODY, 0); } return c;
}
const arm = () => { const c = new Cloud(256), n = 34; for (let i = 0; i < n; i++) { const f = (i + .5) / n, r = .0098 * (1 - .72 * f), z = f; for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i * .5, x = Math.cos(a), y = Math.sin(a), C = y < -.4 ? [250, 206, 172] : (i % 4 ? [218, 88, 50] : [180, 62, 44]); c.push(x * r, y * r + .010 + .030 * Math.sin(f * 3.1), z, x, y, 0, 0, 0, 1, .0125, r * .9 + .001, C[0], C[1], C[2], 0, K.TENT, f); } } return c; };

// 夜里那一声长长的「嗡」。离得越近越响；几个音叠在一起，像一台老冰箱
const hum = (E, v) => { if (v < .02) return; for (const [f, k] of [[95, .48], [95.8, .40], [190, .26], [285, .12]]) E.blip(f, 1.15, f * .998, Math.min(.49, k * v)); };

export function* life(L) {
  const { add, all, mesh, soft, U, POKE } = L, P = L.by, { star, flower, anemone } = common(L);

  /* ---------- 桩子上长的 ---------- */
  const p0 = POSTS.find(p => p.i === 3 && p.q === 1), [px, pz] = XZ(p0.u, p0.v), PALE = [[186, 200, 136], [226, 234, 182], [255, 208, 62]], PEACH = [[222, 84, 48], [246, 142, 86], [255, 196, 120]], W = [[214, 206, 186], [244, 238, 222]], O = [[196, 120, 66], [236, 164, 96]];
  for (const [y, a, R, H, k] of [[-1.13, .10, .034, .125, 0], [-1.06, .85, .030, .110, 0], [-1.00, -.55, .036, .080, 1], [-.88, .35, .032, .120, 0], [-.80, -.30, .034, .075, 1], [-.78, 1.10, .028, .100, 0], [-.71, .72, .033, .072, 1], [-1.18, -.95, .030, .100, 0], [-.70, -.86, .028, .095, 0]]) { const c = L.side(add('squirt', 'post', px, pz, R * 1.9, { shut: 0, R, jet: 0 }), px, pz, .098, y, a, H, .62); c.m = soft(squirt(R, H, ...(k ? PEACH : PALE))); c.m.u.uWag.value = .0015; c.root.add(c.m); c.H = H; }
  yield;
  for (const [i, q, y, a, R, H, C1] of [[3, 1, -.68, .02, .042, .11, W], [3, 1, -1.22, .62, .036, .085, O], [1, 1, -.70, .2, .060, .15, W], [1, 1, -.95, -.7, .052, .13, O], [1, -1, -.70, .5, .056, .14, W], [7, 1, -.85, .1, .058, .15, W], [2, -1, -.76, -.2, .060, .15, W], [2, -1, -1.0, .6, .050, .12, O], [4, -1, -.75, .3, .054, .13, W], [5, -1, -.80, .1, .056, .14, O], [5, -1, -.85, -.8, .050, .13, W], [6, 1, -.70, .4, .054, .13, W]]) { const p = POSTS.find(p => p.i === i && p.q === q); flower('post', ...XZ(p.u, p.v), .098, y, a, R, H, C1); yield; }
  star('post', .55, -.62, .15, [150, 60, 110], [226, 176, 206]); star('post', .10, .80, .13, [186, 86, 40], [232, 176, 118]);
  yield;
  /* ---------- 蟾鱼：石板底下 ---------- */
  { const [x, z] = XZ(SLAB.u + .37, SLAB.v - .02), c = add('toad', 'nest2', x, z, .11, { yaw: .785 + .46, h: .05, hush: 0, lit: 0, out: 0 }); c.m = soft(toad()); c.m.u.uWag.value = 0; c.b = G(); c.b.scale.setScalar(1.35); const D = []; for (const s of [-1, 1]) { for (let i = 0; i < 15; i++) { const t = .20 + i * .050; D.push([s * profile([[0, .060], [.4, .044], [.7, .021], [1, .008]])(t), .030, .30 * .32 - t * .30, [90, 255, 190]]); } for (let i = 0; i < 8; i++) { const x = s * (.06 + i * .115), z = Math.sqrt(1 - x * x) * .80; D.push([x * .071, .039 + (-.34 - .16 * (1 - x * x)) * .043, .042 + z * .064, [90, 255, 190]]); } for (let i = 0; i < 6; i++) { const q = .25 + i * .20; D.push([s * Math.sin(q) * .070, .039 + .43 * .043, .042 + Math.cos(q) * .056, [90, 255, 190]]); } } c.g = dots(mesh, D, .0050); c.b.add(c.m, c.g); c.root.add(c.b);
    const e = new Cloud(512); for (let i = 0; i < 130; i++) { const u = SLAB.u + rr(.18, .33), v = SLAB.v + rr(-.34, -.10) + (i % 2) * .30, [X, Z] = XZ(u, v), k = rr(.84, 1.06); e.push(X, height(X, Z) + .118 + rr(0, .010), Z, .6, -.2, .6, 0, 1, 0, .0105, .0105, 255 * k, 156 * k, 60 * k, 0, K.BODY, 0); } L.scene.add(c.extra = mesh(e)); c.extra.visible = false; }
  yield;
  /* ---------- 三只瓶子和一只章鱼 ---------- */
  for (const [a, b, yaw, col, home] of [[-.12, -.10, .42, [118, 66, 30], 1], [.52, .52, 2.3, [150, 196, 176], 0], [.40, -.62, -1.2, [96, 142, 84], 0]]) { const c = add(home ? 'bottle' : 'glass', 'bottle', ...at(P.bottle, a, b), .15, { yaw: .785 + yaw, h: .05, lift: -.012, name: home ? '深色的酒瓶' : '空酒瓶' }); c.g = mesh(bottle(col, 1, home)); c.root.add(c.g); if (!home) { c.root.rotateZ(rr(-.2, .2)); continue; } c.o = mesh(octo()); c.og = G(); c.og.add(c.o); c.root.add(c.og); const A = arm(); c.arms = Array.from({ length: 5 }, (_, i) => { const g = G(), q = soft(i ? A : A); q.u.uWag.value = 0; q.scale.set(1, 1, 1); g.position.set((i - 2) * .006, .040, .185); g.add(q); g.q = q; g.s = 0; c.root.add(g); return g; });
    c.st = 'in'; c.t = 0; c.i = 0; const st = new Cloud(256); c.pb = [[-.62, .20], [-.26, .30], [.02, .34], [.34, .29], [.70, .19]].map(([a, r], i) => { const s = new Cloud(256), R = [.024, .028, .026, .030, .023][i]; if (i === 1) { snail(s, .022, [206, 176, 140], [150, 104, 84]); } else s.ball(R, R * .66, R * .84, m([[152, 144, 134], 0, [190, 128, 134], [112, 112, 118], [176, 168, 150]][i], [[116, 108, 102], 0, [150, 96, 104], [86, 86, 94], [138, 130, 116]][i], { f: 20 }), .0082); const g = G(); g.add(mesh(s)); g.R = R; g.a = [Math.sin(a) * r, .185 + Math.cos(a) * r]; g.b = [[-.020, .232], [.020, .236], [0, .262], [-.022, .206], [.022, .210]][i]; g.y = [0, .002, .010, .030, .030][i]; g.k = 0; c.root.add(g); return g; }); }
  spine(L, 'ur', 'bottle', ...at(P.bottle, -.85, .75), .040);
  yield;
  /* ---------- 驾驶座上的那位 ---------- */
  { const [x, z] = XZ(CAR.u, CAR.v), c = add('driver', 'piles', x, z, .75, { far: 1, h: .75, name: '旧车　按一下喇叭', out: 0 }); c.y = height(x, z) + CAR.y; c.root.position.set(x, c.y, z); c.root.rotation.set(-.05, YAW + CAR.yaw, .07, 'YXZ'); c.f = G(); c.f.position.set(.20, 1.07, .24); c.f.rotation.y = Math.PI / 2; c.m = soft(fish({ L: .42, H: .085, W: .045, sp: .0135, fork: .15, top: .75, bot: .5, eye: [250, 206, 110], f: [[236, 126, 74], [186, 92, 62]], col: (t, v) => { const b = Math.sin(t * 24) > .2; return v < -.45 ? [240, 206, 170] : b ? [214, 92, 58] : [255, 176, 116]; } })); c.m.u.uWag.value = 0; c.f.add(c.m); c.root.add(c.f); }
  yield;
  const back = (c, E) => { if (c.hit && c.sc < .04) { c.hit = 0; E.note('shiner'); } };
  for (const [u, v, n, R] of [[11.3, PV + .1, 24, .62], [16.1, C + 2.4, 16, .55]]) school(L, 'shiner', 'piles', { cloud: fish({ L: .125, H: .027, W: .0100, sp: .0066, fork: .42, top: .55, bot: .6, col: (t, v) => v > .55 ? [126, 142, 132] : [.34, .50, .66].some(q => Math.abs(t - q) < .035) && v > -.5 ? [240, 204, 76] : v < -.5 ? [232, 236, 230] : [200, 212, 208], f: [[196, 204, 190], [160, 172, 162]] }), n, u, v, ru: .7, rv: 1.4, y: .75, R, sp: .8, tick: back, more: { name: '海鲫', far: 1 } });

  /* ---------- 行为 ---------- */
  const nap = 12;
  Object.assign(U, {
    squirt(c, E) { const o = E.t > c.shut ? 1 : 0, u = c.m.u; u.uOpen.value = lerp(u.uOpen.value, o, damp(o ? .7 : 9, E.dt)); const k = u.uOpen.value, b = 1 + .025 * Math.sin(E.t * 1.3 + c.R * 900); c.m.scale.set(lerp(1.22, b, k), lerp(.82, 1, k), lerp(1.22, b, k)); u.uBend.value.set(.005 * Math.sin(E.t * .7 + c.y * 9), 0, .005 * Math.cos(E.t * .6 + c.y * 7)); if (c.jet > 0) { c.jet -= E.dt; E.puff(c.x + c.n.x * .03, c.y + c.h + .025, c.z + c.n.z * .03, 1, 2, .012, [206, 226, 224]); } },
    toad(c, E) {
      const night = E.night > .6, d = Math.hypot(E.me.x - c.x, E.me.z - c.z), on = night && E.dive && E.t > c.hush; if (on && E.t > (c.next || 0)) { c.next = E.t + .85; hum(E, sm(7.5, 1.2, d)); if (d < 6 && !c.told) { c.told = 1; E.say('水里有个声音，嗡——，低低的，一直不停。', 5); } } c.on = lerp(c.on || 0, on ? 1 : 0, damp(2, E.dt)); c.lit = Math.max(0, c.lit - E.dt * .35); const near = dist(E.pt, c) < .22; c.out = lerp(c.out, near && !night ? -.35 : 0, damp(3, E.dt)); c.b.position.set(.0018 * Math.sin(E.t * 95) * c.on, 0, .10 * c.out); c.b.scale.set(1.35, 1.35 * (1 + .035 * Math.sin(E.t * (on ? 2.2 : 1.1))), 1.35); c.m.u.uBend.value.set(.010 * Math.sin(E.t * .8), 0, 0); L.sit(c, .8); glow(c.g, i => c.lit > 0 ? clamp(c.lit * 1.6) * (.6 + .4 * Math.sin(E.t * 9 - i * .5)) : 0);
    },
    glass() { },
    // 一条胳膊管一块石头：伸出去，拖回来，再伸下一条。都堵上以后歇一会儿，再推开
    bottle(c, E) {
      c.t += E.dt; const calm = c.st === 'in'; if (c.st === 'pull') { const q = c.t / .95; const g = c.pb[c.i]; if (q < .42) g.w = q / .42; else { g.w = 1; g.k = sm(.42, 1, q); } if (q >= 1) { E.blip(any(420, 620), .04, 300, .7); g.k = 1; g.w = .35; c.t = 0; if (++c.i > 4) { c.st = 'shut'; E.note('bottle'); } } } else if (c.st === 'shut') { if (c.t > nap) { c.st = 'open'; c.t = 0; E.puff(...c.root.localToWorld(V(0, .05, .26)).toArray(), 9, 2, .05); } } else if (c.st === 'open') { const f = Math.min(1, c.t / 1.3); c.pb.forEach(g => { g.k = 1 - sm(0, 1, f); g.w = 0; }); if (f >= 1) { c.st = 'in'; c.t = 0; } }
      c.pb.forEach((g, i) => { const k = g.k, x = lerp(g.a[0], g.b[0], k), z = lerp(g.a[1], g.b[1], k), W = c.root.localToWorld(V(x, 0, z)), gy = height(W.x, W.z) - c.root.position.y; g.position.set(x, lerp(gy + g.R * .34, .030 + g.y, sm(.5, 1, k)), z); g.rotation.set(k * 2.4, i + k * 2, 0); const A = c.arms[i], w = calm ? (i % 2 ? .10 + .05 * Math.sin(E.t * .6 + i) : .02) : g.w || 0; A.s = lerp(A.s, w, damp(10, E.dt)); const dx = x - A.position.x, dz = z - A.position.z, l = Math.hypot(dx, dz); A.visible = A.s > .03; A.rotation.y = Math.atan2(dx, dz); A.q.scale.set(1, 1, Math.max(.01, l * A.s)); A.q.u.uBend.value.set(.012 * Math.sin(E.t * 1.7 + i * 2), .006 * Math.sin(E.t * 2.1 + i), 0); });
      const b = 1 + .05 * Math.sin(E.t * 1.8); c.og.scale.set(b, b, 1); c.og.position.set(0, -.002, .012 * Math.sin(E.t * .5) - (c.st === 'shut' ? .02 : 0)); c.red = Math.max(0, (c.red || 0) - E.dt * .5); if (c.red > 0 || c.dy) { if ((c.pq = (c.pq || 0) - E.dt) < 0) { c.pq = .07; const r = c.red; paint(c.o, (i, r0, g0, b0) => [r0 * (1 - .30 * r), g0 * (1 - .62 * r), b0 * (1 - .50 * r)]); c.dy = r > 0; } }
    },
    ur() { },
    driver(c, E) { c.out = Math.max(0, c.out - E.dt); c.f.rotation.z = .05 * Math.sin(E.t * .7); c.f.position.y = 1.07 + .012 * Math.sin(E.t * .9) + .04 * sm(0, 1, c.out); c.m.u.uBend.value.x = .020 * Math.sin(E.t * (c.out ? 9 : 2.4)); }
  });
  Object.assign(POKE, {
    squirt(c, E) { c.shut = E.t + 4.5; c.jet = .34; E.splash(.34, 1500, .16); E.blip(520, .10, 260, .5); E.note('squirt'); },
    toad(c, E) { if (E.night > .6) { c.hush = E.t + 5; c.lit = 1; E.blip(120, .12, 80, .8); E.note('toad'); } else { E.blip(110, .10, 90, .5); E.say('它趴在石板底下，守着头顶那片金黄的卵。白天它不出声，夜里再来听。'); } },
    glass(c, E) { E.blip(1650, .16, 1600, .6); E.say('叮。空的。'); },
    bottle(c, E) { E.blip(980, .12, 940, .6); c.red = 1; if (c.st === 'in') { c.st = 'pull'; c.t = 0; c.i = 0; E.splash(.15, 900, .15); } else if (c.st === 'shut') E.say('门堵得严严实实。等一会儿，它自己会推开。'); },
    ur(c, E) { E.blip(1400, .02, 900, .5); E.say('海胆。它也躲在车的影子里。'); },
    driver(c, E) { c.out = 1.6; for (const f of [392, 494]) E.blip(f, .42, f, .9); E.say('嘟——。驾驶座上坐着一条平鲉，看样子开了很久了。'); },
    shiner(c, E) { c.sc = 1; c.hit = 1; }
  });
}
