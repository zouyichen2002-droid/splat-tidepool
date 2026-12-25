// 礁石：地形、水位、分带、海藻、藤壶、贻贝和人造物。全部由代码生成，没有外部素材。
import * as THREE from 'three';
import { Cloud, K, rnd, rr, noise, fbm, sm, setSeed, bake } from './splat.js';

/* ---------- 坐标：u 朝镜头（朝海），v 朝右 ---------- */
export const XZ = (u, v) => [(u + v) * .70711, (u - v) * .70711], UV = (x, z) => [(x + z) * .70711, (x - z) * .70711];
export const LOW = -.62, HIGH = .52;
// 能蹲下来看的地方。dep=0 的不是水池，是一面石壁
export const POOLS = [
  { id: 'big', name: '大池', u: .1, v: -.5, ru: 1.22, rv: 1.75, dep: .44, rim: .36, h: 3.0, el: .98, stand: [-1.35, -.9] },
  { id: 'urchin', name: '海胆坑', u: 2.1, v: 2.85, ru: .85, rv: 1.1, dep: .36, rim: -.02, h: 2.3, el: .98, stand: [.9, 3.0] },
  { id: 'stone', name: '石头滩', u: 2.0, v: -3.1, ru: .8, rv: 1.15, dep: .22, rim: .06, h: 2.3, el: .92, stand: [.8, -3.3] },
  { id: 'splash', name: '浪花坑', u: -2.35, v: 1.95, ru: .52, rv: .85, dep: .17, rim: .93, h: 2.1, el: .92, stand: [-2.4, .8] },
  { id: 'mussel', name: '贻贝壁', u: 1.75, v: -.25, ru: .55, rv: 1.15, dep: 0, rim: .3, h: 2.0, el: .62, stand: [1.15, .95] }
];
const P = Object.fromEntries(POOLS.map(p => [p.id, p]));
export const PITS = [[-.45, -.45], [-.1, .1], [.32, -.38], [.42, .28], [-.38, .52], [.02, -.72], [.05, .66]].map(([a, b]) => XZ(P.urchin.u + a * P.urchin.ru, P.urchin.v + b * P.urchin.rv));
export const LIGHTS = [{ p: [0, 0, 0], c: [.5, 1.25, 1.35], r: 3.2, ch: 0 }, { p: [0, 0, 0], c: [5.6, 2.7, .9], r: 5.5, ch: 1 }, { p: [0, 0, 0], c: [.1, .7, 1.1], r: 1, ch: 2 }, { p: [0, 0, 0], c: [3.0, 2.5, 1.7], r: 2.3, ch: 3 }];

/* ---------- 地形 ---------- */
const PROF = [[-9, -1.6], [-6.4, -1.3], [-5.6, 1.1], [-4.4, 1.42], [-3.2, 1.12], [-2.0, .86], [-1.3, .56], [.9, .36], [1.55, .30], [2.2, -.06], [3.1, -.24], [3.8, -.62], [4.9, -1.05], [6.4, -1.6], [9, -1.9]];
const prof = u => { for (let i = 1; i < PROF.length; i++) if (u < PROF[i][0]) { const [a, b] = PROF[i - 1], [c, d] = PROF[i], t = (u - a) / (c - a); return b + (d - b) * t * t * (3 - 2 * t); } return -1.9; };
function raw(x, z) {
  const [u, v] = UV(x, z), n1 = fbm(x * .42 + 3, 1, z * .42) - .5, n2 = noise(x * 1.1, 5, z * 1.1) - .5;
  let s = prof(u + n1 * 1.7 + .035 * v * v * Math.sign(u - .5) * .6 + (v > 3 ? (v - 3) * .3 : 0)) + n2 * .16;
  // 两侧收进海里
  const e = Math.abs(v + n1 * 2.2) / 5.3; s -= .85 * sm(.60, .84, e + n2 * .3) * sm(-.2, .8, s) + .35 * sm(.60, .84, e + n2 * .3) + 1.6 * sm(.92, 1.26, e + n2 * .25);
  // 岩层：一级一级的台阶，层面微微倾斜
  // 边缘用折线状的噪声扭一下，断口才有棱角
  const jg = (Math.abs(noise(x * 1.7 + 3, 9, z * 1.7) - .5) * 1.5 + Math.abs(noise(x * 4.1, 6, z * 4.1) - .5) * .7) , dip = .055 * v + .02 * u, st = .17, q = (s + dip) / st + jg, f = Math.floor(q), r = q - f; let h = s * .16 + ((f + sm(.78, 1, r)) * st - dip - .06) * .84;
  const q2 = (h + dip * 1.4) / .045 + noise(x * 2.4, 4, z * 2.4) * 2.2, f2 = Math.floor(q2); h += (((f2 + sm(.55, 1, q2 - f2)) * .045 - dip * 1.4 - noise(x * 2.4, 4, z * 2.4) * .099) - h) * .55;
  h += (fbm(x * 2.6, 3, z * 2.6) - .5) * .05;
  // 裂缝
  const c1 = Math.abs(noise(x * .75 + 20, 2, z * .75) - .5), c2 = Math.abs(noise(x * 1.3 + 40, 2, z * 1.3 + 7) - .5); h -= .12 * sm(.030, .008, c1) + .07 * sm(.034, .008, c2) * sm(.4, .55, noise(x * .6, 0, z * .6));
  // 浪沟：从海里一直切到贻贝壁脚下
  h = Math.min(h, h + (-.86 - h) * sm(.52, .24, Math.abs(v - 1.12 - .22 * Math.sin(u * 2.3)) + (noise(x * 3, 2, z * 3) - .5) * .22) * sm(1.35, 1.9, u));
  for (const p of POOLS) {
    const a = (u - p.u) / p.ru, b = (v - p.v) / p.rv, d0 = Math.hypot(a, b); if (d0 > 2) continue;
    const an = Math.atan2(a, b), w = d0 + (noise(Math.cos(an) * 1.6 + p.u * 3, 7, Math.sin(an) * 1.6 + p.v) - .5) * .42 + (noise(x * 3.2, 1, z * 3.2) - .5) * .13;
    if (!p.dep) { h = h + (p.rim + n2 * .12 - h) * sm(1.15, .7, w); continue; }
    h += (p.rim + .035 + (noise(x * 1.9, 3, z * 1.9) - .4) * .07 - h) * sm(1.62, 1.08, w);
    h -= p.dep * (sm(1.02, .86, w) * .45 + sm(.80, .52, w) * .55) * (.86 + .28 * noise(x * 2.2, 8, z * 2.2));
  }
  for (const [px, pz] of PITS) { const d = Math.hypot(x - px, z - pz); if (d < .2) h -= .055 * sm(.115, .06, d); }
  return h;
}
export const N = 400, EXT = 14, CELL = EXT / N, H = new Float32Array(N * N), LEV = new Float32Array(N * N).fill(-9);
export const TEX = () => { const t = new Float32Array(N * N * 2); for (let i = 0; i < N * N; i++) { t[i * 2] = LEV[i]; t[i * 2 + 1] = H[i]; } return t; };
const cx = i => (i + .5) * CELL - EXT / 2, ci = x => Math.min(N - 1, Math.max(0, Math.floor((x + EXT / 2) / CELL)));
export function height(x, z) { const a = Math.min(N - 1.001, Math.max(0, (x + EXT / 2) / CELL - .5)), b = Math.min(N - 1.001, Math.max(0, (z + EXT / 2) / CELL - .5)), i = a | 0, j = b | 0, u = a - i, v = b - j, o = j * N + i; return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + N] * (1 - u) + H[o + N + 1] * u) * v; }
export const pool = (x, z) => LEV[ci(z) * N + ci(x)];
export function normal(x, z, e = .05) { return new THREE.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); }

/* 从海边往里「灌水」：到一个点必须翻过的最低石坎，就是那里能留住的水位 */
function flood() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = raw(cx(i), cx(j));
  const F = new Float32Array(N * N).fill(1e9), hp = [], up = (v, c) => { let i = hp.length; hp.push([v, c]); while (i) { const p = i - 1 >> 1; if (hp[p][0] <= v) break; hp[i] = hp[p]; i = p; } hp[i] = [v, c]; };
  const pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= hp.length) break; if (k + 1 < hp.length && hp[k + 1][0] < hp[k][0]) k++; if (hp[k][0] >= l[0]) break; hp[i] = hp[k]; i = k; } hp[i] = l; } return t; };
  for (let i = 0; i < N; i++) for (const c of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (F[c] > 1e8) { F[c] = H[c]; up(F[c], c); }
  while (hp.length) { const [v, c] = pop(); if (v > F[c]) continue; const x = c % N, y = c / N | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const n = Y * N + X, w = Math.max(v, H[n]); if (w < F[n]) { F[n] = w; up(w, n); } } }
  // 连成片的才算水池，太浅太小的不要
  const seen = new Uint8Array(N * N), id = new Int16Array(N * N); let k = 0;
  for (let s = 0; s < N * N; s++) {
    if (seen[s] || F[s] - H[s] < .006) continue; const q = [s], L = F[s]; seen[s] = 1; let mx = 0;
    for (let a = 0; a < q.length; a++) { const c = q[a]; mx = Math.max(mx, F[c] - H[c]); for (const d of [1, -1, N, -N]) { const n = c + d; if (n >= 0 && n < N * N && !seen[n] && F[n] - H[n] >= .006 && Math.abs(F[n] - L) < .002) { seen[n] = 1; q.push(n); } } }
    if (mx < .045 || q.length < 90) continue; k++; for (const c of q) { LEV[c] = L - .008; id[c] = k; }
  }
  // 往岸上多铺两格，让水面能碰到石头；下坡的方向不铺，免得悬空
  for (let r = 0; r < 3; r++) { const o = LEV.slice(), oi = id.slice(); for (let c = N; c < N * N - N; c++) if (o[c] < -8) for (const d of [1, -1, N, -N]) if (o[c + d] > -8 && H[c] >= o[c + d] - .004) { LEV[c] = o[c + d]; id[c] = oi[c + d]; break; } }
}
export function poolGeometry() { // 每个池子一层平的水面，按行合并
  const p = [], ix = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const L = LEV[j * N + i]; if (L < -8) continue; let e = i; while (e < N && LEV[j * N + e] === L) e++; const b = p.length / 3, x0 = i * CELL - EXT / 2, x1 = e * CELL - EXT / 2, z0 = j * CELL - EXT / 2, z1 = z0 + CELL; p.push(x0, L, z0, x1, L, z0, x1, L, z1, x0, L, z1); ix.push(b, b + 2, b + 1, b, b + 3, b + 2); i = e - 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}

/* ---------- 颜色 ---------- */
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const inPool = (u, v, m = 1.5) => POOLS.some(p => p.dep && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m);
// 藤壶带和贻贝床的范围：底色和长在上面的东西用同一张遮罩，远看才是一整片
const barn = (x, y, z) => { const j = y + (noise(x * 1.6, 2, z * 1.6) - .5) * .2; return sm(.36, .42, j) * sm(.84, .74, j) * sm(.515, .545, fbm(x * 1.5 + 3, 4, z * 1.5) + (noise(x * 9, 1, z * 9) - .5) * .07); };
const muss = (x, y, z) => { const [u, v] = UV(x, z), e = noise(x * 2.2, 6, z * 2.2) * .6 + noise(x * 7, 6, z * 7) * .4; return pool(x, z) > -8 || near(x, z, 1.1) ? 0 : sm(.02, .05, y - .03 * e) * sm(.44, .40, y + .05 * e) * sm(1.55, 1.3, Math.abs(v + .35) + e * .3) * sm(.9, 1.1, u) * sm(3, 2.6, u) * sm(.30, .36, e); };
function rock(x, y, z, ny, lv) {
  const a = fbm(x * .8, y * 2.2, z * .8), b = fbm(x * 2.1 + 9, y * 5, z * 2.1), sl = 1 - ny;
  let c = mix([82, 77, 76], [116, 105, 93], sm(.35, .65, a)); c = mix(c, [58, 58, 66], sm(.50, .68, b) * .75); c = mix(c, [44, 41, 45], sm(.10, .36, sl) * .72); { const l = ((y + .055 * UV(x, z)[1]) / .036 + noise(x * 2, 1, z * 2) * 2.4) % 1; if ((l + 1) % 1 < .22) c = mix(c, [58, 54, 56], .38); }
  const j = y + (noise(x * 1.6, 2, z * 1.6) - .5) * .22, m = noise(x * 2.7, y * 2, z * 2.7 + 5), m2 = noise(x * 6.1, y * 6, z * 6.1) * .65 + noise(x * 17, y * 17, z * 17) * .35;
  // 自上而下：橙色地衣 → 黑色地衣 → 藤壶带 → 红藻 → 绿藻 → 粉色珊瑚藻
  c = mix(c, [148, 138, 116], sm(1.0, 1.25, j) * .55); if (j > .92) { c = mix(c, [206, 128, 46], sm(.60, .68, m * .75 + m2 * .3) * sm(.92, 1.06, j)); c = mix(c, [178, 178, 156], sm(.66, .72, noise(x * 3.3 + 30, y, z * 3.3) * .8 + m2 * .22) * .8); }
  c = mix(c, [44, 44, 46], sm(.72, .84, j) * sm(1.06, .94, j) * sm(.30, .55, m) * .85);
  c = mix(c, [178, 168, 148], barn(x, y, z) * (.55 + .4 * m2));
  c = mix(c, [104, 58, 52], sm(.02, .12, j) * sm(.42, .30, j) * sm(.46, .60, m * .75 + m2 * .25) * (.45 + .5 * m2));
  c = mix(c, [86, 104, 48], sm(.14, .0, j) * sm(.40, .56, noise(x * 1.9 + 11, 2, z * 1.9)) * .8);
  if (lv > -8 && y < lv + .01) {
    const d = lv - y, f = sm(.0, .05, d); c = mix(c, mix([112, 98, 74], [84, 92, 58], sm(.4, .6, b)), f * .75);
    const pk = noise(x * 2.4 + 17, y * 3, z * 2.4) * .7 + m2 * .3; c = mix(c, m2 > .55 ? [216, 138, 146] : [186, 100, 118], sm(.49, .56, pk) * f * .88);
    if (sl < .1 && lv < .8) c = mix(c, m2 > .5 ? [204, 186, 150] : [184, 166, 132], sm(.14, .26, d + (m2 - .5) * .12) * sm(.62, .46, pk + sl + (m2 - .5) * .15));
  } else if (y > 0 && muss(x, y, z) > .3) c = [30, 32, 44]; else if (y < -.15) c = mix(c, [150, 84, 100], sm(-.2, -.5, j) * sm(.45, .58, m) * .8);
  return c;
}
function terrain(g) {
  const S0 = .033, e = .02;
  for (let z = -6.9; z < 6.9; z += S0) for (let x = -6.9; x < 6.9; x += S0) {
    const h0 = height(x, z); if (h0 < -1.42) continue; const deep = h0 < -.85, [u, v] = UV(x, z), fine = inPool(u, v, 1.2), D = fine ? 2 : 1, sp = S0 / D; if (deep && (Math.round(x / S0) + Math.round(z / S0)) % 2) continue; // 深处隔着水，片大一点看不出来
    for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) {
      const X = x + (a + .5) * sp, Z = z + (b + .5) * sp, gx = (height(X + e, Z) - height(X - e, Z)) / (2 * e), gz = (height(X, Z + e) - height(X, Z - e)) / (2 * e), gl = Math.hypot(gx, gz), n = Math.min(9, Math.max(1, Math.ceil(Math.sqrt(1 + gl * gl) / 1.05))), nl = 1 / Math.sqrt(1 + gl * gl);
      for (let k = 0; k < n; k++) {
        const t = ((k + .5) / n - .5) * sp, px = X + (gl ? gx / gl : 0) * t + rr(-.15, .15) * sp, pz = Z + (gl ? gz / gl : 0) * t + rr(-.15, .15) * sp, py = height(px, pz);
        // 细碎的凹凸只改法线，不改位置
        const bx = (noise(px * 14, 3, pz * 14) - .5) * .7, bz = (noise(px * 14 + 40, 3, pz * 14) - .5) * .7; let nx = -gx * nl + bx * .8, ny = nl, nz = -gz * nl + bz * .8; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        let tx = 1, ty = 0, tz = 0; if (gl > .15) { tx = -gz / gl; tz = gx / gl; } else { const q = nx; tx -= nx * q; ty -= ny * q; tz -= nz * q; const m = Math.hypot(tx, ty, tz); tx /= m; ty /= m; tz /= m; }
        const c = rock(px, py, pz, nl, pool(px, pz)), j = .95 + rnd() * .1; g.push(px, py, pz, nx, ny, nz, tx, ty, tz, sp * (deep ? 1.6 : 1.05), sp * (deep ? 1.5 : n > 1 ? .95 : 1.05), c[0] * j, c[1] * j, c[2] * j, 0, K.HARD, 0);
      }
    }
  }
}
// 圆石头：球面按噪声推出棱角
export function boulder(c, x, y, z, rx, ry, rz, sp, sd, col) {
  const nn = Math.round(4 * Math.PI * Math.pow((rx * ry * rz), 2 / 3) / sp / sp * 1.2), R = (a, b, d) => .74 + .44 * noise(a * 1.5 + sd, b * 1.5, d * 1.5) + .10 * noise(a * 4 + sd, b * 4, d * 4);
  for (let i = 0; i < nn; i++) {
    const b = 1 - 2 * (i + .5) / nn, r = Math.sqrt(1 - b * b), an = i * 2.39996, a = Math.cos(an) * r, d = Math.sin(an) * r, q = R(a, b, d); if (!col && y + b * ry * q < height(x + a * rx * q, z + d * rz * q) - .03) continue;
    const e = .12; let nx = a / rx + (R(a - e, b, d) - R(a + e, b, d)) / rx * 2.2, ny = b / ry + (R(a, b - e, d) - R(a, b + e, d)) / ry * 2.2, nz = d / rz + (R(a, b, d - e) - R(a, b, d + e)) / rz * 2.2; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    let tx = -nz, tz = nx; const m = Math.hypot(tx, tz) || 1; tx = tx / m || 1; tz /= m; const X = x + a * rx * q, Y = y + b * ry * q, Z = z + d * rz * q, k = col ? col(a, b, d) : rock(X, Y, Z, Math.max(.6, ny), pool(X, Z)), j = .94 + rnd() * .12;
    c.push(X, Y, Z, nx, ny, nz, tx, 0, tz, sp * 1.12, sp * 1.12, k[0] * j, k[1] * j, k[2] * j, 0, col ? K.BODY : K.HARD, 0);
  }
}

/* ---------- 附着的东西 ---------- */
// 在 (x,z) 的石面上立一个局部坐标系，y 轴朝石面外
function stick(c, x, z, dy, yaw, f, y) {
  const n = normal(x, z, .03), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw)), p = new THREE.Vector3(x, y ?? height(x, z), z).addScaledVector(n, dy);
  c.st.push(c.m.clone()); c.m.copy(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1))); f(c); c.out();
}
export const near = (x, z, m = 1) => POOLS.some(p => { const [u, v] = UV(x, z); return p.dep && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m; });
function barnacle(c, r) {
  const h = r * rr(.6, .95), w = rr(.86, 1.06), n = 6; for (let i = 0; i < n; i++) { const a = (i + rnd() * .3) / n * 6.283, x = Math.cos(a), z = Math.sin(a), k = (i % 2 ? .82 : 1) * w; c.push(x * r * .66, h * .5, z * r * .66, x * .72, .69, z * .72, -z, 0, x, r * .72, r * .62, 208 * k, 200 * k, 182 * k, 0, K.HARD, 0); }
  c.push(0, h * .86, 0, 0, 1, 0, 1, 0, 0, r * .34, r * .24, 92, 82, 78, 0, K.HARD, 0);
}
export function shell(c, L, half, sp, k = K.HARD) { // 一片贻贝壳，合页在 -z 端
  const W = L * .25, D = L * .20, nu = Math.max(4, Math.round(L / sp)), nv = Math.max(3, Math.round(W * 2.6 / sp));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const t = (i + .5) / nu, w = Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .7), a = (j + .5) / nv * Math.PI, x = -Math.cos(a) * W * w, y = Math.sin(a) * D * w * half, z = (t - .5) * L, e = Math.sin(a); let nx = -Math.cos(a) / W, ny = Math.sin(a) * half / D; const l = Math.hypot(nx, ny); const m = t < .2 ? [122, 104, 104] : t > .86 ? [38, 42, 62] : e < .3 ? [70, 76, 104] : [36, 40, 60], q = .94 + .12 * Math.sin(t * 17) + rnd() * .08; c.push(x, y, z, nx / l, ny / l, 0, 0, 0, 1, L / nu * .78, W * 2.3 / nv, m[0] * q, m[1] * q, m[2] * q, 0, k, 0); }
}
function growth(h, w) {
  setSeed(31);
  // 藤壶：成片长，片与片之间留空
  for (let i = 0, n = 0; i < 60000 && n < 6800; i++) { const x = rr(-6, 6), z = rr(-6, 6), y = height(x, z); if (pool(x, z) > y - .01 || barn(x, y, z) < .5) continue; n++; stick(h, x, z, -.001, rr(0, 6), c => barnacle(c, rr(.010, .020) * (y < .55 ? 1.12 : .85))); }
  // 贻贝床：贴着石壁一只挤一只，下边界很齐
  const M = P.mussel; for (let i = 0, n = 0; i < 60000 && n < 1500; i++) { const [x, z] = XZ(rr(.9, 2.9), rr(-2, 1.3)), y = height(x, z); if (muss(x, y, z) < .5) continue; n++; const L = rr(.055, .088), dir = Math.PI / 4 + rr(-.6, .6) + (rnd() < .2 ? 1.6 : 0); stick(h, x, z, L * .20, dir, c => { c.in(0, 0, 0, 0, -rr(.5, 1.05), rr(-.45, .45)); shell(c, L, 1, .0125); c.out(); }); }
  // 高处的地衣岩上长几丛海石竹
  for (const [u, v, s] of [[-4.3, -1.5, 1], [-4.0, .6, .8], [-4.75, 1.7, 1.1], [-3.7, -2.9, .7], [-4.9, -.5, .9]]) {
    const [x0, z0] = XZ(u, v); for (let i = 0; i < 420 * s; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * .19 * s, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, y = height(x, z), t = rnd(), L = rr(.05, .11) * (1.1 - r / s * 2.4), ax = Math.cos(a) * r * 1.4, k = .7 + t * .5; for (let q = 0; q < 3; q++) { const f = (q + .5) / 3; w.push(x + Math.cos(a) * f * L * .5, y + f * L, z + Math.sin(a) * f * L * .5, 0, 1, 0, Math.cos(a) * .4, .9, Math.sin(a) * .4, L / 3 * .8, .006, 74 * k * (.6 + f * .6), 92 * k * (.6 + f * .6), 52 * k * (.6 + f * .6), 1, K.GRASS, f * L * 2); } }
    for (let i = 0; i < 26 * s; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * .19 * s, x = x0 + Math.cos(a) * r * 1.15, z = z0 + Math.sin(a) * r * 1.15, y = height(x, z), L = rr(.12, .2); for (let q = 0; q < 4; q++) w.push(x, y + (q + .5) / 4 * L, z, 0, 1, 0, 0, 1, 0, L / 4 * .7, .004, 104, 116, 70, 1, K.GRASS, (q + .5) / 4 * L * 2); for (let q = 0; q < 9; q++) { const p = rr(0, 6.28), s2 = rr(0, .014); w.push(x + Math.cos(p) * s2, y + L + rr(-.006, .012), z + Math.sin(p) * s2, Math.cos(p) * .5, .8, Math.sin(p) * .5, 1, 0, 0, .009, .008, rr(200, 232), rr(112, 146), rr(150, 178), 1, K.LEAF, L * 2); } }
  }
  // 墨角藻：一丛一丛的带子，退潮就塌在石头上
  for (let i = 0, n = 0; i < 20000 && n < 330; i++) {
    const x = rr(-5.4, 5.4), z = rr(-5.4, 5.4), y = height(x, z), [u, v] = UV(x, z); if (y < -.55 || y > .27 || pool(x, z) > -8 || near(x, z, 1.06) || Math.hypot(u - M.u, v - M.v) < 1.2 && y > .04 || fbm(x * 1.1 + 30, 0, z * 1.1) < .50) continue; n++;
    const T = rr(.75, 1.2), gr = normal(x, z, .08); for (let b = 0; b < 15; b++) { let a = rr(0, 6.28), px = x + rr(-.05, .05), pz = z + rr(-.05, .05), py = height(px, pz), L = rr(.14, .30), dk = rr(.8, 1.15); const seg = 6; for (let q = 0; q < seg; q++) { const f = (q + .5) / seg, g = f * L; a += rr(-.3, .3); px += (Math.cos(a) * .5 + gr.x * 1.3) * L / seg * .8; pz += (Math.sin(a) * .5 + gr.z * 1.3) * L / seg * .8; const by = height(px, pz); const k = T * dk * (.5 + f * .75); w.push(px, by + .006 + g, pz, 0, 1, 0, Math.cos(a) * .7, .6, Math.sin(a) * .7, L / seg * .98, .010 + (q === 5 ? .004 : 0), 112 * k, 98 * k, 40 * k, 0, K.GRASS, g * 2); } }
  }
  // 石莼：薄薄的绿片
  for (let i = 0, n = 0; i < 20000 && n < 300; i++) {
    const x = rr(-5.4, 5.4), z = rr(-5.4, 5.4), y = height(x, z), lv = pool(x, z), wet = lv > -8 && y < lv; if (y < -.75 || y > (wet ? .5 : .16) || (wet && rnd() < .72) || (wet && lv - y > .2) || fbm(x * 1.3 + 60, 0, z * 1.3) < .51 || Math.hypot(x - XZ(M.u, M.v)[0], z - XZ(M.u, M.v)[1]) < 1 && y > .02) continue; n++; const T = rr(.8, 1.15), R = wet ? .06 : .10;
    for (let b = 0; b < 26; b++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * R, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, g = rr(.006, .075) * (1.2 - r / R * .6), Y = height(X, Z) + g, k = T * rr(.72, 1.1) * (.7 + g * 6), n1 = Math.cos(a) * .6, n3 = Math.sin(a) * .6; w.push(X, Y, Z, n1, .8, n3, -Math.sin(a), 0, Math.cos(a), rr(.013, .026), rr(.010, .017), 104 * k, 152 * k, 54 * k, 0, K.LEAF, g * 2); }
  }
  // 海带：低潮线外的长叶子
  for (let i = 0, n = 0; i < 9000 && n < 90; i++) { const x = rr(-6, 6), z = rr(-6, 6), y = height(x, z); if (y > -.42 || y < -1.1 || pool(x, z) > -8 || near(x, z, 1.5) || UV(x, z)[0] < 1.5 || fbm(x * .9 + 80, 0, z * .9) < .47) continue; n++; for (let b = 0; b < 7; b++) { let a = rr(0, 6.28); const L = rr(.4, .75), W = rr(.016, .026), dk = rr(.75, 1.15); for (let q = 0; q < 14; q++) { const f = (q + .5) / 14; a += rr(-.12, .12); const X = x + Math.cos(a) * f * L * .45, Z = z + Math.sin(a) * f * L * .45, k = dk * (.6 + f * .6); w.push(X, y + f * L, Z, Math.cos(a), .3, Math.sin(a), Math.cos(a) * .4, .85, Math.sin(a) * .4, L / 14 * 1.05, W * (1.1 - f * f * .7), 118 * k, 84 * k, 34 * k, 0, K.GRASS, Math.min(.99, f * L * 2)); } } }
  // 池子里：珊瑚藻的粉色小枝丛、碎贝壳、小卵石
  for (let i = 0, n = 0; i < 20000 && n < 240; i++) { const x = rr(-4, 4), z = rr(-4, 4), y = height(x, z), lv = pool(x, z); if (lv < -8 || lv > .7 || lv - y < .03 || !near(x, z) || noise(x * 2.4 + 17, y * 3, z * 2.4) < .5) continue; n++; for (let b = 0; b < 16; b++) { const a = rr(0, 6.28), t = rr(.1, .8), L = rr(.018, .042), k = rr(.75, 1.1); for (let q = 0; q < 3; q++) { const f = (q + .5) / 3 * L; h.push(x + Math.cos(a) * f * t + Math.cos(a) * .012, y + f, z + Math.sin(a) * f * t + Math.sin(a) * .012, Math.cos(a) * .6, .8, Math.sin(a) * .6, Math.cos(a) * t, .8, Math.sin(a) * t, .009, .0065, (178 + q * 24) * k, (96 + q * 30) * k, (116 + q * 26) * k, 0, K.BODY, 0); } } }
  for (let i = 0, n = 0; i < 20000 && n < 520; i++) { const x = rr(-4, 4), z = rr(-4, 4), y = height(x, z), lv = pool(x, z); if (lv < -8 || lv > .7 || lv - y < .10 || normal(x, z).y < .93) continue; n++; const r = rnd() < .25 ? rr(.016, .034) : rr(.005, .012), t = rnd(), col = t < .3 ? [214, 204, 184] : t < .5 ? [120, 84, 76] : t < .75 ? [92, 94, 100] : [160, 138, 110]; h.in(x, y + r * .25, z, rr(0, 6)); h.ball(r, r * .6, r * rr(.7, 1), { c: col, d: mix(col, [90, 84, 78], .4), f: 9, k: K.BODY }, Math.max(.006, r * .42)); h.out(); }
}

/* ---------- 人造物：验潮箱、水尺、马灯、桶 ---------- */
export const SPOT = {};
function props(h) {
  const rust = { c: [150, 146, 128], d: [118, 118, 104], rust: .36, edge: .25, grain: .1 }, pole = { c: [104, 74, 56], d: [74, 58, 50], rust: .5 }, wood = { c: [132, 112, 86], d: [98, 84, 66], grain: .2 }, dark = { c: [34, 38, 38], d: [44, 46, 44] };
  let [x, z] = XZ(-2.55, -2.1), y = height(x, z); const yaw = Math.PI / 4;
  h.in(x, y - .1, z, yaw).cyl(.028, .026, .95, pole, .014); h.in(0, .86, 0).box(.40, .32, .24, rust, .013).in(0, .32, 0).box(.46, .025, .30, pole, .014).out().in(0, .055, .122).box(.29, .215, .012, dark, .012).out();
  for (let j = 0; j < 24; j++) for (let i = 0; i < 40; i++) h.push((i + .5) / 40 * .25 - .125, .072 + (24 - j - .5) / 24 * .175, .137, 0, 0, 1, 1, 0, 0, .0036, .0042, i, j, 0, 0, K.SCREEN, 0);
  h.in(.14, .345, -.05).cyl(.006, .004, .5, pole, .012, 0).in(0, .5, 0).ball(.014, .014, .014, { c: [255, 70, 44], k: K.GLOW, a: 0 }, .01).out().out().out(); SPOT.gauge = h.world(0, 1.04, .3).toArray(); h.out();
  h.tube([[x - .02, y + .86, z - .05], [x - .2, y + .35, z - .1], [x - .1, y + .02, z + .25], [x + .15, height(x + .15, z + .55) + .015, z + .55]], .009, dark, .014);
  // 水尺：一格 10 厘米
  [x, z] = XZ(3.3, .95); y = height(x, z); h.in(x, LOW - .3, z, yaw).in(0, 0, -.018).box(.05, 1.75, .03, pole, .016).out(); const T = 1.7, n = 17; for (let i = 0; i < n; i++) for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) { const xx = (a + .5) / 7 * .11 - .055, yy = (i + (b + .5) / 8) * T / n, red = i % 2 ? a < 4 : a >= 4 && b < 4, sl = yy < .75 ? .72 : 1; h.push(xx, yy, .004, 0, 0, 1, 1, 0, 0, .0125, .0100, (red ? 178 : 208) * sl, (red ? 58 : 204) * sl, (red ? 46 : 186) * sl * (yy < .75 ? .9 : 1), 0, K.HARD, 0); } h.out(); SPOT.staff = [x, z];
  // 马灯
  [x, z] = XZ(-1.75, -2.75); y = height(x, z) - .01; const br = { c: [110, 88, 52], d: [78, 62, 44], edge: .4 }; h.in(x, y, z, .4).cyl(.06, .055, .035, br, .011).in(0, .035, 0).cyl(.036, .036, .085, { c: [255, 196, 104], k: K.GLOW, a: 1 }, .010).out().in(0, .12, 0).cyl(.055, .028, .035, br, .011).out(); for (const a of [0, 1.57, 3.14, 4.71]) h.in(Math.cos(a) * .046, .03, Math.sin(a) * .046).cyl(.004, .004, .1, br, .01, 0).out(); h.tube([[-.05, .14, 0], [-.045, .2, 0], [0, .225, 0], [.045, .2, 0], [.05, .14, 0]], .004, br, .01); h.out(); SPOT.lamp = [x, y + .18, z];
  // 铁皮桶和捞网
  [x, z] = XZ(-2.05, -1.35); y = height(x, z) - .012; h.in(x, y, z).cyl(.10, .125, .21, { c: [112, 128, 134], d: [88, 102, 110], rust: .22, edge: .3 }, .012, 1).in(0, .13, 0).cyl(.112, .112, .002, { c: [44, 62, 66] }, .013, 2).out(); h.tube([[-.122, .2, 0], [-.11, .1, .09], [0, .055, .135], [.11, .1, .09], [.122, .2, 0]], .004, pole, .01); h.out();
  h.seg([x + .12, y + .02, z - .28], [x + .1, y + .28, z + .02], .010, .010, wood, .012, true); h.seg([x + .12, y + .02, z - .28], [x + .16, y - .02, z - .72], .010, .010, wood, .012, true);
  LIGHTS[0].p = SPOT.gauge; LIGHTS[1].p = SPOT.lamp;
}

/* ---------- 碰撞用的石头 ---------- */
export const SOLID = [];
export async function buildWorld(tick) {
  await tick('一层一层垒石头'); setSeed(11); flood();
  const g = new Cloud(1 << 18), h = new Cloud(1 << 17), w = new Cloud(1 << 17); terrain(g);
  await tick('等海藻长起来'); setSeed(23);
  // 大石头：后面的岩堆、章鱼的石缝
  const B = (u, v, rx, ry, rz, dy, sd, s = 1) => { const [x, z] = XZ(u, v), y = height(x, z) + dy; boulder(g, x, y, z, rx, ry, rz, .026, sd); if (s) SOLID.push({ x, z, r: Math.max(rx, rz) * .82 }); };
  B(-4.5, -2.7, .62, .55, .5, .12, 3); B(-4.9, .3, .5, .38, .62, .08, 9); B(-4.1, 2.9, .55, .42, .45, .08, 14); B(-3.55, 3.6, .3, .22, .34, .04, 21); B(-3.5, -3.6, .34, .26, .3, .04, 27);
  B(3.5, -1.5, .42, .3, .36, .04, 33); B(3.7, 1.35, .36, .28, .42, .0, 38); B(4.6, -.6, .5, .36, .4, .05, 44);
  B(P.big.u - .92, P.big.v + .62, .23, .17, .20, .02, 51); B(P.big.u - .93, P.big.v + 1.10, .20, .19, .22, .02, 57); B(P.big.u - 1.02, P.big.v + .86, .30, .085, .22, .235, 61, 0);
  props(h); growth(h, w);
  await tick('算每一片的光'); bake([g, h, w], LIGHTS.slice(0, 2)); return { ground: g, hard: h, veg: w };
}

/* ---------- 人 ---------- */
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
  ;
  return { root, hip, torso, head, arms, legs };
}
