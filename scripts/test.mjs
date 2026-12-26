// 不开浏览器，在 Node 里把整条海岸和前面的浅海铺出来，然后检查：池子存得住水、海底不比两米深、动物待在该待的地方、
// 路走得通也游得通、每一条手记都做得到（海里的在最低潮和最高潮各做一遍）；什么都不碰的时候，一条也不该自己冒出来。
// 改了地形或动物以后跑一遍，能发现「池子漏水」「动物掉到水外面」「路断了」「这一条再也触发不了」。
// 动物的行为里有随机数，这里换成固定的一串，每次跑结果都一样；想换一串就 SEED=7 npm test。只想查一两块地：ONLY=marsh,dune npm test。
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { ZONES, GRID, SPOTS, SHORE, buildZone, relevel, height, pool, XZ, UV, LOW, HIGH } from '../coast.js';
import { route, foot, blocked, SWIM } from '../walk.js';
import { U1, V0, V1 } from '../grid.js';
import '../zones/index.js';
import { flash } from '../zones/light.js';
import { temp, HOT } from '../zones/spring.js';
import { makeLife } from '../life/kit.js';

let bad = 0, seed = +process.env.SEED || 1; const check = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? '通过' : '失败', what, more); };
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* 画面的替身：只留下每一片的位置，不真的画 */
const mesh = c => { const m = new THREE.Mesh(new THREE.BufferGeometry()); for (const [k, s] of [['aPos', 3], ['aN', 4], ['aT', 4], ['aS', 4], ['aC', 4]]) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(c.n * s), s)); for (let i = 0; i < c.n; i++) m.geometry.attributes.aPos.setXYZ(i, c.f[i * 18], c.f[i * 18 + 1], c.f[i * 18 + 2]); return m; };
const soft = c => Object.assign(mesh(c), { u: { uOpen: { value: 1 }, uBend: { value: new THREE.Vector3() }, uWag: { value: 0 } } });

/* 到一块地去：人、手指、潮水和天色都由脚本来动。at 是镜头对着的地方，动物离它近才会动 */
const DT = 1 / 30, nop = () => { };
function visit(z, sea = LOW) {
  const life = makeLife({ scene: new THREE.Scene(), mesh, soft }, {}), got = new Set(), me = { x: 0, y: 0, z: 0, u: 0, v: 0, still: 0, focus: null }, pt = { on: false, x: 0, z: 0, v: 0 }; let at = z.start; for (const _ of life.populate(z));
  const E = { t: 0, dt: DT, night: 0, sky: 'day', sea, rising: 0, dive: 0, me, pt, foot, now: () => E.t, note: k => got.add(k), see: k => got.add(k), lvl: (x, y) => Math.max(pool(x, y), E.sea), rip: nop, say: nop, blip: nop, splash: nop, ink: nop, puff: nop, beat: nop, refill: relevel };
  const S = {
    life, got, E, z, all: k => life.all.filter(c => c.type === k && !c.hidden), all0: k => life.all.filter(c => c.type === k),
    frame() { E.t += DT; me.still += DT; life.update(E, ...at); }, run(s) { for (let i = 0; i < s / DT; i++) S.frame(); },
    until(k, s) { for (let i = 0; i < s / DT && !got.has(k); i++) S.frame(); },
    stand(u, v) { at = [me.u, me.v] = [u, v]; [me.x, me.z] = XZ(u, v); const g = foot(me.x, me.z, z.sea); E.dive = E.sea - g > SWIM ? 1 : 0; me.y = E.dive ? Math.min(g + .44, E.sea - .2) : g; me.still = 0; me.focus = null; S.run(1); },
    crouch(id) { const p = SPOTS.find(p => p.id === id); S.stand(...p.stand); me.focus = p; S.run(1); },
    // 和页面里一样：蹲着只碰得到眼前这一处的，站着只碰得到远处的大家伙
    poke(c) { if (!c) throw '找不到它'; if (!(me.focus ? c.pid === me.focus.id || c.any : c.far)) throw '在这里碰不到它'; life.poke(c, E); S.run(.2); },
    point(x, y) { pt.v += ((pt.on ? Math.hypot(x - pt.x, y - pt.z) / DT : 0) - pt.v) * .35; pt.on = true; pt.x = x; pt.z = y; S.frame(); }, away() { pt.on = false; pt.v = 0; },
    hold(x, y, s) { for (let i = 0; i < s / DT; i++) S.point(x, y); }, // 手指停在一个地方
    stir(c, s, r) { for (let i = 0; i < s / DT; i++) S.point(c.x + Math.sin(i * .8) * r, c.z + Math.cos(i * .6) * r); S.away(); },
    not(k, why) { if (got.has(k)) throw why; },
    leave() { me.x = me.z = me.v = 99; me.u = -99; E.dive = 0; } // 人走开，镜头还留在这里
  };
  S.stand(...z.start); S.run(3); return S;
}

/* 每一条怎么做出来。没写在这里的，就是走过去蹲下、碰一下 */
const DO = {
  /* 小溪 */
  mayfly(S) { S.crouch('riff'); S.poke(S.all('mayfly')[0]); S.not('mayfly', '虫还没跑到背面就记下了'); S.until('mayfly', 6); },
  blackfly(S) { S.crouch('lip'); S.poke(S.all('blackfly')[1]); S.not('blackfly', '还没爬回来就记下了'); S.until('blackfly', 12); },
  strider(S) { S.crouch('plunge'); S.poke(S.all('strider')[0]); S.run(2); S.not('strider', '碰它一下也记下了'); const p = S.E.me.focus, [x, z] = XZ(p.u, p.v); S.point(x, z); S.poke(S.all('probe')[0]); S.until('strider', 8); },
  spit(S) { S.crouch('plunge'); S.poke(S.all('spit')[1]); S.not('spit', '鱼还没吐出来就记下了'); S.until('spit', 12); },
  caddis(S) { S.crouch('case'); S.poke(S.all('caddis')[0]); S.run(3); S.not('caddis', '还没给材料就记下了'); S.poke(S.all('cap')[0]); S.not('caddis', '还没粘上去就记下了'); S.until('caddis', 12); },
  leafy(S) { S.crouch('pack'); S.poke(S.all('leafy')[0]); S.run(3); S.not('leafy', '还没开始啃就记下了'); S.until('leafy', 30); },
  drift(S) { S.crouch('net'); const c = S.all('drift')[0]; S.poke(c); S.run(7); S.not('drift', '白天也记下了'); S.E.night = 1; S.run(1); S.poke(c); S.until('drift', 4); },
  dipper(S) { S.poke(S.all('dipper')[0]); S.not('dipper', '还没下水就记下了'); S.until('dipper', 6); },
  /* 盐沼 */
  fiddler(S) { S.crouch('bank'); S.until('fiddler', 20); },
  bar(S) { S.crouch('bar'); const c = S.all0('sill')[0], dig = (a, b) => { for (let u = a; u < b; u += .03) S.point(...XZ(u, -42 + 1.3 + .10 * Math.sin(u * 1.4 + .6))); S.away(); }; S.E.sea = HIGH; dig(.95, 4.15); S.run(2); S.not('bar', '涨着潮也冲开了'); S.E.sea = LOW; dig(.95, 2.5); S.run(3); S.not('bar', '沟还没划到头就冲开了'); dig(2.3, 4.15); S.until('bar', 20); S.run(4); if (c.st !== 'empty') throw '没流干'; },
  stray(S) { DO.bar(S); for (const c of S.all('stray').slice(0, 5)) S.poke(c); S.run(1); S.until('stray', 2); S.leave(); S.run(20); if (S.all0('sill')[0].st !== 'sand') throw '人走开以后沙坝没有补回来'; },
  wedge(S) { S.crouch('wedge'); S.poke(S.all('drop')[0]); S.run(6); S.not('wedge', '只滴了一瓶就记下了'); S.poke(S.all('drop')[1]); S.until('wedge', 8); },
  goby(S) { S.crouch('goby'); S.poke(S.all('goby')[0]); S.run(1); S.not('goby', '沙还没清完就记下了'); S.until('goby', 30); },
  steelhead(S) { S.crouch('scale'); S.poke(S.all('pail')[0]); S.run(3); S.not('steelhead', '只量了一条就记下了'); S.poke(S.all('pail')[1]); S.until('steelhead', 5); },
  cake(S) { S.crouch('cake'); const c = S.all('cake')[0], p = S.all0('probe').find(c => c.pid === 'cake'); S.poke(c); S.run(1.2); S.not('cake', '还没点颜色就记下了'); for (let k = -70; k < 70 && !S.got.has('cake'); k++) { S.point(p.x + k * .006, p.z + k * .006); if (p.i > 0 && p.i < 4) S.life.poke(p, S.E); } },
  tule(S) { S.crouch('root'); S.run(2); S.not('tule', '还没盖布就记下了'); S.poke(S.all('tule')[0]); S.until('tule', 9); },
  /* 牡蛎滩 */
  oyster(S) { S.crouch('bell'); const [a, b] = S.all('oyster'); S.poke(a); S.run(12); S.not('oyster', '只挤了一只就记下了'); S.poke(b); S.until('oyster', 6); },
  inn(S) { S.crouch('pipe'); S.poke(S.all('inn')[0]); S.run(4); S.not('inn', '网还没吞掉就记下了'); S.until('inn', 14); },
  comb(S) { S.crouch('glint'); const c = S.all('torch')[0]; S.poke(c); S.run(3); S.poke(c); S.run(3); S.not('comb', '白天开关灯也记下了'); S.E.night = 1; S.run(1); S.poke(c); S.run(2); S.not('comb', '灯还没重新打开就记下了'); S.poke(c); S.until('comb', 4); },
  caprel(S) { S.crouch('rope'); S.poke(S.all('caprel')[0]); S.run(2); S.not('caprel', '碰了妈妈也记下了'); S.poke(S.all('loner')[0]); S.run(3); S.not('caprel', '还没打完就记下了'); S.until('caprel', 8); },
  noodle(S) { S.crouch('slat'); S.poke(S.all('noodle')[0]); S.not('noodle', '碎屑还没运到就记下了'); S.until('noodle', 12); },
  herring(S) { const c = S.all('herring')[0], near = () => { const [u, v] = UV(c.x, c.z); S.stand(u + 1.6, v + .5); }; near(); S.run(12); S.not('herring', '白天也听见了'); S.E.night = 1; for (let i = 0; i < 8 && !S.got.has('herring'); i++) { near(); S.run(6); } },
  sturgeon(S) { const c = S.all('sturgeon')[0]; S.poke(c); S.not('sturgeon', '还没吸进去就记下了'); S.until('sturgeon', 6); },
  /* 热泉 */
  hue(S) { S.crouch('band'); const p = S.E.me.focus, at = (a, b) => { for (let i = 0; i < 4000; i++) { const u = p.u + (i % 60 - 30) * .017, v = p.v + ((i / 60 | 0) - 33) * .017, T = temp(u, v - S.z.c); if (T >= a && T < b) return XZ(u, v); } throw `找不到 ${a} 到 ${b} 度的地方`; }, tap = (a, b) => { S.hold(...at(a, b), .3); S.poke(S.all('probe').find(c => c.pid === 'band')); }; tap(77, 90); S.not('hue', '光着的地方也记下了'); tap(55, 66); S.not('hue', '橙的地方也记下了'); tap(71.5, 74.8); },
  slide(S) { S.crouch('rack'); const [a, b] = S.all('slide'); S.poke(a); S.run(11); S.not('slide', '只泡了一片就记下了'); S.poke(b); S.run(5); S.not('slide', '还没泡够一天就记下了'); S.until('slide', 6); },
  shade(S) { S.crouch('plate'); S.run(9); S.poke(S.all('shade')[0]); S.run(3); S.not('shade', '还没晒回来就记下了'); S.until('shade', 9); },
  coin(S) { S.crouch('wish'); const J = S.all('junk'); S.poke(J[0]); S.run(1); S.poke(J[1]); S.run(7); if (J[1].st !== 'in') throw '网还在忙就又捞了一样'; S.poke(J[1]); S.run(8); S.not('coin', '还剩一样就记下了'); S.poke(J[2]); S.until('coin', 9); if (HOT.wish < 77) throw '三样都捞完了，水还没到七十八度'; },
  hotfly(S) { S.crouch('felt'); const p = S.E.me.focus, T = () => temp(p.u, p.v - S.z.c); if (T() < 48) throw `没堵的时候只有 ${T()} 度`; S.poke(S.all('hotfly')[0]); S.run(4); S.not('hotfly', '蝇还没来就记下了'); if (T() > 43) throw `堵上以后还有 ${T()} 度`; S.until('hotfly', 12); S.run(36); if (S.all('hotfly')[0].st !== 'open' || T() < 48) throw '石头没有冲开'; },
  hotgrass(S) { S.crouch('heat'); const c = S.all('hotgrass')[0]; S.poke(c); S.poke(c); S.run(12); S.not('hotgrass', '五十度就记下了'); S.poke(c); S.run(4); S.not('hotgrass', '还没到第十天就记下了'); S.until('hotgrass', 8); if (c.w[0] < .9 || c.w[1] > 0) throw '左边该枯、右边该绿'; },
  twig(S) { S.crouch('rime'); const c = S.all('twig')[0]; S.poke(c); S.run(3); S.poke(c); S.run(5); S.not('twig', '还没掰开就记下了'); S.poke(c); S.until('twig', 3); },
  /* 硫磺滩 */
  bath(S) { S.crouch('soak'); const p = S.E.me.focus, dig = s => { for (let i = 0; i < s * 30; i++) { const a = i * .21, r = .25 + .75 * Math.abs(Math.sin(i * .031)); S.point(...XZ(p.u + Math.cos(a) * p.ru * r, p.v + Math.sin(a) * p.rv * r)); } S.away(); }; S.E.sea = HIGH; dig(12); S.not('bath', '涨着潮也刨开了'); S.E.sea = LOW; dig(.6); S.not('bath', '才刨了两下就记下了'); dig(16); S.until('bath', 1); S.E.sea = HIGH; S.run(5); if (S.all0('bath')[0].n > .05) throw '涨潮以后坑没有填平'; },
  fur(S) { S.crouch('vein'); S.poke(S.all('fur').find(c => c.pid === 'vein')); S.run(4); S.not('fur', '只看了一只就记下了'); S.crouch('far'); S.poke(S.all('fur').find(c => c.pid === 'far')); S.until('fur', 4); },
  castle(S) { S.crouch('castle'); S.poke(S.all('castle')[0]); S.run(5); S.not('castle', '才粘一粒就记下了'); S.until('castle', 14); },
  owllimpet(S) { S.crouch('farm'); S.poke(S.all('owllimpet')[0]); S.run(3); S.not('owllimpet', '没放小帽贝也记下了'); S.poke(S.all('hop2')[0]); S.run(3); S.not('owllimpet', '还没推出去就记下了'); S.until('owllimpet', 16); S.run(9); if (S.all('owllimpet')[0].st !== 'home') throw '大的没有回到老地方'; },
  robo(S) { S.crouch('heap'); const c = S.all('robo')[0]; S.hold(c.x - .12, c.z + .02, .3); S.poke(S.all('probe').find(c => c.pid === 'heap')); S.run(2); S.not('robo', '点真贻贝也记下了'); S.poke(c); S.until('robo', 3); },
  slater(S) { S.crouch('slab'); S.poke(S.all('slater')[0]); S.run(3); S.not('slater', '碰它一下也记下了'); S.poke(S.all('cloth')[0]); S.run(1.5); S.not('slater', '水还没爬上去就记下了'); S.until('slater', 12); },
  /* 海底泉 */
  warm(S) { S.crouch('chim'); const c = S.all0('warm'); S.hold(c[0].x, c[0].z, 1); S.hold(c[1].x, c[1].z, 1); S.hold(c[1].x + .3, c[1].z + .3, 3); S.not('warm', '只找到两个就记下了'); S.hold(c[2].x, c[2].z, 1); S.until('warm', 1); },
  thrix(S) { S.crouch('wool'); const c = S.all('thrix')[0]; S.poke(c); S.run(2); S.poke(c); S.run(2); S.not('thrix', '才两根就记下了'); S.poke(c); S.until('thrix', 3); },
  abalone(S) { S.crouch('nook'); const c = S.all('abalone')[0]; S.poke(c); S.run(6); if (c.st !== 'home') throw '大白天跑出来了'; S.not('abalone', '白天也记下了'); S.E.night = 1; S.until('abalone', 25); S.E.night = 0; S.run(14); if (c.st !== 'home') throw '天亮了没有回石缝'; },
  lucine(S) { S.crouch('mudcut'); const c = S.all('lucine'); S.poke(c[0]); S.poke(c[1]); S.run(9); S.not('lucine', '只点开两只就记下了'); S.poke(c[2]); S.until('lucine', 10); },
  podarke(S) { S.crouch('maze'); const s = S.all('batstar')[0], w = S.all('podarke')[0]; S.poke(s); S.run(3); S.not('podarke', '没放小虫也记下了'); for (let i = 0; i < 5 && !S.got.has('podarke'); i++) { S.poke(w); for (let j = 0; j < 600 && w.st !== 'rest' && w.st !== 'hide'; j++) S.frame(); if (w.k !== s.k) S.not('podarke', '进错了屋也记下了'); if (w.st !== 'rest' && w.st !== 'hide') throw '小虫走不到头'; } },
  killi(S) { S.crouch('creek'); const L = S.all('killi'); S.poke(L.find(c => !c.sick)); S.not('killi', '没染虫的鱼也记下了'); S.poke(L.find(c => c.sick)); },
  rail(S) { S.crouch('rail'); S.poke(S.all('rail')[0]); S.run(10); S.not('rail', '还没涨潮就记下了'); S.E.sea = HIGH; S.until('rail', 20); },
  /* 沙丘 */
  plover(S) { S.stand(-11.4, S.z.c - 5.2); S.run(3); S.not('plover', '还没跟过去就记下了'); for (const b of [-4.4, -3.6, -2.8, -2.2]) { S.stand(-12.2, S.z.c + b); S.run(2.5); } S.until('plover', 8); },
  verbena(S) { S.crouch('mat'); const c = S.all('verbena')[0]; S.poke(c); S.not('verbena', '一碰就记下了'); S.stir(c, 2.4, .10); },
  antlion(S) { S.crouch('lion'); S.poke(S.all('antlion')[0]); S.until('antlion', 3); },
  legless(S) { S.crouch('plank'); const c = S.all('legless')[0]; S.poke(c); S.run(4); S.not('legless', '还没放回去就记下了'); S.poke(c); S.run(2); },
  slope(S) { S.crouch('slip'); S.poke(S.all('slope')[1]); S.not('slope', '沙还在流就记下了'); S.until('slope', 5); },
  suncup(S) { S.crouch('cup'); S.poke(S.all('suncup')[0]); S.until('suncup', 20); },
  /* 柏树林 */
  monarch(S) { S.crouch('cluster'); const c = S.all('monarch')[0]; S.E.sky = 'dawn'; S.poke(c); S.run(3); S.not('monarch', '清晨天凉，它们也飞起来了'); S.E.sky = 'day'; S.poke(c); S.until('monarch', 4); },
  granary(S) { S.crouch('acorn'); S.poke(S.all('granary')[0]); S.not('granary', '还没塞进去就记下了'); S.until('granary', 8); },
  fogdrip(S) { S.crouch('drip'); const c = S.all('fogdrip')[0]; S.poke(c); S.run(3); S.not('fogdrip', '没有雾也滴水了'); S.E.sky = 'dawn'; S.run(1); S.poke(c); S.until('fogdrip', 5); },
  /* 灯塔崖 */
  fresnel(S) { S.crouch('lens'); const c = S.all('fresnel')[0], peak = () => { while (flash(S.E.t) < .97) S.frame(); }; peak(); S.poke(c); S.run(4.6); peak(); S.poke(c); S.not('fresnel', '白天拉着帘子也记下了'); S.E.night = 1; S.run(1); peak(); S.poke(c); S.not('fresnel', '才点一下就记下了'); S.run(2.5); S.poke(c); S.not('fresnel', '没闪的时候点也算了'); S.run(1); peak(); S.poke(c); },
  murre(S) { S.crouch('ledge'); S.poke(S.all('murre')[0]); S.not('murre', '还没停稳就记下了'); S.until('murre', 6); },
  chick(S) { S.crouch('gull'); const [a, b] = S.all('dummy'); S.poke(a); S.run(6); S.not('chick', '才试了一样就记下了'); S.poke(b); S.until('chick', 7); },
  puffin(S) { S.crouch('burrow'); S.poke(S.all('puffin')[0]); S.not('puffin', '还没出来就记下了'); S.until('puffin', 6); },
  dudleya(S) { S.crouch('dudleya'); const c = S.all('dudleya')[0]; S.poke(c); S.not('dudleya', '一碰就记下了'); S.stir(c, 1.5, .08); },
  falcon(S) { S.poke(S.all('falcon')[0]); S.not('falcon', '还没往下冲就记下了'); S.until('falcon', 8); },
  sparrow(S) { const [a, b] = S.all('sparrow'); S.poke(a); S.run(4); S.poke(a); S.run(4); S.not('sparrow', '只听了一只就记下了'); S.poke(b); S.until('sparrow', 4); },
  /* 老盐田 */
  gate(S) { S.crouch('sluice'); const c = S.all('gate')[0]; S.poke(c); S.run(6); S.not('gate', '才提起一条缝就记下了'); for (let i = 0; i < 3; i++) S.poke(c); S.until('gate', 10); },
  brine(S) { S.crouch('shrimp'); const c = S.all('brine')[1]; S.poke(c); S.not('brine', '一碰就记下了'); S.stir(c, 2.5, .07); },
  crystal(S) { S.crouch('crust'); S.poke(S.all('crystal')[0]); S.not('crystal', '还没捞起来就记下了'); S.until('crystal', 6); },
  phala(S) { S.poke(S.all('phala')[0]); S.until('phala', 4); },
  saltfly(S) { S.crouch('shrimp'); const c = S.all('saltfly')[0]; S.point(c.x, c.z); S.poke(c); for (let i = 0; i < 90; i++) S.point(c.x, c.z); S.not('saltfly', '手还按着就记下了'); S.away(); S.until('saltfly', 5); },
  windmill(S) { S.crouch('pump'); S.poke(S.all('windmill')[0]); S.not('windmill', '还没转起来就记下了'); S.until('windmill', 8); },
  stilt(S) { S.crouch('islet'); S.until('stilt', 40); },
  ooze(S) { S.crouch('bank'); const c = S.all('ooze')[0]; S.hold(c.x, c.z, .4); S.not('ooze', '一碰就记下了'); S.hold(c.x, c.z, 3); },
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
  crow(S) { S.stand(-3.2, 28.4); S.until('crow', 60); },
  grunion(S) { S.E.sea = .4; S.stand(-2.6, S.z.c + 2.8); S.run(20); S.not('grunion', '白天就上岸了'); S.E.night = 1; S.E.sea = LOW; S.run(20); S.not('grunion', '退着潮就上岸了'); S.E.sea = .4; S.until('grunion', 40); },
  /* 海草床 */
  scallop(S) { S.crouch('scallop'); S.poke(S.all('scallop')[0]); S.until('scallop', 5); },
  stickle(S) { S.crouch('nest'); const n = S.all('nest')[0]; S.hold(n.x + .08, n.z, 3); },
  whale(S) { S.E.sea = LOW; S.stand(13, S.z.c); S.run(40); S.not('whale', '潮水还低，它就进来了'); S.E.sea = .4; S.until('whale', 90); },
  /* 沙底 */
  flounder(S) { S.crouch('board'); const c = S.all('flounder')[0], [x, z] = XZ(S.E.me.focus.u, S.E.me.focus.v); for (let i = 0; i < 4 && !S.got.has('flounder'); i++) { const l = Math.hypot(c.x - x, c.z - z) || 1; S.point(c.x + (c.x - x) / l * .06, c.z + (c.z - z) / l * .06); S.poke(c); S.away(); S.until('flounder', 9); } },
  leopard(S) { S.stand(13, S.z.c); S.until('leopard', 90); },
  batray(S) { S.crouch('pit'); S.poke(S.all('batray')[0]); S.until('batray', 6); },
  /* 海带林 */
  otter(S) { S.poke(S.all('otter')[0]); S.not('otter', '还没敲开就记下了'); S.until('otter', 15); },
  gari(S) { S.crouch('plot'); const [x, z] = [S.all('gari')[0].x, S.all('gari')[0].z]; for (const c of S.all('gurch').sort((a, b) => Math.hypot(b.x - x, b.z - z) - Math.hypot(a.x - x, a.z - z))) { S.poke(c); S.until('gari', 12); if (S.got.has('gari')) break; } },
  swell(S) { S.crouch('purse'); const c = S.all('swell')[0]; S.hold(c.x, c.z, .3); S.not('swell', '一碰就记下了'); S.hold(c.x, c.z, 3); },
  /* 暗礁 */
  wolfeel(S) { S.crouch('den'); S.poke(S.all('feed')[0]); S.until('wolfeel', 8); },
  shawl(S) { S.crouch('wall'); S.poke(S.all('shawl')[0]); S.until('shawl', 7); },
  berry(S) { S.crouch('wall'); const p = S.all('berry')[0].fp[0]; S.hold(p[0], p[1], 3); S.not('berry', '白天就亮了'); S.E.night = 1; S.hold(p[0], p[1], 4); },
  /* 桥桩下 */
  shiner(S) { S.poke(S.all('shiner')[0]); S.until('shiner', 8); },
  toad(S) { S.crouch('nest2'); const c = S.all('toad')[0]; S.poke(c); S.not('toad', '白天就哼上了'); S.E.night = 1; S.run(4); S.poke(c); },
  bottle(S) { S.crouch('bottle'); S.poke(S.all('bottle')[0]); S.not('bottle', '门还没堵上就记下了'); S.until('bottle', 8); }
};
const simple = k => S => { const c = S.all(k)[0]; if (!c) throw '找不到它'; S.crouch(c.pid); S.poke(c); };

/* ---------- 开始 ---------- */
const only = process.env.ONLY?.split(','), WANT = ZONES.filter(z => !only || only.includes(z.id)), at = z => { const r = GRID.findIndex(g => g.includes(z)); return [r, GRID[r].indexOf(z)]; }, near = (a, b) => { const [r, k] = at(a), [q, l] = at(b); return Math.abs(r - q) + Math.abs(k - l) < 2; };
let n = 0; const t0 = performance.now(); for (const z of ZONES.filter(z => WANT.some(w => near(w, z)))) { let w; const it = buildZone(z); for (let r; !(r = it.next()).done || (w = r.value, 0);); n += w.ground.n + w.hard.n + w.veg.n; z.ready = z.shown = true; }
console.log(`${ZONES.filter(z => z.ready).map(z => z.name).join('、')}，不算动物一共 ${(n / 1e4).toFixed(0)} 万片，铺了 ${((performance.now() - t0) / 1000).toFixed(1)} 秒`);

for (const p of WANT.flatMap(z => z.spots)) if (p.dep) { const [x, z] = XZ(p.u, p.v), d = pool(x, z) - height(x, z); check(d > .08, `${p.name}存得住水`, `中间深 ${(d * 100).toFixed(0)} 厘米`); }

// 浅海：游得到的地方，最高潮的时候也就两米上下（鲸和鳐挖的坑再深一点）。再往外是暗下去的陡坡，游不过去
for (const z of WANT) if (z.sea) { let deep = 0; for (let u = SHORE + .2; u < U1 - 2.6; u += .1) for (let v = Math.max(z.v0, V0 + 1.6); v < Math.min(z.v1, V1 - 1.6); v += .1) deep = Math.max(deep, HIGH - height(...XZ(u, v))); check(deep < 2.25, `${z.name}只有两米上下深`, `最高潮时最深 ${deep.toFixed(2)} 米`); }

const WET = ['anemone', 'clone', 'urchin', 'slug', 'hermit', 'empty', 'sculpin', 'stone', 'jelly', 'eelgrass', 'pipe', 'melibe', 'dollar', 'moon', 'cupcoral', 'plumose'], DRY = ['limpet', 'winkle', 'mussel', 'goose', 'katy', 'palm', 'cormorant', 'crow', 'heron', 'ghost', 'gaper', 'pile'], FLOAT = ['otter'], WALL = ['berry', 'squirt', 'plumose']; // WALL：长在石壁和桩子侧面的
const KIND = {}, same = []; // 每一种动物归哪块地管。两块地用了同一个名字，后铺的会把先铺的顶掉
for (const z of WANT) {
  const S = visit(z); for (const o of ['U', 'POKE']) for (const [k, f] of Object.entries(S.life.L[o])) { const t = KIND[o + k] ??= [z, String(f)]; if (t[1] !== String(f)) same.push(`${k}（${t[0].name}、${z.name}）`); }
  const out = S.life.all.filter(c => {
    const p = c.root.position, w = pool(c.x, c.z), g = height(c.x, c.z); if (![c.x, c.z, c.r, p.x, p.y, p.z].every(Number.isFinite)) return true; // r 是点得到的半径，不能被别的东西盖掉

    if (z.sea) { const [u, v] = UV(c.x, c.z); return (!c.hidden && (u < z.u0 || u > z.u1 || v < z.v0 || v > z.v1)) || (!FLOAT.includes(c.type) && (c.y > LOW || (!WALL.includes(c.type) && c.y < g - .3))); } // 海里的：在这块地里面，而且最低潮的时候也泡在水里
    return (WET.includes(c.type) && w - g < .02) || (DRY.includes(c.type) && w - g > (c.type === 'heron' ? .5 : .02));
  });
  check(!out.length, `${z.name}的 ${S.life.all.length} 只动物都在该在的地方`, out.map(c => `${c.type}@${c.pid} 高 ${c.y.toFixed(2)}`).join(' '));
}
check(!same.length, `${Object.keys(KIND).filter(k => k[0] === 'U').length} 种动物，没有哪两块地用了同一个名字`, same.join(' '));

// 还没走到的地方，动物连同它们的零件都得藏好。visible 必须正好是 false：three.js 把 undefined 当成看得见
for (const z of WANT) { z.shown = false; const S = visit(z), out = S.life.all.filter(c => c.root.visible !== false || (c.extra && c.extra.visible !== false)); z.shown = true; check(!out.length, `${z.name}还没走到的时候，什么都看不见`, [...new Set(out.map(c => c.type))].join(' ')); }

// 路：从落脚的地方到每一处能凑近看的地方，再到左右、前后隔壁那块地，都要通。岸上按最低潮走；海里最低潮、最高潮都要游得到
const walk = (a, b, sea, low) => { let p = XZ(...a), end = XZ(...b); for (let k = 0; k < 4 && Math.hypot(p[0] - end[0], p[1] - end[1]) > .3; k++) for (const q of route(...p, ...end, sea, low)) p = q; return Math.hypot(p[0] - end[0], p[1] - end[1]); };
for (const z of WANT) {
  const far = [], s = XZ(...z.start), [r, k] = at(z); if (blocked(...s, LOW, z.sea)) far.push('落脚点站不住人'); if (blocked(...s, HIGH, z.sea)) far.push('满潮时落脚点待不住'); if (!z.sea && HIGH - foot(...s) > SWIM) far.push('满潮时落脚点会淹');
  for (const sea of z.sea ? [LOW, HIGH] : [LOW]) { const t = sea > 0 ? '最高潮' : '最低潮'; for (const p of z.spots) if (walk(z.start, p.stand, sea, z.sea) > .3) far.push(`${t}到不了${p.name}`); for (const o of [GRID[r][k - 1], GRID[r][k + 1]]) if (o && walk(z.start, o.start, sea, z.sea) > .3) far.push(`${t}到${o.name}的路断了`); }
  for (const sea of [LOW, HIGH]) for (const o of [GRID[r - 1]?.[k], GRID[r + 1]?.[k]]) if (o && walk(z.start, o.start, sea, z.sea) > .3) far.push(`${sea > 0 ? '最高潮' : '最低潮'}到${o.name}的路断了`);
  check(!far.length, `${z.name}的路都通`, far.join('，'));
}

{ const ids = SPOTS.map(p => p.id), two = ids.filter((k, i) => ids.indexOf(k) !== i); check(!two.length, `${ids.length} 处能凑近看的地方，没有重名`, two.join(' ')); }
{ const ids = ZONES.flatMap(z => z.notes.map(n => n[0])); check(new Set(ids).size === ids.length && ZONES.every(z => z.notes.every(n => n.length === 5 && n.every(t => t))), `${ids.length} 条手记，没有重名，也没有空着的`); }
for (const z of WANT) for (const [k, name] of z.notes) { const why = []; for (const sea of z.sea ? [LOW, HIGH] : [LOW]) { const S = visit(z, sea); let e = ''; try { S.not(k, '还没动手就记下了'); (DO[k] || simple(k))(S); if (!S.got.has(k)) e = '没记下来'; } catch (x) { e = x.stack || x; } if (e) why.push((z.sea ? sea > 0 ? '最高潮：' : '最低潮：' : '') + e); } check(!why.length, `${z.name}　${name}`, why.join('；')); }
for (const z of WANT) { const S = visit(z); S.leave(); for (const [sea, night] of [[LOW, 0], [HIGH, 0], [LOW, 1], [HIGH, 1]]) { S.E.sea = sea; S.E.night = night; S.run(60); } check(!S.got.size, `${z.name}没人碰的时候，手记是空的`, [...S.got].join(' ')); }

{ const cdn = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/three@([\d.]+)/)?.[1], dev = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).devDependencies.three; check(cdn === dev, '源码版和离线版用的是同一个 three.js', `${cdn} / ${dev}`); }
console.log(bad ? `${bad} 项没通过` : '全部通过'); process.exit(bad ? 1 : 0);
