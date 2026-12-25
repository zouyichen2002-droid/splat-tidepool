// 石拱湾的动物，和会响的石柱。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, pool, clamp, lerp } from '../coast.js';
import { V0, ZW } from '../grid.js';
import { AV, cellAt, topOf } from '../zones/arch.js';
import { common } from './common.js';
import { V, G, damp, turn, m, any, dist, strand, bird, anemone as flower } from './kit.js';

const C = V0 + ZW * 3.5;
export const notes = [
  ['column', '石柱', '六角水洼边，挨个敲一敲石柱', '一根一个音。连着敲下去，是一段旋律。', '岩浆冷下来会往里缩，就裂成了一根根柱子。2018 年，利物浦大学的人把玄武岩重新加热再冷却，发现它在 840 到 890 度时就裂开了。你敲出来的是《赫布里底》序曲的开头：1829 年，门德尔松去看长满石柱的芬格尔洞，那趟旅行的信里写下了它。'],
  ['cupcoral', '橙杯珊瑚', '海蚀洞的水池里，碰一下橙色的小花', '小花一朵朵缩回硬硬的杯子里。', '它是石珊瑚，一只住一个杯子，不连成一片。小宝宝不会游远，在石头上爬几天就住下。1981 年有人量过：平均离妈妈不到半米。'],
  ['katy', '黑石鳖', '浪头上的石柱，碰一下那块黑皮', '它往下一吸，边缘贴得一点缝也没有。', '黑皮是它的裙边，几乎把八片壳全盖住了，抓得牢，也经得起大浪。石鳖的牙齿外面包着磁铁矿，硬得能从石头上刮下藻来。'],
  ['palm', '海棕榈', '浪头上的石柱，按弯一棵，再松手', '整棵弯下去，又弹了起来。', '它只长在浪最凶的地方，因为它需要浪：浪把贻贝撕掉，空出来的石头才轮得到它。它只活一年，孢子顺着叶尖滴下来，落在一到三米之内，所以总是一小片一小片地长。'],
  ['cormorant', '鸬鹚', '石拱顶上那只黑鸟，点它一下', '翅膀抖了几下，又张开晾着，像挂了一件湿大衣。', '它羽毛的外圈吃水，贴身的里层不湿。羽毛吃了水，浮力就小，潜下去省力。晾翅膀到底是为了晒干，还是有别的用处，到现在还有人在争。']
];
// 《赫布里底》序曲开头，大提琴的第一、三、五小节（高一个八度）：同一个动机，一次比一次高
const TUNE = [369.99, 293.66, 277.18, 293.66, 246.94, 185.0, 440, 369.99, 329.63, 369.99, 293.66, 220, 554.37, 440, 415.3, 440, 369.99, 277.18];

// 涌浪一下一下撞进沟里的闷响，离石拱越近越响
export function sound(E, z) { const p = Math.floor((E.t * 1.05 + 1.2) / 6.2832); if (p === z.beat) return; z.beat = p; const k = clamp(1.3 - Math.abs(E.me.v - AV) / 8); if (k > .05) { E.splash(.9 * k, 95, 1.5); E.splash(.2 * k, 760, .9); } }

export function* life(L) {
  const { all, by, add, sit, find, far, mesh, soft, U, POKE } = L, { anemone, star, sculpin, limpet, barnacle, hermit, wet } = common(L);

  /* ---------- 海蚀洞 ---------- */
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .80 + .16 * (i % 3), [x, z] = find('cave', Math.cos(a) * r, Math.sin(a) * r, (d, n, y, X, Z) => d > .045 && n > .5 && far(all, .012)(X, Z)), R = rr(.022, .031), c = add('cupcoral', 'cave', x, z, R * 1.8, { shut: 0, R, g: i % 4 }); c.m = soft(flower(R, R * 1.15, i % 3 ? [214, 92, 38] : [196, 74, 40], [240, 138, 46], [252, 196, 104], [[9, .42, .95, .85], [12, .56, 1.05, .30]])); c.root.add(c.m); }
  yield; anemone('cave', -.15, -.30, .074); anemone('cave', .22, .28, .060); star('cave', -.45, .35, .125, [186, 84, 40], [232, 174, 118]); sculpin('cave', .1, -.05); sculpin('cave', .35, -.5); hermit('cave', -.1, .55, .022, 2);
  yield;

  /* ---------- 六角水洼：周围的柱子都能敲 ---------- */
  { const p = by.hex, seen = new Set(), L2 = []; for (let i = 0; i < 400 && L2.length < 11; i++) { const a = i * 2.39996, r = Math.sqrt(i / 400) * 1.15, c = cellAt(p.u + Math.cos(a) * r * p.ru, p.v + Math.sin(a) * r * p.rv); if (seen.has(c)) continue; seen.add(c); const [x, z] = XZ(c.u, c.v); if (pool(x, z) > -8) continue; L2.push(c); const o = add('column', 'hex', x, z, .15, { at: () => topOf(c), yaw: 0, name: '石柱　敲一敲', hit: 0, h: .01 }), k = new Cloud(256); for (let j = 0; j < 60; j++) { const t = Math.sqrt((j + .5) / 60), b = j * 2.39996; k.push(Math.cos(b) * t * .13, .004, Math.sin(b) * t * .13, 0, 1, 0, 1, 0, 0, .017, .017, 236, 222, 188, 0, K.GROUND); } o.g = G(); o.g.add(mesh(k)); o.g.visible = false; o.root.add(o.g); sit(o); } }
  sculpin('hex', .05, .1); for (const [a, b] of [[.75, -.6], [-.8, .5], [.6, .85], [-.5, -.85]]) limpet('hex', a, b); for (const [a, b] of [[.1, .05], [-.15, .3], [.3, -.1]]) barnacle('hex', a, b); anemone('hex', -.05, -.05, .050);
  yield;

  /* ---------- 浪头上的石柱 ---------- */
  { const dry = (n, r) => (d, ny, y, x, z) => d < -1 && ny > n && y > -.25 && far(all, r)(x, z);
    for (const [a, b, s] of [[.05, -.55, 1], [-.35, .15, .85], [.42, .30, 1.05], [-.10, .78, .9], [.55, -.15, .8]]) { const c = add('katy', 'surf', ...find('surf', a, b, dry(.97, .05)), .08, { hold: 0, ph: rr(0, 6), yaw: rr(0, 6) }), k = new Cloud(2048); k.ball(.046 * s, .020 * s, .078 * s, m([40, 37, 38], [26, 25, 28], { f: 34 }), .0062); for (let i = 0; i < 8; i++) { const z = (.052 - i * .0148) * s, w = .0125 * s * (i === 0 || i === 7 ? .7 : 1); for (let j = 0; j < 9; j++) { const u = (j % 3 - 1) * .7, v = ((j / 3 | 0) - 1) * .7; if (Math.abs(u) + Math.abs(v) > 1.1) continue; k.push(u * w, .0205 * s * Math.sqrt(Math.max(.1, 1 - (z / (.078 * s)) ** 2)) + .0008, z + v * .0062 * s, 0, 1, 0, 1, 0, 0, .0058, .0046, 176, 158, 128, 0, K.BODY); } } c.b = G(); c.b.add(mesh(k)); c.root.add(c.b); }
    yield; const spots = []; for (let i = 0; i < 13; i++) { const [a, b] = [[-.05, -.2], [.18, -.32], [.1, .02], [.62, .55], [.45, .72], [.7, .8], [.3, .95], [-.5, -.75], [-.32, -.9], [.85, -.55], [.95, -.35], [.75, -.75], [.05, .45]][i], s = rr(.8, 1.15), c = add('palm', 'surf', ...find('surf', a, b, dry(.95, .035)), .15, { h: .22 * s, bend: 0, vel: 0, bx: 1, bz: 0, ph: rr(0, 6), yaw: 0 }), k = new Cloud(2048), H = .27 * s; for (let j = 0; j < 26; j++) { const f = (j + .5) / 26, r = .0155 * (1 - f * .3); for (let q = 0; q < 6; q++) { const w = q / 6 * 6.283, d = rr(.88, 1.1); k.push(Math.cos(w) * r, f * H, Math.sin(w) * r, Math.cos(w), 0, Math.sin(w), 0, 1, 0, H / 26 * .62, r * .7, 128 * d, 112 * d, 50 * d, 0, K.TENT, Math.max(.01, f * .62)); } } for (let j = 0; j < 34; j++) { const w = j / 34 * 6.283 * 3 + rr(-.12, .12), l = rr(.15, .22) * s, up = rr(.35, 1.0), n = 13, dk = rr(.72, 1.08); for (let q = 0; q < n; q++) { const f = (q + .5) / n, x = l * f * (.82 - f * .18), y = H + l * (up * f - 1.65 * f * f), d = dk * (.70 + .42 * f), dx = .82 - .36 * f, dy = up - 3.3 * f, dl = Math.hypot(dx, dy); k.push(Math.cos(w) * x, y, Math.sin(w) * x, Math.cos(w) * -dy / dl, dx / dl, Math.sin(w) * -dy / dl, Math.cos(w) * dx / dl, dy / dl, Math.sin(w) * dx / dl, l / n * dl * 1.05, .0098 * (1 - f * f * .55), 132 * d, 112 * d, 42 * d, 0, K.TENT, .62 + f * .38); } } for (let j = 0; j < 14; j++) { const w = j * 2.4; strand(k, [[0, .004, 0], [Math.cos(w) * .035, -.006, Math.sin(w) * .035]], .0052, [104, 88, 44]); } c.m = soft(k); c.m.u.uWag.value = .006; c.root.add(c.m); if (i % 5 === 4) yield; } }
  star('surf', -.55, .5, .15, [92, 46, 96], [196, 156, 178], (d, n) => n > .9); star('surf', .3, -.85, .13, [186, 86, 40], [232, 176, 118], (d, n) => n > .9); limpet('surf', -.7, -.2); limpet('surf', -.75, .8);
  yield;

  /* ---------- 石拱顶上晾翅膀的鸬鹚 ---------- */
  for (const [u, v, yaw, s] of [[-1.35, AV + .55, .15, 1.25], [-1.75, AV - .35, -.35, 1.1]]) {
    const cl = cellAt(u, v), [x, z] = XZ(cl.u, cl.v), bk = [50, 55, 62], b2 = [80, 90, 94], b = bird(mesh, { k: s, lead: q => .20 * Math.sin(q * 3.1) - .16 * q * q, len: .40, w: .078, h: .075, leg: .06, tail: .13, tilt: 1.05, nk: [.17, .015], curve: .035, r: .030, bill: .065, hook: .35, sp: .0125, line: -2, back: bk, back2: b2, belly: bk, throat: [206, 132, 58], front: 1.2, billC: [168, 150, 120], eye: [40, 160, 140], legC: [30, 30, 32], span: .50, chord: .20, foot: 2.2, wing: (q, f) => f < .30 ? (noise(q * 30, f * 40, 3) > .5 ? [96, 104, 100] : [70, 78, 80]) : (q * 15) % 1 < .24 ? [84, 92, 98] : f > .9 ? [34, 37, 44] : [50, 55, 63] });
    const c = add('cormorant', 'surf', x, z, .30 * s, { far: 1, h: .26, wide: 13, yaw: .785 + yaw, b, k: 0, t: any(4, 9), open: s > 1.2 ? 1 : 0, shake: 0, at: () => topOf(cl) }); c.root.add(b.root); sit(c);
  }

  /* ---------- 行为 ---------- */
  let beat = 0, last = -99;
  Object.assign(U, {
    cupcoral(c, E) { const o = c.sub > .01 && E.t > c.shut ? 1 : 0, u = c.m.u; u.uOpen.value = lerp(u.uOpen.value, o, damp(o ? .8 : 8, E.dt)); u.uWag.value = .003; },
    column(c, E) { c.hit = Math.max(0, c.hit - E.dt * 2.6); c.g.visible = c.hit > .02; c.g.scale.setScalar(Math.max(.01, sm(0, .8, c.hit))); },
    katy(c, E) { c.hold = Math.max(0, c.hold - E.dt); if (E.sea > c.y - .05 && !c.hold) { c.yaw += Math.sin(E.t * .2 + c.ph) * .10 * E.dt; const x = c.x + Math.sin(c.yaw) * .006 * E.dt, z = c.z + Math.cos(c.yaw) * .006 * E.dt; if (Math.abs(height(x, z) - c.y) < .01) { c.x = x; c.z = z; sit(c); } } const k = c.hold > 0 ? 1 : 0; c.k = lerp(c.k || 0, k, damp(k ? 18 : 1.5, E.dt)); c.b.scale.set(1 + .07 * c.k, 1 - .32 * c.k, 1 + .05 * c.k); c.b.position.y = .004 - .004 * c.k; },
    // 海棕榈：一根弹簧。浪打过来推一把，手按下去也推一把
    palm(c, E) { const w = Math.sin(E.t * 1.05 + c.x * .8 + c.z * .5), push = E.sea > c.y - .12 ? Math.max(0, w) * (E.sea > c.y ? .55 : .3) : Math.max(0, Math.sin(E.t * .8 + c.ph)) * .05, d = dist(E.pt, c); if (c.hold > 0) { c.hold -= E.dt; c.bend = lerp(c.bend, .95, damp(14, E.dt)); c.vel = 0; } else { const T2 = push + (d < .16 && E.pt.v > .3 ? .4 : 0); c.vel += ((T2 - c.bend) * 70 - c.vel * 4.2) * E.dt; c.bend += c.vel * E.dt; } c.m.u.uBend.value.set(c.bx * c.bend * .34, -.20 * Math.max(0, c.bend), c.bz * c.bend * .34); },
    cormorant(c, E) { c.t -= E.dt; c.shake = Math.max(0, c.shake - E.dt); if (c.t < 0) { c.open = 1 - c.open; c.t = c.open ? any(14, 24) : any(5, 9); } c.k = lerp(c.k, c.open, damp(2.2, E.dt)); const s = sm(0, 1, c.k), f = Math.sin(E.t * 26) * .22 * sm(0, .4, c.shake) + Math.sin(E.t * 1.7 + c.x) * .03; c.b.wings.forEach((g, i) => { const q = i ? 1 : -1; g.visible = c.k > .05; g.scale.set(Math.max(.05, s), 1, lerp(.5, 1, s)); g.rotation.set(-1.80, q * -.22, q * (-.12 + f)); }); c.b.head.rotation.y = Math.sin(E.t * .5 + c.x * 3) * .8; c.b.head.rotation.x = .75 + (c.shake > 0 ? Math.sin(E.t * 30) * .2 : 0); c.b.body.rotation.y = c.shake > 0 ? Math.sin(E.t * 28) * .08 : 0; }
  });
  Object.assign(POKE, {
    cupcoral(c, E) { for (const o of all) if (o.type === 'cupcoral') { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < .5) o.shut = E.t + 4 + d * 2; } E.blip(520, .12, 360); E.note('cupcoral'); },
    column(c, E) { c.hit = 1; if (E.t - last > 6) beat = 0; last = E.t; const f = TUNE[beat++ % TUNE.length]; E.blip(f, .55); E.blip(f * 2.76, .10); if (beat === 1) E.say('咚。再敲敲别的。'); if (beat >= 6) E.note('column'); },
    katy(c, E) { c.hold = 6; E.blip(120, .08); E.note('katy'); },
    palm(c, E) { const d = Math.hypot(c.x - E.me.x, c.z - E.me.z) || 1; c.bx = (c.x - E.me.x) / d; c.bz = (c.z - E.me.z) / d; for (const o of all) if (o.type === 'palm' && Math.hypot(o.x - c.x, o.z - c.z) < .16) { o.hold = .5; o.bx = c.bx; o.bz = c.bz; } E.splash(.14, 1800, .2); E.note('palm'); },
    cormorant(c, E) { c.shake = 1.5; c.open = 1; c.t = 16; E.splash(.2, 2200, .3); E.blip(150, .2, 120); E.note('cormorant'); }
  });
}
