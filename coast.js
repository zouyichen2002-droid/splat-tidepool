// 一整条海岸：坐标、高度网格、水位，和「一块一块往上接」的规则。每块地长什么样写在 zones/ 里。
import * as THREE from 'three';
import { Cloud, K, rnd, rr, noise, fbm, sm, setSeed, bake } from './splat.js';
import { CELL, NU, NV, U0, V0, V1, ZW } from './grid.js';

/* ---------- 坐标：u 朝镜头（朝海），v 朝右 ---------- */
export const XZ = (u, v) => [(u + v) * .70711, (u - v) * .70711], UV = (x, z) => [(x + z) * .70711, (x - z) * .70711];
export const LOW = -.62, HIGH = .52;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// 折线剖面：[[u, 高度], …]，点与点之间平滑过去
export const profile = P => u => { if (u <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (u < P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i], t = (u - a) / (c - a); return b + (d - b) * t * t * (3 - 2 * t); } return P[P.length - 1][1]; };

/* ---------- 一块块地，从左到右。由 zones/index.js 填进来 ---------- */
// 每块地：id name，raw(x,z,u,v) 高度，tint(x,y,z,ny,水位,u,v) 颜色，grain(o,x,z,u,v,y) 细纹，spots 能蹲下看的地方，lights 固定的灯（最多两盏），build(g,h,w) 摆东西
export const ZONES = [], SPOTS = [], SOLID = [], DECKS = [];
export function join(list) { list.forEach((z, i) => { z.i = i; z.v0 = V0 + ZW * i; z.v1 = z.v0 + ZW; z.c = z.v0 + ZW / 2; z.ready = z.shown = false; for (const s of z.spots) { s.zone = z; SPOTS.push(s); } z.lights.forEach((l, k) => { l.slot = i % 2 * 2 + k; }); ZONES.push(z); }); }
export const zoneAt = v => ZONES[clamp(Math.floor((v - V0) / ZW), 0, ZONES.length - 1)];
// 两块地的交界不是一条直线。返回 [左边是第几块, 右边那块占多少]
const wob = (x, z) => (noise(x * .5, 11, z * .5) - .5) * 2.4 + (noise(x * 1.7, 12, z * 1.7) - .5) * .8;
export function blend(x, z, v) { const d = (v - V0) / ZW, f = d - Math.floor(d); if (f > .24 && f < .76) return [clamp(Math.floor(d), 0, ZONES.length - 1), 0]; const w = (v + wob(x, z) - V0) / ZW, k = Math.round(w) - 1, n = ZONES.length; if (k < 0) return [0, 0]; if (k >= n - 1) return [n - 1, 0]; const t = sm(-.11, .11, w - k - 1); return t >= 1 ? [k + 1, 0] : [k, t]; }
export const matAt = (x, z, v = UV(x, z)[1]) => { const [k, t] = blend(x, z, v); return t > .5 + (noise(x * 2.6, 13, z * 2.6) - .5) * .5 ? k + 1 : k; };
// 沙子挂不住陡坡：交界处坡一陡就露出旁边那块地的石头
const steep = (x, z, v, ny) => { const k = matAt(x, z, v); if (ny > .84 || ZONES[k].rock) return k; const [a, t] = blend(x, z, v); return t <= 0 ? k : ZONES[a].rock ? a : ZONES[a + 1].rock ? a + 1 : k; };
export const rocky = (x, z) => !!ZONES[matAt(x, z)].rock;
function raw(x, z) {
  const [u, v] = UV(x, z), [k, t] = blend(x, z, v); let h = ZONES[k].raw(x, z, u, v); if (t > 0) h += (ZONES[k + 1].raw(x, z, u, v) - h) * t;
  if (u < -6.1) h = lerp(h, Math.min(h, -1.7), sm(-6.15, -6.85, u)); // 背后也斜下去，转过镜头看不到切口
  const e = Math.min(v - V0, V1 - v) + wob(x, z) * .5; return e < 2.4 ? lerp(h, Math.min(h, -1.7), sm(2.4, .5, e)) : h; // 整条海岸的两头沉进海里
}

/* ---------- 高度和水位 ---------- */
export const H = new Float32Array(NU * NV).fill(-3), LEV = new Float32Array(NU * NV).fill(-9); const row = new Uint8Array(NV);
export const TEX = t => { for (let i = 0; i < NU * NV; i++) { t[i * 2] = LEV[i]; t[i * 2 + 1] = H[i]; } };
const uAt = i => U0 + (i + .5) * CELL, vAt = j => V0 + (j + .5) * CELL;
export function height(x, z) { const a = clamp(((x + z) * .70711 - U0) / CELL - .5, 0, NU - 1.001), b = clamp(((x - z) * .70711 - V0) / CELL - .5, 0, NV - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, o = j * NU + i; return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + NU] * (1 - u) + H[o + NU + 1] * u) * v; }
export const pool = (x, z) => LEV[clamp(((x - z) * .70711 - V0) / CELL | 0, 0, NV - 1) * NU + clamp(((x + z) * .70711 - U0) / CELL | 0, 0, NU - 1)];
export function normal(x, z, e = .05) { return new THREE.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); }
export const near = (x, z, m = 1) => { const [u, v] = UV(x, z); return SPOTS.some(p => p.dep && Math.abs(v - p.v) < 9 && Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) < m); };

// 小顶堆，灌水和找路都用它
export class Heap {
  constructor(n) { this.k = new Float64Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(k, v) { let i = this.n++; if (i >= this.k.length) { const a = new Float64Array(i * 2), b = new Int32Array(i * 2); a.set(this.k); b.set(this.v); this.k = a; this.v = b; } while (i) { const p = i - 1 >> 1; if (this.k[p] <= k) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; } this.k[i] = k; this.v[i] = v; }
  pop() { const { k, v } = this, top = v[0], n = --this.n; this.key = k[0]; if (n) { const a = k[n], b = v[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= a) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = a; v[i] = b; } return top; }
}
/* 从海边往里「灌水」：到一个点必须翻过的最低石坎，就是那里能留住的水位 */
function* flood(z) {
  const M = Math.round(1.4 / CELL), a = Math.round((z.v0 - V0) / CELL), b = Math.round((z.v1 - V0) / CELL), j0 = Math.max(0, a - M), n = Math.min(NV, b + M) - j0, S = NU * n;
  for (let j = j0; j < j0 + n; j++) { if (row[j]) continue; row[j] = 1; const v = vAt(j); for (let i = 0; i < NU; i++) { const [x, y] = XZ(uAt(i), v); H[j * NU + i] = raw(x, y); } if (j % 2) yield; }
  const h = H.subarray(j0 * NU, (j0 + n) * NU), F = new Float32Array(S).fill(1e9), hp = new Heap(8192);
  const seed = c => { if (F[c] > 1e8) { F[c] = h[c]; hp.push(h[c], c); } }; for (let i = 0; i < NU; i++) { seed(i); seed((n - 1) * NU + i); } for (let j = 0; j < n; j++) { seed(j * NU); seed(j * NU + NU - 1); }
  let it = 0; const D = [1, -1, NU, -NU]; while (hp.n) { if (++it % 3000 === 0) yield; const c = hp.pop(), v = hp.key; if (v > F[c]) continue; const x = c % NU; for (let d = 0; d < 4; d++) { if ((d === 0 && x === NU - 1) || (d === 1 && !x)) continue; const m = c + D[d]; if (m < 0 || m >= S) continue; const w = v > h[m] ? v : h[m]; if (w < F[m]) { F[m] = w; hp.push(w, m); } } }
  // 连成片的才算水池，太浅太小的不要
  const seen = new Uint8Array(S); let L = new Float32Array(S).fill(-9); yield;
  for (let s = 0; s < S; s++) {
    if (s % 40000 === 0) yield; if (seen[s] || F[s] - h[s] < .006) continue; const q = [s], l = F[s]; seen[s] = 1; let mx = 0;
    for (let k = 0; k < q.length; k++) { const c = q[k]; mx = Math.max(mx, F[c] - h[c]); for (const d of D) { const m = c + d; if (m >= 0 && m < S && !seen[m] && F[m] - h[m] >= .006 && Math.abs(F[m] - l) < .002) { seen[m] = 1; q.push(m); } } }
    if (mx < .045 || q.length < 90) continue; for (const c of q) L[c] = l - .008;
  }
  // 往岸上多铺几格，让水面能碰到石头；下坡的方向不铺，免得悬空
  for (let r = 0; r < 3; r++) { yield; const o = L.slice(); for (let c = NU; c < S - NU; c++) if (o[c] < -8) for (const d of D) if (o[c + d] > -8 && h[c] >= o[c + d] - .004) { L[c] = o[c + d]; break; } }
  LEV.set(L.subarray((a - j0) * NU, (b - j0) * NU), a * NU);
}
export function poolGeometry(zn) { // 每个池子一层平的水面，按行合并
  const p = [], ix = [], a = Math.round((zn.v0 - V0) / CELL), b = Math.round((zn.v1 - V0) / CELL);
  for (let j = a; j < b; j++) for (let i = 0; i < NU; i++) { const L = LEV[j * NU + i]; if (L < -8) continue; let e = i; while (e < NU && LEV[j * NU + e] === L) e++; const n = p.length / 3, u0 = U0 + i * CELL, u1 = U0 + e * CELL, v0 = V0 + j * CELL, v1 = v0 + CELL; for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { const [x, z] = XZ(u, v); p.push(x, L, z); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); i = e - 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}

/* ---------- 石头上一层一层的颜色：地衣、藤壶、藻。几块石头地共用 ---------- */
// 藤壶带的范围：底色和长在上面的东西用同一张遮罩，远看才是一整片
export const barn = (x, y, z) => { const j = y + (noise(x * 1.6, 2, z * 1.6) - .5) * .2; return sm(.36, .42, j) * sm(.84, .74, j) * sm(.515, .545, fbm(x * 1.5 + 3, 4, z * 1.5) + (noise(x * 9, 1, z * 9) - .5) * .07); };
export function bands(c, x, y, z, ny, lv, b = fbm(x * 2.1 + 9, y * 5, z * 2.1), mus = 0) {
  const sl = 1 - ny, j = y + (noise(x * 1.6, 2, z * 1.6) - .5) * .22, m = noise(x * 2.7, y * 2, z * 2.7 + 5), m2 = noise(x * 6.1, y * 6, z * 6.1) * .65 + noise(x * 17, y * 17, z * 17) * .35;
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
  } else if (y > 0 && mus > .3) c = [30, 32, 44]; else if (y < -.15) c = mix(c, [150, 84, 100], sm(-.2, -.5, j) * sm(.45, .58, m) * .8);
  return c;
}
// 层状的砂岩：礁石本来的颜色
export function sandstone(x, y, z, ny) {
  const a = fbm(x * .8, y * 2.2, z * .8), b = fbm(x * 2.1 + 9, y * 5, z * 2.1); let c = mix([82, 77, 76], [116, 105, 93], sm(.35, .65, a)); c = mix(c, [58, 58, 66], sm(.50, .68, b) * .75); c = mix(c, [44, 41, 45], sm(.10, .36, 1 - ny) * .72);
  const l = ((y + .055 * UV(x, z)[1]) / .036 + noise(x * 2, 1, z * 2) * 2.4) % 1; if ((l + 1) % 1 < .22) c = mix(c, [58, 54, 56], .38); return [c, b];
}

/* ---------- 铺地面 ---------- */
const O = {}, bump = (o, x, z) => { o.bx = (noise(x * 14, 3, z * 14) - .5) * .56; o.bz = (noise(x * 14 + 40, 3, z * 14) - .5) * .56; };
function* terrain(g, zn) {
  const S0 = .033, e = .02, Q = .70711;
  for (let v = zn.v0; v < zn.v1 - .001; v += S0) {
    yield; for (let u = -6.9; u < 6.9; u += S0) {
      const [x, z] = XZ(u, v), h0 = height(x, z); if (h0 < -1.42 || zn.own?.(x, z, u, v)) continue; const deep = h0 < -.85, D = near(x, z, 1.2) ? 2 : 1, sp = S0 / D; if (deep && (Math.round(u / S0) + Math.round(v / S0)) % 2) continue; // 深处隔着水，片大一点看不出来
      for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) {
        const U = u + (a + .5) * sp, V = v + (b + .5) * sp, X = (U + V) * Q, Z = (U - V) * Q, gx = (height(X + e, Z) - height(X - e, Z)) / (2 * e), gz = (height(X, Z + e) - height(X, Z - e)) / (2 * e), gl = Math.hypot(gx, gz), n = Math.min(60, Math.max(1, Math.ceil(Math.sqrt(1 + gl * gl) / 1.05))), nl = 1 / Math.sqrt(1 + gl * gl);
        for (let k = 0; k < n; k++) {
          const t = ((k + .5) / n - .5) * sp, px = X + (gl ? gx / gl : 0) * t + rr(-.15, .15) * sp, pz = Z + (gl ? gz / gl : 0) * t + rr(-.15, .15) * sp, py = height(px, pz), pv = (px - pz) * Q, zk = ZONES[steep(px, pz, pv, nl)];
          // 细碎的凹凸只改法线，不改位置
          O.su = O.sv = 1; O.along = 0; (zk.grain || bump)(O, px, pz, U, pv, py); let nx = -gx * nl + O.bx, ny = nl, nz = -gz * nl + O.bz; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
          let tx = 1, ty = 0, tz = 0; if (gl > .15 && !O.along) { tx = -gz / gl; tz = gx / gl; } else { if (O.along) { tx = Q; tz = -Q; } const q = nx * tx + nz * tz; tx -= nx * q; ty -= ny * q; tz -= nz * q; const m = Math.hypot(tx, ty, tz); tx /= m; ty /= m; tz /= m; }
          const c = zk.tint(px, py, pz, nl, pool(px, pz), U, pv), j = zk.rock ? .95 + rnd() * .1 : .985 + rnd() * .03; g.push(px, py, pz, nx, ny, nz, tx, ty, tz, sp * (deep ? 1.6 : 1.05) * O.su, sp * (deep ? 1.5 : n > 1 ? .95 : 1.05) * O.sv, c[0] * j, c[1] * j, c[2] * j, 0, K.HARD, 0);
        }
      }
    }
  }
}

/* ---------- 摆东西用的小工具 ---------- */
// 在 (x,z) 的石面上立一个局部坐标系，y 轴朝石面外
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
export function stick(c, x, z, dy, yaw, f, y) {
  const n = normal(x, z, .03), q = new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw)), p = new THREE.Vector3(x, y ?? height(x, z), z).addScaledVector(n, dy);
  c.st.push(c.m.clone()); c.m.compose(p, q, ONE); f(c); c.out();
}
// 圆石头：球面按噪声推出棱角。col 给了就用它上色（会动的石头），没给就按那块地的石头色
export function boulder(c, x, y, z, rx, ry, rz, sp, sd, col) {
  const nn = Math.round(4 * Math.PI * Math.pow((rx * ry * rz), 2 / 3) / sp / sp * 1.2), R = (a, b, d) => .74 + .44 * noise(a * 1.5 + sd, b * 1.5, d * 1.5) + .10 * noise(a * 4 + sd, b * 4, d * 4), zk = !col && ZONES[matAt(x, z)], [u, v] = UV(x, z), tint = col ? 0 : (zk.stone || zk.tint);
  for (let i = 0; i < nn; i++) {
    const b = 1 - 2 * (i + .5) / nn, r = Math.sqrt(1 - b * b), an = i * 2.39996, a = Math.cos(an) * r, d = Math.sin(an) * r, q = R(a, b, d); if (!col && y + b * ry * q < height(x + a * rx * q, z + d * rz * q) - .03) continue;
    const e = .12; let nx = a / rx + (R(a - e, b, d) - R(a + e, b, d)) / rx * 2.2, ny = b / ry + (R(a, b - e, d) - R(a, b + e, d)) / ry * 2.2, nz = d / rz + (R(a, b, d - e) - R(a, b, d + e)) / rz * 2.2; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    let tx = -nz, tz = nx; const m = Math.hypot(tx, tz) || 1; tx = tx / m || 1; tz /= m; const X = x + a * rx * q, Y = y + b * ry * q, Z = z + d * rz * q, k = col ? col(a, b, d) : tint(X, Y, Z, Math.max(.6, ny), pool(X, Z), u, v), j = .94 + rnd() * .12;
    c.push(X, Y, Z, nx, ny, nz, tx, 0, tz, sp * 1.12, sp * 1.12, k[0] * j, k[1] * j, k[2] * j, 0, col ? K.BODY : K.HARD, 0);
  }
}
// 放一块挡路的大石头
export const rockAt = (g, u, v, rx, ry, rz, dy, sd, solid = 1) => { const [x, z] = XZ(u, v), y = height(x, z) + dy; boulder(g, x, y, z, rx, ry, rz, .026, sd); if (solid) SOLID.push({ x, z, r: Math.max(rx, rz) * .82 }); };
// 能走的板子：从 a 到 b（uv 坐标），半宽 w，两头的高度
export const deck = (a, b, w, y0, y1 = y0) => DECKS.push({ a, b, w, y0, y1, l: Math.hypot(b[0] - a[0], b[1] - a[1]) });

/* ---------- 盖一块地。一小段一小段地做，每次 yield 都可以先去画一帧 ---------- */
export function* buildZone(z) {
  yield '一层一层垒石头'; yield* flood(z); setSeed(11 + z.i * 100); const g = new Cloud(1 << 18), h = new Cloud(1 << 17), w = new Cloud(1 << 17); yield* terrain(g, z);
  yield '等海藻长起来'; setSeed(23 + z.i * 100); yield* z.build(g, h, w);
  yield '算每一片的光'; yield* bake([g, h, w], z.lights, z.v0, z.v1, (u, v) => { const [x, y] = XZ(u, v); return height(x, y); }); return { ground: g, hard: h, veg: w };
}
