// 退潮礁上的动物。
import { Cloud, K, rnd, rr, noise, sm } from '../splat.js';
import { XZ, height, normal, pool, boulder, clamp, lerp } from '../coast.js';
import { shell } from '../growth.js';
import { PITS } from '../zones/reef.js';
import { common } from './common.js';
import { V, G, damp, turn, m, anemone as flower, urchin, strand, crabParts } from './kit.js';

/* ---------- 手记：how 提示，a 看到的，s 背后的事（来源见 README） ---------- */
export const notes = [
  ['anemone', '巨绿海葵', '大池里，碰一下绿色的大花', '触手一缩，整朵花收成一个圆包。过了好几秒才敢再张开。', '指尖那点黏不是胶水，是许多微小的刺细胞同时射了出来。人的皮厚，只觉得粘；小鱼小虾碰上就走不掉了。'],
  ['clone', '群居海葵', '大池里，碰一下粉尖的小海葵', '一只缩起来，旁边的也跟着缩。两片中间空着一条，谁也不过去。', '每一片都是同一只海葵分裂出来的克隆。1973 年，弗朗西斯记录了两群相遇时的打斗。那条空地就是战线。'],
  ['star', '赭色海星', '碰一碰贻贝旁边的海星', '腕尖抬起来探了探，又牢牢贴回石头上。', '1963 年起，佩恩在马考湾把海星一只只拿走，那片石头上的物种从 15 种掉到 8 种，贻贝占了地盘。「关键种」这个词从这里来。真去海边别硬拽，会扯断它的管足。'],
  ['urchin', '紫海胆', '海胆坑里，把手指停在它旁边或点一下', '靠近手指的刺一起转了过来，对准你。', '一只海胆一个坑，大小刚好。2018 年，罗素他们把海胆养在石板上一年，石头真的被啃下去了：在砂岩上，不到五年就能挖出一个坑。'],
  ['hermit', '寄居蟹', '把空螺壳推给它，等它搬家', '它绕着壳量了量，一眨眼换了过去，旧壳留在原地。', '1986 年，社会学家蔡斯在长岛海边看见，一只寄居蟹换了大壳，旧壳会被小一号的接着住，像一串人家依次搬进更好的房子。这叫「空位链」。'],
  ['sculpin', '潮池杜父鱼', '手快一点伸过去，然后别动，等它', '它窜到另一头，贴着石头不动。安静下来以后，又游回原来那个位置。', '有人把它带到一百米外放掉，它自己回了家。还有的在别处关了半年，放回来仍然认得路。'],
  ['limpet', '帽贝', '碰一下石头上的小斗笠；涨潮后再来看', '壳猛地往下一沉，贴得严丝合缝。', '涨潮时它出门啃藻，退潮前爬回同一圈印子里。壳的边缘长成了那块石头的形状，换个地方就漏水。'],
  ['barnacle', '藤壶', '在水里找张开的小火山，把手停在上面', '影子一到，那把小扇子就缩了回去，小门关上。', '扇子是它的腿：头朝下粘在石头上，用腿捞饭吃。它看不出你是谁，只知道突然变暗了。达尔文研究了八年藤壶。'],
  ['mussel', '贻贝', '涨潮，让水没过贻贝壁，再碰一只', '壳本来开着一条缝，一碰就合上了。', '贻贝床的下边像画了一条线。佩恩捡走海星以后，五年里那条线往下移了 0.85 米。能长到多低，是海星说了算。'],
  ['goose', '鹅颈藤壶', '贻贝壁上，碰一簇白色的「鸟嘴」', '一截软脖子顶着几片白壳，一碰就往里缩。', '1188 年前后，威尔士的杰拉尔德写道，他亲眼看见小鸟胚胎挂在海边的木头上，长大就是黑雁。它其实是藤壶，跟虾蟹是亲戚。'],
  ['winkle', '滨螺', '浪花坑边上，碰一只小螺', '它缩进壳里，咕噜晃了一下。涨潮时，低处的会往上爬。', '它是海里的动物，待在水外面的时间却比水里还多，泡太久甚至会淹死。'],
  ['stone', '翻过来的石头', '石头滩上翻开一块，看完放回去', '石头落回原来的印子里，跑掉的小蟹又钻了回去。', '石头上面和下面住的动物完全不同，谁也不能换到对面去。美国的国家公园在告示里写：看完底下的动物，把石头照原样放回去。'],
  ['crab', '条纹岸蟹', '石头底下跑出来的，追上去点它', '它举起钳子对着你，横着退。', '它有一半以上的时间待在水外面，据记录最久能撑 70 个小时，再回水里把鳃弄湿。'],
  ['slug', '海蛞蝓', '大池里，两片小海葵中间有个橙白相间的', '背上的突起一下子全竖了起来。', '它吃水螅和海葵，却把没用过的刺细胞留下来，运到背上的突起里自己用。'],
  ['octopus', '红章鱼', '夜里，盯着大池靠岸那道石缝', '一团黑墨炸开。等水清了，它已经不见了。', '它一般夜里才出来找吃的，最喜欢小螃蟹和寄居蟹。墨不只是挡视线：你盯着那团黑影看的时候，它正往反方向走。']
];



export function* life(L) {
  const { all, by, add, sit, find, far, mesh, soft, local, step, U, POKE } = L, { anemone, star, hermit, empty, sculpin, limpet, barnacle, winkle } = common(L);

  for (const [p, a, b, R] of [['big', .10, -.42, .088], ['big', -.30, .02, .068], ['big', .34, .22, .078], ['big', .02, .60, .060], ['urchin', -.05, -.42, .066], ['stone', -.1, .55, .058]]) anemone(p, a, b, R);
  yield; // 两群克隆，中间留一条空地；海蛞蝓在空地上
  for (const [s, bb] of [[0, -.80], [1, -.42]]) for (let i = 0; i < 12; i++) { const a = -.52 + (i % 4) * .115 + rr(-.03, .03), b = bb + (i / 4 | 0) * .068 * (s ? 1 : -1) * .95 + rr(-.012, .012), [x, z] = XZ(by.big.u + a * by.big.ru, by.big.v + b * by.big.rv); if (pool(x, z) - height(x, z) < .05 || !far(all.filter(c => c.type === 'clone'), .012)(x, z) || !far(all.filter(c => c.type === 'anemone'), .02)(x, z)) continue; const c = add('clone', 'big', x, z, .045, { shut: 0, side: s }); c.R = .027; c.m = soft(flower(.027, .026, [126, 124, 88], s ? [150, 158, 112] : [128, 152, 118], s ? [226, 120, 158] : [204, 130, 196], [[9, .36, 1.0, .95], [13, .55, 1.1, .35]])); c.root.add(c.m); }
  { const c = add('slug', 'big', ...XZ(by.big.u - .36 * by.big.ru, by.big.v - .61 * by.big.rv), .06, { up: 0 }), b = new Cloud(1024), e = new Cloud(1024); for (let i = 0; i < 16; i++) { const f = i / 15, w = .0095 * Math.sin(Math.PI * (.12 + f * .82)); b.in(0, w * .8, .036 - f * .078).ball(w, w * .8, .006, m([222, 214, 204], [206, 200, 204]), .0052); b.out(); b.push(0, w * 1.65, .036 - f * .078, 0, 1, 0, 0, 0, 1, .0042, .0024, 240, 122, 40, 0, K.BODY); } for (const q of [-1, 1]) { strand(b, [[q * .004, .010, .036], [q * .016, .016, .058]], .0026, [232, 226, 220]); strand(b, [[q * .003, .014, .026], [q * .006, .030, .030]], .0028, [236, 140, 60]); }
    for (let i = 0; i < 46; i++) { const f = rr(.18, .92), q = i % 2 ? 1 : -1, z = .036 - f * .078, l = rr(.016, .026), a = rr(.5, 1.15); for (let j = 0; j < 4; j++) { const s = (j + .5) / 4; e.push(q * (.005 + Math.cos(a) * l * s), .010 + Math.sin(a) * l * s, z - l * s * .25, q * .5, .8, 0, q * Math.cos(a), Math.sin(a), 0, l / 4 * .8, .0032, ...(j === 3 ? [250, 246, 236] : j === 2 ? [246, 150, 52] : [170, 82, 38]), 0, K.TENT, s); } } c.m = soft(e); c.root.add(mesh(b), c.m); }
  yield; for (const [p, a, b, l, C, D] of [['mussel', .42, -.40, .175, [92, 46, 96], [196, 156, 178]], ['mussel', .62, .42, .160, [186, 86, 40], [232, 176, 118]], ['big', .52, -.12, .140, [186, 84, 40], [232, 174, 118]], ['urchin', .30, .52, .135, [88, 46, 98], [190, 150, 178]]]) star(p, a, b, l, C, D);
  yield; // 紫海胆，一只一个坑
  PITS.forEach(([x, z], i) => { const c = add('urchin', 'urchin', x, z, .105, { b: V() }); c.lift = -.012; sit(c, .6); c.m = soft(urchin([.050, .046, .054, .044, .050, .042, .048][i])); c.m.u.uWag.value = .004; c.root.add(c.m); });
  yield; for (const a of [['big', .30, -.70, .026, 0], ['big', -.12, .34, .021, 1], ['stone', .15, -.25, .021, 1], ['urchin', -.35, -.10, .020, 2]]) hermit(...a); for (const a of [['big', .16, -.73, .031, 2], ['big', .26, .46, .028, 3], ['stone', .3, .1, .027, 3]]) empty(...a);
  yield; for (const a of [['big', .28, .02], ['big', -.02, -.18], ['urchin', .12, .12], ['stone', .0, .15]]) sculpin(...a); for (const a of [['splash', 1.45, -.5], ['splash', 1.6, .35], ['big', -1.12, -.35], ['big', -1.1, .28], ['stone', -1.15, .1], ['mussel', -.9, .9]]) limpet(...a);
  yield; for (const a of [['splash', .55, -.55], ['splash', .62, -.38], ['splash', .5, .1], ['splash', .66, .22], ['splash', .45, .55], ['big', .72, .45], ['big', .78, .55], ['big', .74, -.62]]) barnacle(...a);
  yield; // 会开合的贻贝
  for (const [a, b] of [[.12, -.35], [.30, .10], [.38, -.16], [.10, .42], [.34, .34]]) { const [x, z] = XZ(by.mussel.u + a, by.mussel.v + b), c = add('mussel', 'mussel', x, z, .06, { shut: 0, k: 0, lift: .034 }), L = .078, A = new Cloud(1024), B = new Cloud(1024), M = new Cloud(256); shell(A, L, 1, .007, K.BODY); shell(B, L, -1, .007, K.BODY); for (let i = 0; i < 16; i++) { const t = .3 + i / 16 * .66, w = Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .7) * L * .22; for (const q of [-1, 1]) M.push(q * w, 0, (t - .5) * L, q, 0, 0, 0, 0, 1, .0042, .0036, 226, 146, 84, 0, K.BODY); } c.a = G(); c.b = G(); for (const [g, k] of [[c.a, A], [c.b, B]]) { g.position.z = -L / 2; const n = mesh(k); n.position.z = L / 2; g.add(n); } const tilt = G(); tilt.rotation.set(-1.0, 0, rr(-.4, .4)); tilt.add(c.a, c.b, mesh(M)); c.root.add(tilt); }
  yield; // 鹅颈藤壶
  for (const [a, b] of [[.25, -.80], [.40, .02], [.10, .55]]) { const c = add('goose', 'mussel', ...XZ(by.mussel.u + a * by.mussel.ru, by.mussel.v + b * by.mussel.rv), .085, { k: 1, shut: 0 }), g = new Cloud(2048); for (let i = 0; i < 15; i++) { const an = rr(0, 6.28), r = Math.sqrt(rnd()) * .042, l = rr(.030, .060), dx = Math.cos(an) * (.25 + r * 9), dz = Math.sin(an) * (.25 + r * 9), x = Math.cos(an) * r, z = Math.sin(an) * r, tx = x + dx * l * .7, tz = z + dz * l * .7; g.seg([x, 0, z], [tx, l, tz], .0072, .0085, m([96, 66, 56], [70, 48, 46]), .0055, true); g.in(tx, l - .003, tz, an, .55); for (let j = 0; j < 5; j++) for (const s of [-1, 1]) for (const w of [-1, 1]) g.push(w * .0045 * (1 - j * .16), .003 + j * .0046, s * .0042 * (1 - j * .18), w * .4, .3, s * .85, 0, 1, 0, .0036, .0046, 226 - j * 6, 222 - j * 6, 210 - j * 6, 0, K.BODY); g.out(); } c.g = G(); c.g.add(mesh(g)); c.root.add(c.g); }
  yield; for (let i = 0; i < 13; i++) { const a = rr(-2.6, 2.6); winkle('splash', Math.cos(a) * 1.25, Math.sin(a) * 1.2); }
  yield; // 石头和底下的岸蟹
  const stones = [[.05, -.55, .17, 71], [.25, -.02, .145, 77], [-.12, .22, .13, 83]].map(([a, b, R, sd]) => { const c = add('stone', 'stone', ...find('stone', a, b, (d, ny, y, x, z) => d > .05 && ny > .88 && far(all.filter(c => c.type === 'stone' || c.type === 'anemone'), .13)(x, z)), R * .95, { k: 0, to: 0, name: '石头' }), s = new Cloud(4096); boulder(s, 0, 0, 0, R, R * .5, R * .82, .0125, sd, (x, y, z) => { const n = noise(x * 3 + sd, y * 3, z * 3); return y < -.12 ? n > .62 ? [222, 116, 60] : n > .5 ? [214, 204, 186] : n < .34 ? [122, 52, 66] : [92, 82, 74] : n > .60 ? [186, 104, 120] : n > .42 ? [104, 96, 84] : [82, 88, 60]; }); c.R = R; c.body = G(); c.body.position.y = R * .30; c.body.add(mesh(s)); c.root.add(c.body); c.home = [c.x, c.z]; const o = XZ(1, 0), q = height(c.x + o[0] * R * 1.4, c.z + o[1] * R * 1.4); c.d = [o[0] * R * 1.5, o[1] * R * 1.5]; return c; });
  stones.forEach((s, i) => { const c = add('crab', 'stone', s.x, s.z, .07, { st: s, away: null, run: 0, hold: 0, up: 0, ph: 0, seen: 0 }), [b, l0, l1] = crabParts(1.12, [96, 128, 84], [44, 62, 54], [156, 66, 74]); c.legs = [mesh(l0), mesh(l1)]; c.root.add(mesh(b), ...c.legs); c.home = [s.x, s.z]; const n = stones[(i + 1) % 3]; c.away = [n.x + (s.x - n.x) * .5, n.z + (s.z - n.z) * .5]; });
  yield; // 红章鱼：白天在石缝里
  { const p = by.big, A = XZ(p.u - .86, p.v + .86), B = XZ(p.u - .42, p.v + .72), c = add('octopus', 'big', ...A, .13, { out: 0, scare: 0, A, B, name: '石缝' }), b = new Cloud(2048), e = new Cloud(4096), r1 = [168, 70, 50], r2 = [118, 46, 40]; b.in(0, .062, -.055, 0, -.5).ball(.044, .038, .056, m(r1, r2, { f: 22 }), .0072).out(); b.in(0, .048, .004).ball(.030, .026, .028, m(r1, r2, { f: 22 }), .0072).out(); for (const q of [-1, 1]) { b.in(q * .020, .072, .008).ball(.0095, .0095, .0095, m([206, 150, 92]), .005).out(); b.push(q * .023, .076, .017, q * .4, .4, .8, 1, 0, 0, .0062, .0026, 14, 10, 10, 0, K.BODY); }
    for (let i = 0; i < 8; i++) { let a = i / 8 * 6.283 + .3, x = Math.cos(a) * .018, z = Math.sin(a) * .018 + .004, L = rr(.15, .20), S = 26, tw = rr(-2.4, 2.4); for (let j = 0; j < S; j++) { const s = (j + .5) / S; a += tw * s * .075; x += Math.cos(a) * L / S; z += Math.sin(a) * L / S; const w = .0165 * (1 - s * .82), y = .032 * (1 - s) * (1 - s) + w * .8; for (let k = 0; k < 4; k++) { const h = -.5 + k * 1.38, u = Math.cos(h), v = Math.sin(h), C = k === 0 || k === 3 ? [214, 158, 128] : (i + (j >> 2)) % 3 ? r1 : r2; e.push(x - Math.sin(a) * u * w, y + v * w, z + Math.cos(a) * u * w, -Math.sin(a) * u, v, Math.cos(a) * u, Math.cos(a), 0, Math.sin(a), L / S * .72, w * .8, C[0], C[1], C[2], 0, K.TENT, Math.max(.01, s)); } } } c.m = soft(e); c.m.u.uWag.value = .012; c.root.add(mesh(b), c.m); }


  /* ---------- 行为 ---------- */
  Object.assign(U, {
    urchin(c, E) { c.hold = Math.max(0, (c.hold || 0) - E.dt); const d = E.pt.on ? Math.hypot(E.pt.x - c.x, E.pt.z - c.z) : 9; let L = V(); if (d < .34) { L = local(c, (E.pt.x - c.x) / Math.max(d, .03), .35, (E.pt.z - c.z) / Math.max(d, .03)).multiplyScalar(.040); if (d < .24 && E.pt.on && (c.stay = (c.stay || 0) + E.dt) > .7) E.note('urchin'); } else c.stay = 0; if (c.hold > 0) L.y += .012; c.m.u.uBend.value.lerp(L, damp(5, E.dt)); },
    mussel(c, E) { const o = c.sub > .015 && E.t > c.shut ? 1 : 0; c.k = lerp(c.k, o, damp(o ? 1.2 : 14, E.dt)); c.a.rotation.x = -.13 * c.k; c.b.rotation.x = .13 * c.k; },
    goose(c, E) { const o = E.t > c.shut ? 1 : 0; c.k = lerp(c.k, o, damp(o ? 1.2 : 12, E.dt)); c.g.scale.set(1, .62 + .38 * c.k, 1); c.g.rotation.x = c.sub > 0 ? Math.sin(E.t * 1.1 + c.x) * .14 : 0; },
    stone(c, E) { const w = c.k; c.k = clamp(c.k + Math.sign(c.to - c.k) * E.dt * 1.5, 0, 1); if (w !== c.k) { const s = sm(0, 1, c.k), R = c.R; c.x = c.home[0] + c.d[0] * s; c.z = c.home[1] + c.d[1] * s; c.yaw = turn(c.yaw, Math.PI / 4, .2); sit(c, .3); c.body.rotation.x = s * Math.PI; c.body.position.y = R * .30 + Math.sin(s * Math.PI) * R * .8; if (c.k === c.to) { E.rip(c.x, c.z, 1.1); E.splash(.35); if (!c.to) E.note('stone'); } } c.name = c.to ? '石头　放回去' : '石头　翻开'; },
    crab(c, E) { const open = c.st.k > .35, to = open ? c.away : c.home; let mv = 0; c.hold = Math.max(0, c.hold - E.dt); if (!c.hold && (open ? (c.seen += E.dt) > .7 : (c.seen = 0, c.st.k < .5 || c.st.to === 0))) mv = step(c, to, open ? .30 : .42, E.dt, Math.PI / 2) ? 0 : 1; c.up = lerp(c.up, c.hold > 0 ? 1 : 0, damp(8, E.dt)); c.ph += mv * E.dt * 30; c.legs.forEach((l, i) => { l.position.y = mv * Math.max(0, Math.sin(c.ph + i * 3.14)) * .009; l.rotation.y = mv * Math.sin(c.ph + i * 3.14) * .2; }); sit(c, .4); c.root.rotateX(-.42 * c.up); c.hidden = !open && c.st.k < .3; },
    slug(c, E) { c.up = Math.max(0, c.up - E.dt * .4); const a = E.t * .05; c.x = c.x0 ??= c.x; c.z = c.z0 ??= c.z; c.x = c.x0 + Math.sin(a) * .035; c.z = c.z0 + Math.cos(a * 1.0) * .05; c.yaw = Math.atan2(Math.cos(a) * .035, -Math.sin(a) * .05); sit(c); c.m.u.uBend.value.set(0, sm(0, .5, c.up) * .012, 0); c.m.u.uWag.value = .0035 + c.up * .006; },
    octopus(c, E) { c.scare = Math.max(0, c.scare - E.dt); const o = E.night > .6 && !c.scare ? 1 : 0; c.out = lerp(c.out, o, damp(c.scare ? 5 : .45, E.dt)); const s = sm(0, 1, c.out); c.x = lerp(c.A[0], c.B[0], s) + Math.sin(E.t * .23) * .03 * s; c.z = lerp(c.A[1], c.B[1], s) + Math.cos(E.t * .19) * .03 * s; c.yaw = Math.PI / 4 + Math.sin(E.t * .3) * .3; c.lift = .004; sit(c, .6); c.root.scale.setScalar(.45 + .55 * s); c.name = c.out > .4 ? '红章鱼' : '石缝　黑漆漆的'; }
  });
 Object.assign(POKE, {
 clone(c, E) { for (const o of all) if (o.type === 'clone' && o.side === c.side) { const d = Math.hypot(o.x - c.x, o.z - c.z); setTimeout(() => { o.shut = E.now() + 4 + Math.random() * 2; }, d * 1800); } E.blip(360, .18, 200); E.note('clone'); },
 urchin(c, E) { c.hold = 1; E.blip(420, .06); E.note('urchin'); },
 mussel(c, E) { c.shut = E.t + 6; E.blip(200, .05); c.sub > .015 ? E.note('mussel') : E.say('关得死死的。没有水的时候，它一条缝都不开。'); },
 goose(c, E) { c.shut = E.t + 1.6; E.blip(260, .12, 160); E.note('goose'); }, 
 stone(c, E) { c.to = c.to ? 0 : 1; E.blip(110, .2, 80); if (c.to) E.say('底下是另一个世界。看完记得放回去。'); }, crab(c, E) { c.hold = 1.6; E.blip(880, .05); E.note('crab'); },
 slug(c, E) { c.up = 1.4; E.blip(520, .15, 640); E.note('slug'); },
 octopus(c, E) { if (c.out < .4) return E.say(E.night > .6 ? '里面有什么动了一下。' : '石缝里很黑。夜里再来看看。'); c.scare = 14; E.ink(c.x, c.z); E.splash(.4); E.note('octopus'); }
  });
  U.clone = U.anemone;
}
