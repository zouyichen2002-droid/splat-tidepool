import * as THREE from 'three';
import { splatMaterial, waterMaterial, toMesh, toTiles, setupGL, GL, Cloud } from './splat.js';
import { buildWorld, buildPerson, poolGeometry, height, pool, SOLID, POOLS, LIGHTS, TEX, N, XZ, UV, LOW, HIGH } from './world.js';
import { buildLife, NOTES } from './creatures.js';

const $ = id => document.getElementById(id), V = (...a) => new THREE.Vector3(...a);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), damp = (r, dt) => 1 - Math.exp(-r * dt), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 天光 ---------- */
const lin = h => new THREE.Color(h).toArray().map(v => -Math.log(1 - Math.min(.98, v)));   // 预先抵消色调映射，让底色准确
const MOOD = {
  dawn: { bg: lin('#4b5a60'), sun: [2.7, 1.75, 1.2], sky: [.27, .35, .41], gnd: [.10, .10, .10], dir: [-.95, .60, -.10], hor: [.86, .60, .50], deep: [.030, .095, .100], gobo: .5, night: .1, cau: .6 },
  day: { bg: lin('#2f5057'), sun: [4.3, 3.6, 2.65], sky: [.21, .31, .37], gnd: [.10, .10, .08], dir: [-.72, .92, .30], hor: [.42, .62, .66], deep: [.012, .110, .120], gobo: .35, night: 0, cau: 1 },
  dusk: { bg: lin('#28334f'), sun: [3.0, 1.12, .52], sky: [.19, .27, .56], gnd: [.10, .10, .16], dir: [-.90, .40, -.34], hor: [1.9, .74, .30], deep: [.016, .045, .100], gobo: .4, night: .35, cau: .5 },
  night: { bg: lin('#0d1720'), sun: [.28, .46, .80], sky: [.050, .085, .150], gnd: [.02, .03, .045], dir: [-.55, .85, -.12], hor: [.15, .25, .36], deep: [.004, .020, .032], gobo: .5, night: 1, cau: .35 }
};
let mood = 'day', cur = structuredClone(MOOD.day), view = 0;

/* ---------- 渲染器与共享参数 ---------- */
const canvas = $('c'), R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
setupGL(R.getContext()); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace;
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...o }), LIN = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
const depthT = (w, h) => new THREE.DepthTexture(w, h, THREE.UnsignedIntType), shRT = s => rt(s, s, { type: THREE.UnsignedByteType, depthTexture: depthT(s, s) });
const RT = { main: rt(4, 4, { depthTexture: depthT(4, 4) }), wet: rt(4, 4), b1: rt(4, 4, LIN), b2: rt(4, 4, LIN), shS: shRT(2048), shD: shRT(512) };
const scr = document.createElement('canvas'); scr.width = 40; scr.height = 24; const sg = scr.getContext('2d'), scrT = new THREE.CanvasTexture(scr); scrT.flipY = false; scrT.generateMipmaps = false; scrT.minFilter = THREE.LinearFilter;
const levT = new THREE.DataTexture(new Float32Array(N * N * 2), N, N, THREE.RGFormat, THREE.FloatType), RNG = 60;
const U = Object.fromEntries(Object.entries({
  uView: V(), uViewW: V(), uRight: V(), uUp: V(), uSun: V(), uSunC: V(), uSky: V(), uGnd: V(), uBg: V(), uDeep: V(), uHor: V(), uBend: V(), uOpen: 1, uWag: 0, uTime: 0, uPx: .03, uScale: 1, uIntro: 0, uGobo: 1, uNight: 0, uSea: LOW, uChop: 1, uWet: .4, uK: .6, uCau: 1, uFat: 1, uRng: RNG,
  uPw: new Float32Array(4), uLp: LIGHTS.map(() => V()), uLc: LIGHTS.map(() => V()), uLr: LIGHTS.map(l => l.r), uSM: new THREE.Matrix4(), uSD: new THREE.Matrix4(),
  uShS: RT.shS.depthTexture, uShD: RT.shD.depthTexture, uScr: scrT, uLev: levT, uCol: RT.main.texture, uDep: RT.main.depthTexture, uMode: 0, uPix: new THREE.Vector2(), uRes: new THREE.Vector2(), uRip: Array.from({ length: 10 }, () => new THREE.Vector4()), uInk: new THREE.Vector4()
}).map(([k, value]) => [k, { value }]));
const mat = splatMaterial(U), shMat = splatMaterial(U, true), scene = new THREE.Scene(), water = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 10 + RNG), lcS = new THREE.OrthographicCamera(-7.6, 7.6, 7.6, -7.6, 1, 50), lcD = new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 1, 40);
lcS.layers.set(0); lcD.layers.set(1); cam.layers.enable(1);

// 全屏后期
const fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene(); fsM.frustumCulled = false; fsS.add(fsM);
const pass = (u, body) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; precision highp int; in vec2 v; out vec4 o; ${GL.BAYER}${body}` });
const CP = pass({ t: { value: RT.main.texture } }, 'uniform sampler2D t; void main(){ o=texelFetch(t,ivec2(gl_FragCoord.xy),0); }');
const BR = pass({ t: { value: RT.wet.texture } }, 'uniform sampler2D t; void main(){ vec3 s=vec3(0); vec2 e=1./vec2(textureSize(t,0)); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec3 c=min(texture(t,v+vec2(i,j)*e*1.3).rgb,vec3(3.5)); float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(1.15,2.6,l);} o=vec4(s/9.,1.); }');
const BL = pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); s+=texture(t,v+d*float(i)).rgb*k; w+=k; } o=vec4(s/w,1.); }');
const FN = pass({ t: { value: RT.wet.texture }, b: { value: RT.b1.texture }, uS: { value: 3 }, uF: { value: new THREE.Vector2() }, uPix: U.uPix, uMode: U.uMode, uBg: U.uBg, uLev: { value: 26 } }, `
uniform sampler2D t,b; uniform vec3 uBg; uniform float uS,uLev; uniform vec2 uF; uniform ivec2 uPix; uniform int uMode;
void main(){ ivec2 p=ivec2(floor(gl_FragCoord.xy/uS+uF+1.)); vec2 sz=vec2(textureSize(t,0)); vec4 C=texelFetch(t,p,0); vec3 c=C.rgb; vec2 q=(vec2(p)+.5)/sz;
  if(uMode==2){ if(C.a<.5) c=vec3(.21,.21,.9); o=vec4(pow(max(c,0.),vec3(1./2.2)),1.); return; }
  if(C.a<.5) c=uBg; c+=texture(b,q).rgb*.45; c=1.-exp(-c);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08); c=pow(max(c,0.),vec3(1./2.2));
  vec2 k=(q-.5)*vec2(1.,.9); c*=1.-.34*smoothstep(.2,.66,dot(k,k)*2.);
  float by=bayer(p+uPix); c=floor(c*uLev+by)/uLev; o=vec4(c,1.); }`);
function blit(m, target) { fsM.material = m; R.setRenderTarget(target); R.render(fsS, fsC); }

/* ---------- 画面尺寸与镜头 ---------- */
const C = { az: Math.PI / 4, azT: Math.PI / 4, el: .64, h: 7.4, hT: 7.4, fz: 1, ox: 0, oz: 0, at: V(0, .4, 0), S: 3, W: 0, H: 0 };
function resize() {
  const d = Math.min(devicePixelRatio || 1, 3), w = Math.max(2, innerWidth * d | 0), h = Math.max(2, innerHeight * d | 0); R.setPixelRatio(1); R.setSize(w, h, false);
  C.S = Math.max(h > 640 ? 2 : 1, Math.round(Math.min(h, w * 1.15) / 540)); C.W = Math.ceil(w / C.S) + 3; C.H = Math.ceil(h / C.S) + 3; RT.main.setSize(C.W, C.H); RT.wet.setSize(C.W, C.H); RT.b1.setSize(C.W >> 1, C.H >> 1); RT.b2.setSize(C.W >> 1, C.H >> 1); U.uRes.value.set(C.W, C.H);
}
addEventListener('resize', resize);
function setCam() {
  const ce = Math.cos(C.el), sn = Math.sin(C.el), sa = Math.sin(C.az), ca = Math.cos(C.az), D = U.uView.value.set(ce * sa, sn, ce * ca), Rt = U.uRight.value.set(ca, 0, -sa), Up = U.uUp.value.crossVectors(D, Rt), port = innerWidth < innerHeight ? (focus ? 1.0 : 1.35) : 1, px = C.h / C.H * port;
  // 水的折射率 1.33：斜着看下去，水里的视线更陡，东西显得更浅
  const sw = ce / 1.33, cw = Math.sqrt(1 - sw * sw); U.uViewW.value.set(sw * sa, cw, sw * ca); U.uK.value = (sw / cw) / (ce / sn);
  const a = C.at.dot(Rt) / px, b = C.at.dot(Up) / px, ia = Math.round(a), ib = Math.round(b), t = C.at.clone().addScaledVector(Rt, (ia - a) * px).addScaledVector(Up, (ib - b) * px);
  U.uPx.value = px; U.uPix.value.set(ia, ib); FN.uniforms.uF.value.set(a - ia, b - ib); FN.uniforms.uS.value = C.S;
  cam.left = -(cam.right = C.W * px / 2); cam.bottom = -(cam.top = C.H * px / 2); cam.position.copy(t).addScaledVector(D, 36); cam.up.set(0, 1, 0); cam.lookAt(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const lightCam = (lc, at, m) => { lc.position.copy(at).addScaledVector(U.uSun.value, lc === lcD ? 18 : 24); lc.lookAt(at); lc.updateMatrixWorld(); m.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); };
// 一组片的法线都落在一个圆锥里；连最偏的那片也背对镜头，就整组跳过。水下的视线更陡，两种都要算
const cones = []; let noCull = false;
const seen = (a, t, D) => Math.cos(Math.max(0, Math.acos(clamp(a.dot(D), -1, 1)) - t)) > -.12;
const cull = on => { for (const m of cones) { const [a, t] = m.userData.cone; m.visible = !on || noCull || view === 1 || U.uScale.value < .96 || seen(a, t, U.uView.value) || seen(a, t, U.uViewW.value); } };
let shDirty = 1, ema = .016, ground = [];
// 慢机器：岩石少画近三成，每片放大一点补上（同一块里的片是打乱的，截断就是均匀变稀）
function lite(v) { U.uFat.value = v ? 1.28 : 1; for (const m of ground) { const g = m.geometry; g.instanceCount = v ? g.attributes.aPos.count * .72 | 0 : g.attributes.aPos.count; } }
function draw() {
  setCam(); scene.updateMatrixWorld(); const F = focus ? U.uPl : pl.pos;
  scene.overrideMaterial = shMat; R.setClearColor(0xffffff, 1);
  if (shDirty) { cull(false); lightCam(lcS, V(0, .2, 0), U.uSM.value); R.setRenderTarget(RT.shS); R.clear(); R.render(scene, lcS); shDirty = 0; }
  lightCam(lcD, V(F.x, F.y + (focus ? 0 : .7), F.z), U.uSD.value); R.setRenderTarget(RT.shD); R.clear(); R.render(scene, lcD); scene.overrideMaterial = null; cull(true);
  R.setClearColor(0, 0); R.setRenderTarget(RT.main); R.clear(); R.render(scene, cam);
  R.setRenderTarget(RT.wet); R.clear(); blit(CP, RT.wet); R.render(water, cam);
  blit(BR, RT.b1); const d = BL.uniforms; d.t.value = RT.b1.texture; d.d.value.set(1.5 / RT.b1.width, 0); blit(BL, RT.b2); d.t.value = RT.b2.texture; d.d.value.set(0, 1.5 / RT.b1.height); blit(BL, RT.b1);
  blit(FN, null);
}
U.uPl = V();

/* ---------- 声音：浪、水滴 ---------- */
const snd = { on: true, ctx: null };
function audio() {
  if (snd.ctx || !snd.on) return; const A = snd.ctx = new (window.AudioContext || window.webkitAudioContext)(), out = snd.out = A.createGain(); out.gain.value = .5; out.connect(A.destination);
  const nb = snd.nb = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .9 + (Math.random() * 2 - 1) * .1; d[i] = l * 3; }
  for (const [f, g0, r, dep] of [[320, .20, .085, .13], [1500, .05, .11, .045]]) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), o = A.createOscillator(), og = A.createGain(); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .5; g.gain.value = g0; o.frequency.value = r; og.gain.value = dep; o.connect(og).connect(g.gain); o.start(); s.connect(b).connect(g).connect(out); s.start(); }
}
function blip(f, t = .1, f2) { const A = snd.ctx; if (!A || !snd.on) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t); g.gain.setValueAtTime(.16, n); g.gain.exponentialRampToValueAtTime(.0001, n + t + .05); o.connect(g).connect(snd.out); o.start(n); o.stop(n + t + .06); }
function splash(v, f = 900, t = .25) { const A = snd.ctx; if (!A || !snd.on) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime; s.buffer = snd.nb; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(b).connect(g).connect(snd.out); s.start(n, Math.random() * 3, t); }

/* ---------- 手记 ---------- */
const KEY = 'splat-tidepool'; let got = new Set(), sayT = 0, lastN = {}; try { got = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* 沙盒里没有存储，就只记这一次 */ }
const say = (s, t = 5) => { $('say').textContent = s; $('say').classList.add('on'); sayT = t; };
function note(k) {
  const n = NOTES.find(n => n.k === k); if (T - (lastN[k] ?? -99) < 6) return; lastN[k] = T; if (got.has(k)) return say(n.a, 5);
  got.add(k); try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch { /* 同上 */ } $('ct').textContent = n.name; $('ca').textContent = n.a; $('cs').textContent = n.s; $('card').classList.add('on'); cardT = 16; $('say').classList.remove('on'); sayT = 0; blip(660, .12, 880); setTimeout(() => blip(990, .2), 130); count(); book();
}
let cardT = 0; const count = () => { $('nb').textContent = `手记 ${got.size} / ${NOTES.length}`; };
function book() { $('list').replaceChildren(...NOTES.map(n => { const li = document.createElement('li'), h = document.createElement('h3'), p = document.createElement('p'), has = got.has(n.k); h.textContent = has ? n.name : '还没见到'; p.textContent = has ? n.a + n.s : n.how; li.className = has ? 'has' : ''; li.append(h, p); return li; })); }

/* ---------- 潮汐 ---------- */
const tide = { s: 0, auto: true, ph: 0, man: 0 }; // s：0 最低，1 最高
function doTide(dt) { if (tide.auto) { tide.ph += dt / 260; tide.s = ss(.12, .92, .5 - .5 * Math.cos(tide.ph * 6.2832)); $('tide').value = Math.round(tide.s * 100); } else tide.s += clamp(tide.man - tide.s, -.12 * dt, .12 * dt); U.uSea.value = lerp(LOW, HIGH, tide.s); U.uWet.value = Math.max(U.uWet.value - dt * .012, U.uSea.value + .04); }
const sea = () => U.uSea.value, wv = (x, z) => { const [u, v] = UV(x, z), t = U.uTime.value; return .030 * Math.sin(u * 1.5 + t * 1.05 + Math.sin(v * .7) * .9) + .016 * Math.sin(u * 3.1 - v * 1.2 + t * 1.7) + .009 * Math.sin(u * 4.6 + v * 2.9 + t * 2.4); }, lvl = (x, z) => Math.max(pool(x, z), sea() + wv(x, z));
function drawScreen(t) { const g = sg; g.fillStyle = '#04140f'; g.fillRect(0, 0, 40, 24); g.fillStyle = '#2c7a5c'; for (let x = 1; x < 39; x += 3) g.fillRect(x, 17, 1, 1); g.fillStyle = '#7fe8b4'; for (let x = 2; x < 38; x++) { const s = tide.auto ? ss(.12, .92, .5 - .5 * Math.cos((tide.ph + (x - 12) / 40) * 6.2832)) : tide.s; g.globalAlpha = x > 12 ? .4 : 1; g.fillRect(x, 19 - Math.round(s * 13), 1, 1); } g.globalAlpha = 1; if (t % 1 < .6) g.fillRect(11, 18 - Math.round(tide.s * 13), 3, 3); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 24; y += 2) g.fillRect(0, y, 40, 1); scrT.needsUpdate = true; }

/* ---------- 走路 ---------- */
const [sx, sz] = XZ(-1.9, .25), pl = { pos: V(sx, 0, sz), yaw: .9, sp: 0, ph: 0, step: 0, to: null, way: [], stuck: 0, cr: 0 }, keys = {}; let man, life, focus = null, going = null;
const depthAt = (x, z) => Math.max(pool(x, z) - height(x, z), sea() - height(x, z));
const blocked = (x, z) => { if (Math.hypot(x, z) > 6.3) return true; const y = height(x, z); if (y < -.95 || pool(x, z) - y > .07 || sea() - y > (pl.ghost ? .8 : .42)) return true; for (const s of SOLID) if (Math.hypot(x - s.x, z - s.z) < s.r + .17) return true; return false; };
const GN = 66, GC = .2, gx = i => (i - GN / 2 + .5) * GC, gi = x => clamp(Math.floor(x / GC + GN / 2), 0, GN - 1);
const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .06); for (let i = 1; i <= n; i++) if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
function route(x, z) {
  const grid = Uint8Array.from({ length: GN * GN }, (_, i) => blocked(gx(i % GN), gx(i / GN | 0)) ? 1 : 0), P = pl.pos, G = new Float32Array(GN * GN).fill(1e9), from = new Int32Array(GN * GN).fill(-1), done = new Uint8Array(GN * GN);
  let s = -1, sd = 1e9; for (let i = 0; i < GN * GN; i++) if (!grid[i]) { const d = (gx(i % GN) - P.x) ** 2 + (gx(i / GN | 0) - P.z) ** 2; if (d < sd) { sd = d; s = i; } } if (s < 0) return [];
  const ex = gi(x), ey = gi(z), H = i => Math.hypot(i % GN - ex, (i / GN | 0) - ey), open = new Set([s]); G[s] = 0; let best = s, bh = 1e9;
  while (open.size) { let c = -1, f = 1e9; for (const i of open) { const v = G[i] + H(i); if (v < f) { f = v; c = i; } } open.delete(c); done[c] = 1; if (H(c) < bh) { bh = H(c); best = c; } if (bh < .5) break;
    const X0 = c % GN, Y0 = c / GN | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = X0 + dx, Y = Y0 + dy, n = Y * GN + X; if ((!dx && !dy) || X < 0 || Y < 0 || X >= GN || Y >= GN || grid[n] || done[n] || (dx && dy && (grid[Y0 * GN + X] || grid[Y * GN + X0]))) continue; const g = G[c] + Math.hypot(dx, dy); if (g < G[n]) { G[n] = g; from[n] = c; open.add(n); } } }
  const pts = []; for (let c = best; c >= 0; c = from[c]) pts.unshift([gx(c % GN), gx(c / GN | 0)]); if (bh < .8 && !blocked(x, z)) pts.push([x, z]);
  const out = []; let a = [P.x, P.z], i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !clear(a, pts[j])) j--; out.push(a = pts[j]); i = j + 1; } return out;
}
const walkTo = (x, z) => { const w = route(x, z); pl.way = w; pl.to = w.length ? w.shift() : null; pl.stuck = 0; };
const poolAt = (x, z, m) => { let b = null, bd = m; const [u, v] = UV(x, z); for (const p of POOLS) { const d = Math.hypot(u - p.u, v - p.v) - (p.ru + p.rv) / 2; if (d < bd) { bd = d; b = p; } } return b; };
function enter(p) { going = p; const [x, z] = XZ(...p.stand); walkTo(x, z); if (!pl.to) arrive(); }
function arrive() { focus = going; going = null; C.fz = 1; C.ox = C.oz = 0; pt.on = false; pt.near = null; ui(); if (!got.size) say('点一下就是碰。滚轮凑近，拖动换个地方看。', 7); }
function leave() { focus = null; going = null; pt.on = false; $('tip').hidden = true; canvas.style.cursor = ''; ui(); }
let near = null; const ui = () => { const p = focus || near; $('act').hidden = !p || !!going; if (p) $('act').textContent = focus ? '站起来（F）' : `蹲下看${p.name}（F）`; document.body.classList.toggle('crouch', !!focus); };
const act = () => { audio(); if (focus) leave(); else if (near) enter(near); };

/* ---------- 手指 ---------- */
const pt = { on: false, x: 0, z: 0, v: 0, sx: 0, sy: 0, near: null, lx: 0, lz: 0, rx: 0, rz: 0 }; let ripI = 0;
const rip = (x, z, a) => { U.uRip.value[ripI++ % 10].set(x, z, U.uTime.value, a); };
const ray = (cx, cy) => cam.position.clone().addScaledVector(U.uRight.value, (cx / innerWidth * 2 - 1) * cam.right).addScaledVector(U.uUp.value, (1 - cy / innerHeight * 2) * cam.top);
const onPlane = (cx, cy, y) => { const o = ray(cx, cy), D = U.uView.value, k = (o.y - y) / D.y; return [o.x - D.x * k, o.z - D.z * k]; };
const E = { pt, rip, note, say, blip, lvl, splash: v => splash(v), now: () => T, ink(x, z) { U.uInk.value.set(x, z, .16, 1); } };
// 生物在屏幕上的位置：水下的要按折射抬高
const scr2 = c => { const l = lvl(c.x, c.z), y = c.y + .02, yy = y < l ? l - (l - y) * U.uK.value : y, d = V(c.x, yy, c.z).sub(cam.position); return [d.dot(U.uRight.value), d.dot(U.uUp.value)]; };
function pickAt(cx, cy) { if (!focus) return null; const o = ray(cx, cy).sub(cam.position), a = o.dot(U.uRight.value), b = o.dot(U.uUp.value); let best = null, bd = 1; for (const c of life.all) { if (c.hidden) continue; const [x, y] = scr2(c), d = Math.hypot(x - a, y - b) / (c.r * .9 + .018); if (d < bd) { bd = d; best = c; } } return best; }
function finger(dt) {
  if (!focus || !pt.on) { pt.v = 0; return; } const L = Math.max(pool(...XZ(focus.u, focus.v)), sea(), focus.dep ? -9 : focus.rim - .12), [x, z] = onPlane(pt.sx, pt.sy, L); pt.v = lerp(pt.v, Math.hypot(x - pt.x, z - pt.z) / Math.max(dt, .004), .35); pt.x = x; pt.z = z;
  if (Math.hypot(x - pt.rx, z - pt.rz) > .16 && lvl(x, z) > height(x, z) + .01) { pt.rx = x; pt.rz = z; rip(x, z, .32); }
  const c = pickAt(pt.sx, pt.sy); if (c !== pt.near) { pt.near = c; canvas.style.cursor = c ? 'pointer' : ''; } $('tip').hidden = !c; if (c) { $('tip').textContent = c.name; $('tip').style.transform = `translate(${clamp(pt.sx + 16, 0, innerWidth - 150)}px,${Math.max(8, pt.sy - 40)}px)`; }
}
function touch(cx, cy) { pt.on = true; pt.sx = cx; pt.sy = cy; finger(.016); const c = pickAt(cx, cy); if (lvl(pt.x, pt.z) > height(pt.x, pt.z)) { rip(pt.x, pt.z, 1); splash(.18, 1400, .12); } if (c) life.poke(c, E); }

/* ---------- 每一步 ---------- */
let T = 0;
function sim(dt, t) {
  U.uTime.value = t; E.t = t; E.dt = dt; E.night = cur.night; doTide(dt); E.sea = sea();
  const P = pl.pos, ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0); let mx = 0, mz = 0;
  if (ix || iy) { if (focus) leave(); going = null; pl.to = null; const c = Math.cos(C.az), s = Math.sin(C.az), l = Math.hypot(ix, iy); mx = (c * ix - s * iy) / l; mz = (-s * ix - c * iy) / l; }
  else if (pl.to) { const dx = pl.to[0] - P.x, dz = pl.to[1] - P.z, l = Math.hypot(dx, dz); if (pl.stuck > .5) { pl.to = null; if (going) arrive(); } else if (l < .06) { pl.to = pl.way.shift() || null; if (!pl.to && going) arrive(); } else { mx = dx / l; mz = dz / l; } }
  if (pl.cr > .25) mx = mz = 0;
  const wd = clamp((lvl(P.x, P.z) - P.y) / .4), want = (mx || mz) ? (keys.shift ? 2.4 : 1.55) * (1 - wd * .45) : 0; pl.sp = lerp(pl.sp, want, damp(10, dt));
  const face = focus ? Math.atan2(XZ(focus.u, focus.v)[0] - P.x, XZ(focus.u, focus.v)[1] - P.z) : mx || mz ? Math.atan2(mx, mz) : pl.yaw, d = ((face - pl.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; pl.yaw += d * damp(focus ? 6 : 11, dt);
  if (mx || mz) { const vx = mx * pl.sp * dt, vz = mz * pl.sp * dt, ox = P.x, oz = P.z, was = blocked(ox, oz), can = (x, z) => !blocked(x, z) || (was && depthAt(x, z) <= depthAt(ox, oz) + .002); if (can(P.x + vx, P.z + vz)) { P.x += vx; P.z += vz; } else { if (can(P.x + vx, P.z)) P.x += vx; if (can(P.x, P.z + vz)) P.z += vz; } pl.stuck = Math.hypot(P.x - ox, P.z - oz) < pl.sp * dt * .25 ? pl.stuck + dt : 0; if (pl.stuck > .15 && !pl.to) pl.sp *= .6; }
  P.y = lerp(P.y, height(P.x, P.z), damp(12, dt)); pl.cr = lerp(pl.cr, focus ? 1 : 0, damp(5, dt)); pl.ph += pl.sp * dt * 4.4; const wk = clamp(pl.sp / 1.4), sn = Math.sin(pl.ph), st = Math.floor(pl.ph / Math.PI);
  if (st !== pl.step && pl.sp > .4) { pl.step = st; if (lvl(P.x, P.z) > P.y + .01) { rip(P.x, P.z, .8); splash(.3, 700, .22); } else splash(.13, 1700, .06); }
  // 潮水没过膝盖就退到高处
  if (sea() - P.y > .36 && !pl.flee) { pl.flee = 1; pl.ghost = 1; if (focus) leave(); going = null; const [x, z] = XZ(-2.75, .4); walkTo(x, z); say('水涨上来了，先退到高处。'); } if (sea() - P.y < .2) pl.flee = pl.ghost = 0; // 被水围住也能蹚出来
  // 姿势
  const m = man, c = pl.cr, k = ss(0, 1, c); m.root.position.copy(P); m.root.rotation.y = pl.yaw; m.hip.position.y = lerp(.8 - .02 * wk + Math.abs(Math.cos(pl.ph)) * .03 * wk, .31, k); m.torso.rotation.x = lerp(.05, .52, k) + Math.sin(t * 1.4) * .008; m.torso.rotation.y = sn * .09 * wk;
  m.legs.forEach(([a, b], i) => { const s = i ? -sn : sn, q = i ? -Math.cos(pl.ph) : Math.cos(pl.ph); a.rotation.x = lerp(-s * .5 * wk, -1.75 - i * .12, k); b.rotation.x = lerp(Math.max(0, q) * .75 * wk + .03, 2.33 + i * .05, k); a.rotation.z = (i ? 1 : -1) * .10 * k * -1; });
  let ay = 0; if (focus && pt.on) ay = clamp(((Math.atan2(pt.x - P.x, pt.z - P.z) - pl.yaw + Math.PI * 5) % 6.28319) - Math.PI, -.8, .8); m.arms.forEach(([a, b], i) => { const s = i ? sn : -sn, r = i ? 1 : 0; a.rotation.x = lerp(-s * .4 * wk, r ? -1.25 - .1 * Math.sin(t * .9) : -.75, k); b.rotation.x = lerp(-.18 - .12 * wk, r ? -.12 : -1.1, k); a.rotation.y = lerp(a.rotation.y, r ? ay * k : 0, damp(7, dt)); });
  m.head.rotation.y = lerp(m.head.rotation.y, ay * .7, damp(5, dt)); m.head.rotation.x = lerp(m.head.rotation.x, k * .12, damp(5, dt));
  // 天光过渡
  const M = MOOD[mood], q = damp(1.8, dt); let mv = 0; for (const f of ['bg', 'sun', 'sky', 'gnd', 'dir', 'hor', 'deep']) for (let i = 0; i < 3; i++) { const e = M[f][i] - cur[f][i]; cur[f][i] += e * q; if (f === 'dir') mv += Math.abs(e); } for (const f of ['gobo', 'night', 'cau']) cur[f] = lerp(cur[f], M[f], q); if (mv > .002) shDirty = 1;
  U.uSun.value.set(...cur.dir).normalize(); for (const [n, f] of [['uSunC', 'sun'], ['uSky', 'sky'], ['uGnd', 'gnd'], ['uBg', 'bg'], ['uHor', 'hor'], ['uDeep', 'deep']]) U[n].value.set(...cur[f]); U.uGobo.value = cur.gobo; U.uNight.value = cur.night; U.uCau.value = cur.cau;
  const lamp = clamp(cur.night * 1.3) * (.94 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3)); U.uPw.value.set([t % 2.4 < .9 ? 1.2 : .1, .12 + lamp, 0, 0]); [.55 + .5 * cur.night, lamp, cur.night * (pt.on && focus ? .8 : 0), ss(.5, 1, cur.night)].forEach((v, i) => U.uLc.value[i].set(...LIGHTS[i].c.map(x => x * v))); U.uLp.value[0].set(...LIGHTS[0].p); U.uLp.value[1].set(...LIGHTS[1].p);
  const fp = focus ? V(...[XZ(focus.u, focus.v)].flatMap(([x, z]) => [x, focus.rim + .72, z])) : V(P.x + Math.sin(pl.yaw) * .7, P.y + 1.35, P.z + Math.cos(pl.yaw) * .7); U.uLp.value[3].lerp(fp, damp(4, dt)); U.uLp.value[2].set(pt.x, lvl(pt.x, pt.z) + .12, pt.z);
  U.uIntro.value = Math.min(1, U.uIntro.value + dt / (calm ? .01 : 3)); U.uMode.value = view; U.uScale.value = lerp(U.uScale.value, view === 1 ? .32 : 1, damp(5, dt)); const ink = U.uInk.value; if (ink.w > 0) { ink.z = Math.min(.55, ink.z + dt * .55); ink.w = Math.max(0, ink.w - dt * .15); }
  // 镜头：走路时看大半个礁石，蹲下时贴近水面
  C.az = lerp(C.az, C.azT, damp(6, dt)); const kk = damp(focus ? 3 : 2.6, dt); let tx, ty, tz, th, te; if (focus) { [tx, tz] = XZ(focus.u - (focus.dep ? .14 : 0), focus.v); const q = clamp((1.25 - C.fz) * 1.4), l = Math.hypot(C.ox, C.oz), mx = focus.rv * q; if (l > mx) { C.ox *= mx / l; C.oz *= mx / l; } tx += C.ox; tz += C.oz; ty = focus.rim; th = focus.h * C.fz; te = focus.el; } else { const f = clamp((C.hT - 3.4) / 5), z = lerp(1, .5, f), [ox, oz] = XZ(.35 * f, 0); tx = P.x * z + ox; ty = P.y * z + .55; tz = P.z * z + oz; th = C.hT; te = .64; } C.at.lerp(V(tx, ty, tz), kk); C.h = lerp(C.h, th, kk); C.el = lerp(C.el, te, kk);
  U.uPl.set(tx, focus ? focus.rim : P.y, tz);
  finger(dt); life.update(E); for (const c of life.all) c.root.visible = !c.hidden;
  if (!focus && !going) { const b = poolAt(P.x, P.z, .75); if (b !== near) { near = b; ui(); } }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (cardT > 0 && (cardT -= dt) <= 0) $('card').classList.remove('on'); drawScreen(t);
}

/* ---------- 输入 ---------- */
const setMood = m => { mood = m; for (const b of $('moods').children) b.setAttribute('aria-pressed', b.dataset.m === m); };
const autoTide = v => { tide.auto = v; $('auto').setAttribute('aria-pressed', v); if (v) tide.ph = Math.acos(clamp(1 - 2 * lerp(.12, .92, tide.s), -1, 1)) / 6.2832; };
$('moods').onclick = e => { const m = e.target.dataset.m; if (m) { audio(); setMood(m); } }; $('act').onclick = act; $('auto').onclick = () => { tide.man = tide.s; autoTide(!tide.auto); }; $('tide').oninput = e => { audio(); autoTide(false); tide.man = e.target.value / 100; };
$('rl').onclick = () => { C.azT -= Math.PI / 4; }; $('rr').onclick = () => { C.azT += Math.PI / 4; };
$('snd').onclick = () => { snd.on = !snd.on; $('snd').setAttribute('aria-pressed', snd.on); audio(); if (snd.out) snd.out.gain.value = snd.on ? .5 : 0; };
const openBook = v => { $('book').hidden = !v; if (v) { book(); $('close').focus(); } else $('nb').focus(); }; $('nb').onclick = () => openBook($('book').hidden); $('close').onclick = () => openBook(false); $('card').onclick = () => { cardT = 0; $('card').classList.remove('on'); };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), tg = e.target.tagName; if (k === 'escape') { if (!$('book').hidden) openBook(false); else if (focus) leave(); return; } if (tg === 'INPUT' || (tg === 'BUTTON' && (k === ' ' || k === 'enter'))) return; keys[k] = 1; audio(); if (e.repeat) return; if (k === 'f' || k === ' ' || k === 'enter') { e.preventDefault(); act(); } if (k === 'q') C.azT -= Math.PI / 4; if (k === 'e') C.azT += Math.PI / 4; if (k >= '1' && k <= '4') view = k - 1; if (k.startsWith('arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const ptr = new Map(); let drag = 0; const zoom = f => { if (focus) C.fz = clamp(C.fz * f, .45, 1.5); else C.hT = clamp(C.hT * f, 3.4, 11); };
canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); drag = 0; canvas.setPointerCapture(e.pointerId); audio(); document.activeElement?.blur?.(); });
canvas.addEventListener('pointermove', e => { if (focus && (e.pointerType === 'mouse' || ptr.size)) { pt.on = true; pt.sx = e.clientX; pt.sy = e.clientY; } const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 2) { const [a, b] = [...ptr.values()], o = Math.hypot(a[0] - b[0], a[1] - b[1]); p[0] = e.clientX; p[1] = e.clientY; zoom(o / Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), 1)); drag = 99; return; } drag += Math.abs(dx) + Math.abs(e.clientY - p[1]); if (drag > 8) { if (focus) { const s = cam.right * 2 / innerWidth, a = -dx * s, b = -dy * s / Math.sin(C.el), sa = Math.sin(C.az), ca = Math.cos(C.az); C.ox += ca * a + sa * b; C.oz += -sa * a + ca * b; } else C.azT -= dx * .006; } p[0] = e.clientX; p[1] = e.clientY; });
const up = e => { if (!ptr.delete(e.pointerId)) return; if (e.pointerType === 'touch') setTimeout(() => { if (!ptr.size) { pt.on = false; $('tip').hidden = true; } }, 900); if (drag > 8 || e.type === 'pointercancel' || e.button) return; tap(e.clientX, e.clientY); };
// 点哪走哪：沿视线从高到低找第一个碰到的地面
function tap(cx, cy) { if (focus) return touch(cx, cy); let hit = null; for (let y = 1.9; y > -1; y -= .02) { const [x, z] = onPlane(cx, cy, y); if (Math.max(height(x, z), pool(x, z), sea()) >= y) { hit = [x, z]; break; } } if (!hit) return; const p = poolAt(...hit, -.12); going = null; p ? enter(p) : walkTo(...hit); ui(); }
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (!ptr.size) { pt.on = false; $('tip').hidden = true; } }); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });

/* ---------- 启动 ---------- */
const tick = s => new Promise(r => { $('load').textContent = s + '……'; setTimeout(r, 30); });
async function start(d = {}) {
  resize(); const w = await buildWorld(tick); let n = 0; levT.image.data.set(TEX()); levT.needsUpdate = true;
  for (const k of ['ground', 'hard', 'veg']) { const g = toTiles(w[k], mat, 0, k === 'ground'); if (k === 'ground') ground = g.children; scene.add(g); n += w[k].n; for (const m of g.children) if (m.userData.cone) cones.push(m); }
  const live = (c, mt) => { n += c.n; const m = toMesh(c, mt); let r = 0; for (let i = 0; i < c.n; i++) r = Math.max(r, Math.hypot(c.f[i * 18], c.f[i * 18 + 1], c.f[i * 18 + 2])); m.geometry.boundingSphere = new THREE.Sphere(V(), r + .1); m.frustumCulled = true; m.layers.set(1); return m; };
  await tick('动物们各就各位'); life = buildLife({ scene, mesh: c => live(c, mat), soft: c => { const u = { uOpen: { value: 1 }, uBend: { value: V() }, uWag: { value: .006 } }, m = live(c, splatMaterial({ ...U, ...u })); m.u = u; return m; } });
  man = buildPerson(c => live(c, mat)); scene.add(man.root);
  const g = new THREE.PlaneGeometry(34, 34, 150, 150).rotateX(-Math.PI / 2), sm = new THREE.Mesh(g, waterMaterial(U, true)), pm = new THREE.Mesh(poolGeometry(), waterMaterial(U, false)); sm.frustumCulled = pm.frustumCulled = false; water.add(sm, pm);
  if (d.pos) { pl.pos.set(...d.pos); setMood(d.mood); got = new Set(d.got); } pl.pos.y = height(pl.pos.x, pl.pos.z); count(); book(); $('count').textContent = `${(n / 1e4).toFixed(0)} 万片泼溅`; sim(.016, 0); draw(); document.body.classList.add('ready');
  window.__G = { sim(fr, dt = 1 / 60) { for (let i = 0; i < fr; i++) sim(dt, T += dt); draw(); }, pl, C, U, R, keys, tide, got, pt, POOLS, SOLID, n, w, setMood, autoTide, walkTo, enter, leave, tap, touch, blocked, height, pool, scr2, get life() { return life; }, get focus() { return focus; }, scene, water, route, set view(v) { view = v; }, set noCull(v) { noCull = v; },
    at(c) { const [a, b] = scr2(c); setCam(); return [(a / cam.right + 1) / 2 * innerWidth, (1 - b / cam.top) / 2 * innerHeight]; },
    snap(p) { focus = p; pl.cr = 1; const [x, z] = XZ(...p.stand); walkTo(x, z); const l = pl.way.pop() || pl.to; pl.to = null; if (l) pl.pos.set(l[0], height(...l), l[1]); ui(); },
    lite, perf(k = 40, dirty = 0) { const g = R.getContext(), b = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < k; i++) { sim(1 / 60, T += 1 / 60); shDirty = +!!dirty; draw(); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return (performance.now() - t0) / k; }, auto: true };
  let last = 0; const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; ema = lerp(ema, dt, .02); if (ema > .042 && U.uFat.value === 1) lite(true); if (__G.auto) { sim(dt, T += dt); draw(); } }; requestAnimationFrame(loop);
}
// 放在 Claude 的网页里改代码时，用它接着上次的位置和手记；别处没有这个对象，直接开始
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ pos: pl.pos.toArray(), mood, got: [...got] }));
const go = d => start(d).catch(e => { console.error(e); $('load').textContent = '这台设备没能启动 WebGL 2，换个浏览器或打开硬件加速再试。'; });
hot?.ready ? hot.ready(go) : go(hot?.data ?? {});
