// 不开浏览器，在 Node 里把整条海岸铺出来，然后检查：池子存得住水、动物待在该待的地方、路走得通、
// 每一条手记都做得到；什么都不碰的时候，一条也不该自己冒出来。
// 改了地形或动物以后跑一遍，能发现「池子漏水」「动物掉到水外面」「路断了」「这一条再也触发不了」。
// 动物的行为里有随机数，这里换成固定的一串，每次跑结果都一样；想换一串就 SEED=7 npm test。
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { ZONES, SPOTS, buildZone, height, pool, XZ, UV, LOW, HIGH } from '../coast.js';
import { route, foot, blocked, refuge } from '../walk.js';
import '../zones/index.js';
import { makeLife } from '../life/kit.js';

let bad = 0, seed = +process.env.SEED || 1; const check = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? '通过' : '失败', what, more); };
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* 画面的替身：只留下每一片的位置，不真的画 */
const mesh = c => { const m = new THREE.Mesh(new THREE.BufferGeometry()); for (const [k, s] of [['aPos', 3], ['aN', 4], ['aT', 4], ['aS', 4], ['aC', 4]]) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(c.n * s), s)); for (let i = 0; i < c.n; i++) m.geometry.attributes.aPos.setXYZ(i, c.f[i * 18], c.f[i * 18 + 1], c.f[i * 18 + 2]); return m; };
const soft = c => Object.assign(mesh(c), { u: { uOpen: { value: 1 }, uBend: { value: new THREE.Vector3() }, uWag: { value: 0 } } });

/* 到一块地去：人、手指、潮水和天色都由脚本来动 */
const DT = 1 / 30, nop = () => { };
function visit(z) {
  const life = makeLife({ scene: new THREE.Scene(), mesh, soft }, {}), got = new Set(), me = { x: 0, y: 0, z: 0, u: 0, v: 0, still: 0, focus: null }, pt = { on: false, x: 0, z: 0, v: 0 }; for (const _ of life.populate(z));
  const E = { t: 0, dt: DT, night: 0, sea: LOW, rising: 0, me, pt, foot, now: () => E.t, note: k => got.add(k), see: k => got.add(k), lvl: (x, y) => Math.max(pool(x, y), E.sea), rip: nop, say: nop, blip: nop, splash: nop, ink: nop };
  const S = {
    life, got, E, all: k => life.all.filter(c => c.type === k && !c.hidden),
    frame() { E.t += DT; me.still += DT; life.update(E, me.v); }, run(s) { for (let i = 0; i < s / DT; i++) S.frame(); },
    until(k, s) { for (let i = 0; i < s / DT && !got.has(k); i++) S.frame(); },
    stand(u, v) { [me.u, me.v] = [u, v]; [me.x, me.z] = XZ(u, v); me.y = foot(me.x, me.z); me.still = 0; me.focus = null; S.run(1); },
    crouch(id) { const p = SPOTS.find(p => p.id === id); S.stand(...p.stand); me.focus = p; S.run(1); },
    // 和页面里一样：蹲着只碰得到眼前这一处的，站着只碰得到远处的大家伙
    poke(c) { if (!c) throw '找不到它'; if (!(me.focus ? c.pid === me.focus.id || c.any : c.far)) throw '在这里碰不到它'; life.poke(c, E); S.run(.2); },
    point(x, y) { pt.v += ((pt.on ? Math.hypot(x - pt.x, y - pt.z) / DT : 0) - pt.v) * .35; pt.on = true; pt.x = x; pt.z = y; S.frame(); }, away() { pt.on = false; pt.v = 0; },
    stir(c, s, r) { for (let i = 0; i < s / DT; i++) S.point(c.x + Math.sin(i * .8) * r, c.z + Math.cos(i * .6) * r); S.away(); },
    not(k, why) { if (got.has(k)) throw why; }
  };
  S.stand(...z.start); S.run(3); return S;
}

/* 每一条怎么做出来。没写在这里的，就是走过去蹲下、碰一下 */
const DO = {
  heron(S) { S.stand(-3.2, -28.6); S.until('heron', 60); },
  ghost(S) { S.crouch('mud'); S.poke(S.all('ghost')[0]); S.run(3); },
  glow(S) { const step = n => { for (let i = 0; i < n; i++) { S.run(.3); S.E.wade = S.E.t + DT; S.frame(); } }; step(12); S.not('glow', '白天就亮了'); S.E.night = 1; step(12); },
  sander(S) { S.crouch('swash'); S.until('sander', 60); },
  hopper(S) { S.crouch('wrack'); S.poke(S.all('pile')[0]); },
  ripple(S) { S.crouch('runnel'); S.stir(S.all('ripple')[0], 4, .2); S.not('ripple', '还没长回来就记下了'); S.until('ripple', 30); },
  dollar(S) { S.crouch('runnel'); const L = S.all('dollar'); S.run(20); S.not('dollar', '水没动就竖起来了'); S.stir(L[L.length >> 1], 6, .2); },
  urchin(S) { S.crouch('urchin'); const c = S.all('urchin')[0]; for (let i = 0; i < 45; i++) S.point(c.x + .1, c.z); },
  hermit(S) { S.crouch('big'); S.poke(S.all('empty').find(c => c.pid === 'big')); S.until('hermit', 40); },
  sculpin(S) { S.crouch('big'); const c = S.all('sculpin').find(c => c.pid === 'big'); for (let i = 8; i >= 0; i--) S.point(c.x + i * .08, c.z); S.away(); S.not('sculpin', '还没游回来就记下了'); S.until('sculpin', 60); },
  barnacle(S) { const c = S.all('barnacle')[0]; S.crouch(c.pid); S.run(4); S.point(c.x, c.z); S.point(c.x, c.z); },
  mussel(S) { S.crouch('mussel'); const c = S.all('mussel')[0]; S.poke(c); S.not('mussel', '没有水的时候也张口了'); S.E.sea = HIGH; S.run(8); S.poke(c); },
  stone(S) { S.crouch('stone'); const c = S.all('stone').find(c => !c.to); S.poke(c); S.run(2); S.not('stone', '还没放回去就记下了'); S.poke(c); S.run(2); },
  crab(S) { S.crouch('stone'); for (const c of S.all('stone')) if (!c.to) { S.poke(c); S.run(1.5); } S.poke(S.all('crab')[0]); },
  octopus(S) { S.crouch('big'); const c = S.all('octopus')[0]; S.poke(c); S.not('octopus', '白天就出来了'); S.E.night = 1; S.run(15); S.poke(c); },
  column(S) { S.crouch('hex'); const L = S.all('column'); for (let i = 0; i < 5; i++) S.poke(L[i % L.length]); S.not('column', '才敲五下就记下了'); S.poke(L[5 % L.length]); },
  cormorant(S) { S.poke(S.all('cormorant')[0]); }, seal(S) { S.poke(S.all('seal')[0]); },
  worm(S) { S.crouch('stump'); S.run(4); const c = S.all('worm')[0]; S.point(c.x, c.z); S.point(c.x, c.z); },
  pot(S) { S.crouch('pot'); const c = S.all('pot')[0]; S.poke(c); S.run(4); S.poke(c); S.run(1.5); S.not('pot', '还没放回去就记下了'); S.poke(c); S.run(3); },
  crow(S) { S.stand(-3.2, 28.4); S.until('crow', 60); }
};
const simple = k => S => { const c = S.all(k)[0]; if (!c) throw '找不到它'; S.crouch(c.pid); S.poke(c); };

/* ---------- 开始 ---------- */
let n = 0; const t0 = performance.now(); for (const z of ZONES) { let w; const it = buildZone(z); for (let r; !(r = it.next()).done || (w = r.value, 0);); n += w.ground.n + w.hard.n + w.veg.n; z.ready = z.shown = true; }
console.log(`${ZONES.map(z => z.name).join('、')}，一共 ${(n / 1e4).toFixed(0)} 万片，铺了 ${((performance.now() - t0) / 1000).toFixed(1)} 秒`);

for (const p of SPOTS) if (p.dep) { const [x, z] = XZ(p.u, p.v), d = pool(x, z) - height(x, z); check(d > .08, `${p.name}存得住水`, `中间深 ${(d * 100).toFixed(0)} 厘米`); }

const WET = ['anemone', 'clone', 'urchin', 'slug', 'hermit', 'empty', 'sculpin', 'stone', 'jelly', 'eelgrass', 'pipe', 'melibe', 'dollar', 'moon', 'cupcoral', 'plumose'], DRY = ['limpet', 'winkle', 'mussel', 'goose', 'katy', 'palm', 'cormorant', 'crow', 'heron', 'ghost', 'gaper', 'pile'];
for (const z of ZONES) {
  const S = visit(z), out = S.life.all.filter(c => { const p = c.root.position, w = pool(c.x, c.z), g = height(c.x, c.z); return ![c.x, c.z, p.x, p.y, p.z].every(Number.isFinite) || (WET.includes(c.type) && w - g < .02) || (DRY.includes(c.type) && w - g > (c.type === 'heron' ? .5 : .02)); });
  check(!out.length, `${z.name}的 ${S.life.all.length} 只动物都在该在的地方`, out.map(c => `${c.type}@${c.pid}`).join(' '));
}

// 还没走到的地方，动物连同它们的零件都得藏好。visible 必须正好是 false：three.js 把 undefined 当成看得见
for (const z of ZONES) { z.shown = false; const S = visit(z), out = S.life.all.filter(c => c.root.visible !== false || (c.extra && c.extra.visible !== false)); z.shown = true; check(!out.length, `${z.name}还没走到的时候，什么都看不见`, [...new Set(out.map(c => c.type))].join(' ')); }

// 路：从落脚的地方走到每一处能蹲下的地方，再走到隔壁那块地，来回都要通
const walk = (a, b) => { let p = XZ(...a), end = XZ(...b); for (let k = 0; k < 3 && Math.hypot(p[0] - end[0], p[1] - end[1]) > .3; k++) for (const q of route(...p, ...end, LOW, .42)) p = q; return Math.hypot(p[0] - end[0], p[1] - end[1]); };
for (const z of ZONES) {
  const s = XZ(...z.start), far = z.spots.filter(p => walk(z.start, p.stand) > .3).map(p => p.name + '走不到'); if (blocked(...s, LOW)) far.push('落脚点站不住人'); if (blocked(...s, HIGH)) far.push('满潮时落脚点会淹'); if (!refuge(...s)) far.push('附近没有能躲潮水的高处');
  for (const o of [ZONES[z.i - 1], ZONES[z.i + 1]]) if (o && walk(z.start, o.start) > .3) far.push(`到${o.name}的路断了`); check(!far.length, `${z.name}的路都通`, far.join('，'));
}

for (const z of ZONES) for (const [k, name] of z.notes) { const S = visit(z); let why = ''; try { S.not(k, '还没动手就记下了'); (DO[k] || simple(k))(S); if (!S.got.has(k)) why = '没记下来'; } catch (e) { why = e.stack || e; } check(!why, `${z.name}　${name}`, why); }
for (const z of ZONES) { const S = visit(z); Object.assign(S.E.me, { x: 99, z: 99 }); for (const [sea, night] of [[LOW, 0], [HIGH, 0], [LOW, 1], [HIGH, 1]]) { S.E.sea = sea; S.E.night = night; S.run(60); } check(!S.got.size, `${z.name}没人碰的时候，手记是空的`, [...S.got].join(' ')); }

{ const cdn = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/three@([\d.]+)/)?.[1], dev = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).devDependencies.three; check(cdn === dev, '源码版和离线版用的是同一个 three.js', `${cdn} / ${dev}`); }
console.log(bad ? `${bad} 项没通过` : '全部通过'); process.exit(bad ? 1 : 0);
