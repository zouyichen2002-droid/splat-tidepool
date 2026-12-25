// 走在海岸上的人：几段身体，每段一团片，关节在 main.js 里动。
import * as THREE from 'three';
import { Cloud, K, setSeed } from './splat.js';

export function buildPerson(mesh) {
  setSeed(5); const k = K.BODY, m = (a, b = a, o = {}) => ({ c: a, d: b, k, grain: .1, f: 5, ...o });
  const coat = m([206, 164, 78], [184, 140, 62]), coatD = m([150, 112, 52]), skin = m([206, 160, 128], [196, 146, 116]), hair = m([34, 30, 30], [48, 42, 40]), pant = m([48, 54, 58], [40, 44, 50]), boot = m([150, 58, 46], [128, 48, 40]), pack = m([84, 88, 68], [70, 74, 58], { edge: .3 }), scarf = m([152, 56, 44], [128, 46, 38]), roll = m([120, 104, 78]);
  const sp = .014, G = () => new THREE.Group(), part = (f, x = 0, y = 0, z = 0) => { const c = new Cloud(4096); f(c); const o = mesh(c); const g = G(); g.position.set(x, y, z); g.add(o); return g; };
  const root = G(), hip = G(); hip.position.y = .8; root.add(hip);
  const torso = part(c => {
    c.in(0, -.16, 0); for (const [y, r0, r1, h, mt] of [[0, .235, .205, .2, coat], [.2, .205, .175, .22, coat], [.42, .175, .15, .14, coat]]) { const n = c.n; c.in(0, y, 0).cyl(r0, r1, h, mt, sp, 0).out(); for (let i = n; i < c.n; i++) c.f[i * 18 + 2] *= .78; } c.in(0, 0, 0).box(.4, .015, .3, coatD, sp * 1.4).out(); c.out();
    c.in(0, .4, 0).ball(.165, .07, .125, coat, sp).out(); c.in(0, .44, -.06).ball(.13, .07, .1, coatD, sp).out(); c.in(0, .455, .012).ball(.095, .045, .09, scarf, sp).out(); c.in(.05, .3, .125, 0, -.1, .12).box(.05, .16, .02, scarf, sp).out(); c.in(0, .06, .168, 0, -.06).box(.012, .34, .004, coatD, sp).out();
    c.in(0, .05, -.225).box(.29, .36, .16, pack, sp).in(0, .05, -.09).box(.2, .16, .05, pack, sp).out().in(-.19, .39, -.01, 0, 0, -1.57).cyl(.062, .062, .38, roll, sp).out().in(.12, .34, 0).cyl(.008, .006, .36, boot, .02).in(0, .36, 0).ball(.016, .016, .016, { c: [255, 80, 50], k: K.GLOW, a: 0 }, .016).out().out().out();
  }); hip.add(torso);
  const head = part(c => {
    c.in(0, -.02, 0).cyl(.045, .045, .08, skin, sp).out();
    c.in(0, .15, .005).ball(.098, .118, .105, 0, sp * .85, (x, y, z) => z > .3 && y < .42 && y > -.95 && Math.abs(x) < .8 ? skin : y < -.55 && z > -.2 ? skin : hair).out(); c.in(0, .165, -.018).ball(.118, .125, .118, 0, sp, (x, y, z) => (z < .25 || y > .55) && y > -.8 ? hair : null).out(); c.in(0, .225, .075, 0, .5).box(.17, .05, .03, hair, sp).out();
    for (const s of [-1, 1]) c.push(s * .036, .142, .108, 0, 0, 1, 1, 0, 0, .011, .014, 28, 24, 24, 0, k);
  }, 0, .48, 0); torso.add(head);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const up = part(c => c.in(0, -.27, 0).cyl(.05, .06, .29, coat, sp).out(), s * .175, .4, 0), lo = part(c => { c.in(0, -.2, 0).cyl(.052, .05, .21, coat, sp).out(); c.in(0, -.245, 0).ball(.032, .045, .035, skin, sp).out(); }, 0, -.27, 0); up.add(lo); up.rotation.z = s * .16; torso.add(up); arms.push([up, lo]);
    const th = part(c => c.in(0, -.38, 0).cyl(.058, .08, .4, pant, sp).out(), s * .085, 0, 0), sh = part(c => { c.in(0, -.2, 0).cyl(.05, .058, .2, pant, sp).out(); c.in(0, -.38, 0).cyl(.058, .062, .2, boot, sp).out(); c.in(0, -.42, .035).box(.1, .075, .22, boot, sp).out(); }, 0, -.38, 0); th.add(sh); hip.add(th); legs.push([th, sh]);
  }
  return { root, hip, torso, head, arms, legs };
}
