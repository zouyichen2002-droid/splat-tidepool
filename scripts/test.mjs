// 不开浏览器，在 Node 里把 15 条手记各动手做一遍：每一条都要做得到；什么都不碰时，一条也不该自己冒出来。
// 改了地形或动物以后跑一遍，能发现「动物掉到水外面」「池子漏水」「这一条再也触发不了」。
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { buildWorld, height, pool, POOLS, XZ, LOW, HIGH } from '../world.js';
import { buildLife, NOTES } from '../creatures.js';

let bad = 0; const check = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? '通过' : '失败', what, more); };

/* 造一片新的潮池，手指和潮水由脚本来动 */
const mesh = () => new THREE.Object3D(), soft = () => Object.assign(new THREE.Object3D(), { u: { uOpen: { value: 1 }, uBend: { value: new THREE.Vector3() }, uWag: { value: .006 } } });
function shore() {
  const life = buildLife({ scene: new THREE.Scene(), mesh, soft }), got = new Set(), nop = () => { };
  const E = { t: 0, dt: 1 / 30, night: 0, sea: LOW, pt: { on: false, x: 0, z: 0, v: 0 }, note: k => got.add(k), now: () => E.t, lvl: (x, z) => Math.max(pool(x, z), E.sea), rip: nop, say: nop, blip: nop, splash: nop, ink: nop };
  const S = { life, got, E, all: k => life.all.filter(c => c.type === k), run(s) { for (let i = 0; i < s * 30; i++) { E.t += E.dt; life.update(E); } }, poke(c) { life.poke(c, E); S.run(.2); }, hover(c, d = 0) { E.pt = { on: true, x: c.x + d, z: c.z, v: 0 }; }, away() { E.pt = { on: false, x: 0, z: 0, v: 0 }; } };
  S.run(5); return S;
}
const poke = k => S => S.poke(S.all(k)[0]);
const DO = {
  anemone: poke('anemone'), clone: poke('clone'), star: poke('star'), limpet: poke('limpet'), goose: poke('goose'), winkle: poke('winkle'), slug: poke('slug'),
  urchin(S) { S.hover(S.all('urchin')[0], .06); S.run(1.5); },
  barnacle(S) { S.hover(S.all('barnacle')[0]); S.run(.2); },
  hermit(S) { S.poke(S.all('empty')[0]); S.run(20); },
  sculpin(S) { S.hover(S.all('sculpin')[0]); S.poke(S.all('sculpin')[0]); S.away(); S.run(30); },
  mussel(S) { const c = S.all('mussel')[0]; S.poke(c); if (S.got.size) return '没有水的时候也张口了'; S.E.sea = HIGH; S.run(4); S.poke(c); },
  crab(S) { S.poke(S.all('stone')[0]); S.run(2); const c = S.all('crab')[0]; if (c.hidden) return '石头翻开了，蟹还看不见'; S.poke(c); },
  stone(S) { const c = S.all('stone')[0]; S.poke(c); S.run(2); if (S.got.size) return '还没放回去就记下了'; S.poke(c); S.run(2); },
  octopus(S) { const c = S.all('octopus')[0]; S.poke(c); if (S.got.size) return '白天就出来了'; S.E.night = 1; S.run(15); S.poke(c); }
};

const t0 = performance.now(), w = await buildWorld(async () => { });
console.log(`地形、海藻、藤壶和贻贝共 ${((w.ground.n + w.hard.n + w.veg.n) / 1e4).toFixed(1)} 万片，用了 ${((performance.now() - t0) / 1000).toFixed(1)} 秒`);

for (const p of POOLS.filter(p => p.dep)) { const [x, z] = XZ(p.u, p.v), d = pool(x, z) - height(x, z); check(d > .08, `${p.name}存得住水`, `中间深 ${(d * 100).toFixed(0)} 厘米`); }
{ const S = shore(), wet = ['anemone', 'clone', 'urchin', 'hermit', 'empty', 'sculpin', 'barnacle', 'stone', 'slug'], out = S.life.all.filter(c => wet.includes(c.type) ? pool(c.x, c.z) < c.y : ['limpet', 'winkle', 'mussel', 'goose'].includes(c.type) && pool(c.x, c.z) > c.y); check(!out.length, `${S.life.all.length} 只动物都在该在的地方`, out.map(c => c.type).join(' ')); }
for (const n of NOTES) { const S = shore(), why = DO[n.k] ? DO[n.k](S) : '没有写检查'; check(!why && S.got.has(n.k), n.name, why || ''); }
{ const S = shore(); S.run(90); S.E.sea = HIGH; S.run(90); S.E.sea = LOW; S.E.night = 1; S.run(90); check(!S.got.size, '什么都不碰，手记是空的', [...S.got].join(' ')); }
{ const cdn = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/three@([\d.]+)/)?.[1], dev = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).devDependencies.three; check(cdn === dev, '源码版和离线版用的是同一个 three.js', `${cdn} / ${dev}`); }

console.log(bad ? `${bad} 项没通过` : '全部通过'); process.exit(bad ? 1 : 0);
