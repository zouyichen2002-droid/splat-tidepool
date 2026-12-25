import * as THREE from 'three';
import { splatMaterial, waterMaterial, toMesh, toTiles, setupGL, GL, Cloud, K } from './splat.js';
import { NU, NV, V0, V1 } from './grid.js';
import { ZONES, SPOTS, SOLID, buildZone, poolGeometry, height, pool, zoneAt, matAt, TEX, XZ, UV, LOW, HIGH } from './coast.js';
import { blocked as shut, foot, route, refuge } from './walk.js';
import './zones/index.js';
import { makeLife } from './life/kit.js';
import { buildPerson } from './person.js';

const NOTES = ZONES.flatMap(z => z.notes.map(([k, name, how, a, s]) => ({ k, name, how, a, s, zone: z })));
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
const RT = { main: rt(4, 4, { depthTexture: depthT(4, 4) }), wet: rt(4, 4), b1: rt(4, 4, LIN), b2: rt(4, 4, LIN), shS: shRT(2048), shD: shRT(512), tiny: rt(4, 4) };
const scr = document.createElement('canvas'); scr.width = 40; scr.height = 24; const sg = scr.getContext('2d'), scrT = new THREE.CanvasTexture(scr); scrT.flipY = false; scrT.generateMipmaps = false; scrT.minFilter = THREE.LinearFilter;
const levT = new THREE.DataTexture(new Float32Array(NU * NV * 2), NU, NV, THREE.RGFormat, THREE.FloatType), RNG = 60;
const U = Object.fromEntries(Object.entries({
  uView: V(), uViewW: V(), uRight: V(), uUp: V(), uSun: V(), uSunC: V(), uSky: V(), uGnd: V(), uBg: V(), uDeep: V(), uHor: V(), uBend: V(), uOpen: 1, uWag: 0, uTime: 0, uPx: .03, uScale: 1, uIntro: 0, uGobo: 1, uNight: 0, uSea: LOW, uChop: 1, uWet: .4, uK: .6, uCau: 1, uFat: 1, uGrow: 0, uEye: new THREE.Vector2(), uWho: new THREE.Vector4(), uRng: RNG,
  uPw: new Float32Array(4), uLp: Array.from({ length: 6 }, () => V()), uLc: Array.from({ length: 6 }, () => V()), uLr: [1, 1, 1, 1, 1, 2.3], uSM: new THREE.Matrix4(), uSD: new THREE.Matrix4(),
  uShS: RT.shS.depthTexture, uShD: RT.shD.depthTexture, uScr: scrT, uLev: levT, uCol: RT.main.texture, uDep: RT.main.depthTexture, uMode: 0, uPix: new THREE.Vector2(), uRes: new THREE.Vector2(), uRip: Array.from({ length: 10 }, () => new THREE.Vector4()), uInk: new THREE.Vector4()
}).map(([k, value]) => [k, { value }]));
const mat = splatMaterial(U), shMat = splatMaterial(U, true), scene = new THREE.Scene(), water = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 10 + RNG), SH = 9, lcS = new THREE.OrthographicCamera(-SH, SH, SH, -SH, 1, 56), lcD = new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 1, 40);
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
// 影子相机跟着镜头走，每次只挪整数个影子像素，影子边才不会爬
const X3 = V(), Y3 = V();
const lightCam = (lc, at, m, tex) => { lc.position.copy(at).addScaledVector(U.uSun.value, lc === lcD ? 18 : 26); lc.lookAt(at); lc.updateMatrixWorld(); if (tex) { lc.matrixWorld.extractBasis(X3, Y3, D3); const a = at.dot(X3), b = at.dot(Y3); lc.position.addScaledVector(X3, Math.round(a / tex) * tex - a).addScaledVector(Y3, Math.round(b / tex) * tex - b); lc.updateMatrixWorld(); } m.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); }, D3 = V();
// 一组片的法线都落在一个圆锥里；连最偏的那片也背对镜头，就整组跳过。水下的视线更陡，两种都要算
const cones = []; let noCull = false;
const seen = (a, t, D) => Math.cos(Math.max(0, Math.acos(clamp(a.dot(D), -1, 1)) - t)) > -.12;
const cull = on => { for (const m of cones) { const [a, t] = m.userData.cone; m.visible = !on || noCull || view === 1 || U.uScale.value < .96 || seen(a, t, U.uView.value) || seen(a, t, U.uViewW.value); } };
let shDirty = 1, ema = .016, ground = []; const shAt = V(99, 0, 99);
// 慢机器：岩石少画近三成，每片放大一点补上（同一块里的片是打乱的，截断就是均匀变稀）
const thin = m => { const g = m.geometry, n = g.attributes.aPos.count; g.instanceCount = U.uFat.value > 1 ? n * .72 | 0 : n; };
function lite(v) { U.uFat.value = v ? 1.28 : 1; ground.forEach(thin); }
function draw() {
  setCam(); const F = focus ? U.uPl : pl.pos, ev = eyeV(); for (const z of ZONES) if (z.water) z.group.visible = z.water.visible = z.mat.uniforms.uGrow.value > 0 && ev > z.v0 - 13 && ev < z.v1 + 13;
  scene.updateMatrixWorld();
  scene.overrideMaterial = shMat; R.setClearColor(0xffffff, 1);
  const e = U.uEye.value; if (Math.hypot(e.x - shAt.x, e.y - shAt.z) > 1.3) shDirty = 1;
  if (shDirty) { cull(false); shAt.set(e.x, .2, e.y); lightCam(lcS, shAt, U.uSM.value, SH / 1024); const hid = ZONES.filter(z => z.group?.visible && z.mat.uniforms.uGrow.value < .45); for (const z of hid) z.group.visible = false; R.setRenderTarget(RT.shS); R.clear(); R.render(scene, lcS); for (const z of hid) z.group.visible = true; shDirty = 0; }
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
function blip(f, t = .1, f2, v = 1) { const A = snd.ctx; if (!A || !snd.on) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t); v < .5 ? (g.gain.setValueAtTime(.0001, n), g.gain.exponentialRampToValueAtTime(.16 * v, n + t * .3)) : g.gain.setValueAtTime(.16 * v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t + .05); o.connect(g).connect(snd.out); o.start(n); o.stop(n + t + .06); }
function splash(v, f = 900, t = .25) { const A = snd.ctx; if (!A || !snd.on) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime; s.buffer = snd.nb; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(b).connect(g).connect(snd.out); s.start(n, Math.random() * 3, t); }

/* ---------- 手记 ---------- */
const KEY = 'splat-tidepool'; let got = new Set(), sayT = 0, lastN = {}; try { got = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* 沙盒里没有存储，就只记这一次 */ }
// 人站在哪儿也记着，下次打开还在那里；没动就不写
const SPOT = KEY + '-at'; let keepT = 2, kept; try { kept = localStorage.getItem(SPOT); } catch { /* 同上 */ }
const last = () => { try { const p = JSON.parse(kept); return p?.length === 2 && p.every(Number.isFinite) ? p : null; } catch { return null; } };
function keep(dt) { if ((keepT -= dt) > 0) return; keepT = 2; const s = JSON.stringify([+me.u.toFixed(2), +me.v.toFixed(2)]); if (s !== kept) try { localStorage.setItem(SPOT, kept = s); } catch { /* 同上 */ } }
const say = (s, t = 5) => { $('say').textContent = s; $('say').classList.add('on'); sayT = t; };
function note(k) {
  const n = NOTES.find(n => n.k === k); if (T - (lastN[k] ?? -99) < 6) return; lastN[k] = T; if (got.has(k)) return say(n.a, 5);
  got.add(k); try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch { /* 同上 */ } $('ct').textContent = n.name; $('ca').textContent = n.a; $('cs').textContent = n.s; $('card').classList.add('on'); cardT = 16; $('say').classList.remove('on'); sayT = 0; blip(660, .12, 880); setTimeout(() => blip(990, .2), 130); count(); book();
}
let cardT = 0; const count = () => { $('nb').textContent = `手记 ${got.size} / ${NOTES.length}`; };
function book() {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };
  $('list').replaceChildren(...ZONES.flatMap(z => { const L = NOTES.filter(n => n.zone === z), h = el('li', '', 'place'); h.append(el('h3', z.name), el('span', `${L.filter(n => got.has(n.k)).length} / ${L.length}`)); return [h, ...L.map(n => { const has = got.has(n.k), li = el('li', '', has ? 'has' : ''); li.append(el('h3', has ? n.name : '还没见到'), el('p', has ? n.a + n.s : n.how)); return li; })]; }));
}

/* ---------- 潮汐 ---------- */
const tide = { s: 0, auto: true, ph: 0, man: 0 }; // s：0 最低，1 最高
function doTide(dt) { if (tide.auto) { tide.ph += dt / 260; tide.s = ss(.12, .92, .5 - .5 * Math.cos(tide.ph * 6.2832)); $('tide').value = Math.round(tide.s * 100); } else tide.s += clamp(tide.man - tide.s, -.12 * dt, .12 * dt); U.uSea.value = lerp(LOW, HIGH, tide.s); U.uWet.value = Math.max(U.uWet.value - dt * .012, U.uSea.value + .04); }
const sea = () => U.uSea.value, wv = (x, z) => { const [u, v] = UV(x, z), t = U.uTime.value; return .030 * Math.sin(u * 1.5 + t * 1.05 + Math.sin(v * .7) * .9) + .016 * Math.sin(u * 3.1 - v * 1.2 + t * 1.7) + .009 * Math.sin(u * 4.6 + v * 2.9 + t * 2.4) + .10 * Math.exp(-(v - 11.9) * (v - 11.9) * .55 - Math.max(u - 1.5, 0) * .8) * Math.sin(u * .8 + t * 1.05); }, lvl = (x, z) => Math.max(pool(x, z), sea() + wv(x, z));
function drawScreen(t) { const g = sg; g.fillStyle = '#04140f'; g.fillRect(0, 0, 40, 24); g.fillStyle = '#2c7a5c'; for (let x = 1; x < 39; x += 3) g.fillRect(x, 17, 1, 1); g.fillStyle = '#7fe8b4'; for (let x = 2; x < 38; x++) { const s = tide.auto ? ss(.12, .92, .5 - .5 * Math.cos((tide.ph + (x - 12) / 40) * 6.2832)) : tide.s; g.globalAlpha = x > 12 ? .4 : 1; g.fillRect(x, 19 - Math.round(s * 13), 1, 1); } g.globalAlpha = 1; if (t % 1 < .6) g.fillRect(11, 18 - Math.round(tide.s * 13), 3, 3); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 24; y += 2) g.fillRect(0, y, 40, 1); scrT.needsUpdate = true; }

/* ---------- 走路 ---------- */
const [sx, sz] = XZ(-1.9, .25), pl = { pos: V(sx, 0, sz), yaw: .9, sp: 0, ph: 0, step: 0, to: null, way: [], far: 0, still: 0, stuck: 0, cr: 0 }, keys = {}; let man, life, focus = null, going = null;
const eyeV = () => UV(C.at.x, C.at.z)[1], depthAt = (x, z) => Math.max(pool(x, z), sea()) - foot(x, z), deep = () => pl.ghost ? .8 : .42, blocked = (x, z) => shut(x, z, sea(), deep());
function walkTo(x, z) { const w = route(pl.pos.x, pl.pos.z, x, z, sea(), deep()); let a = [pl.pos.x, pl.pos.z]; pl.far = 0; for (const b of w) { pl.far += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } pl.way = w; pl.to = w.length ? w.shift() : null; pl.stuck = 0; }
const poolAt = (x, z, m) => { let b = null, bd = m; const [u, v] = UV(x, z); for (const p of SPOTS) { if (!p.zone.ready) continue; const d = Math.hypot(u - p.u, v - p.v) - (p.ru + p.rv) / 2; if (d < bd) { bd = d; b = p; } } return b; };
function enter(p) { going = p; const [x, z] = XZ(...p.stand); walkTo(x, z); if (!pl.to) arrive(); }
function arrive() { focus = going; going = null; C.fz = 1; C.ox = C.oz = 0; if (focus.az) { C.back = C.azT; C.azT = Math.round((C.azT - Math.PI / 4 - focus.az) / 6.28319) * 6.28319 + Math.PI / 4 + focus.az; } pt.on = false; pt.near = null; ui(); if (!got.size) say('点一下就是碰。滚轮凑近，拖动换个地方看。', 7); }
function leave() { if (focus?.az) C.azT = C.back; focus = null; going = null; pt.on = false; $('tip').hidden = true; canvas.style.cursor = ''; ui(); }
let near = null; const ui = () => { const p = focus || near; $('act').hidden = !p || !!going; if (p) $('act').textContent = focus ? '站起来（F）' : `蹲下看${p.name}（F）`; document.body.classList.toggle('crouch', !!focus); };
const act = () => { audio(); if (focus) leave(); else if (near) enter(near); };

/* ---------- 手指 ---------- */
const pt = { on: false, x: 0, z: 0, v: 0, sx: 0, sy: 0, near: null, lx: 0, lz: 0, rx: 0, rz: 0 }; let ripI = 0;
const rip = (x, z, a) => { U.uRip.value[ripI++ % 10].set(x, z, U.uTime.value, a); };
const ray = (cx, cy) => cam.position.clone().addScaledVector(U.uRight.value, (cx / innerWidth * 2 - 1) * cam.right).addScaledVector(U.uUp.value, (1 - cy / innerHeight * 2) * cam.top);
const onPlane = (cx, cy, y) => { const o = ray(cx, cy), D = U.uView.value, k = (o.y - y) / D.y; return [o.x - D.x * k, o.z - D.z * k]; };
const me = { x: 0, z: 0, u: 0, v: 0, still: 0, focus: null }, touchable = { on: false, x: 0, z: 0, v: 0 }; // 站着的时候手指不算碰到东西
const E = { pt: touchable, me, rip, note, see: k => got.has(k) || note(k), say, blip, lvl, foot, splash: (v, f, t) => splash(v, f, t), now: () => T, rising: 0, ink(x, z) { U.uInk.value.set(x, z, .16, 1); } };
// 生物在屏幕上的位置：水下的要按折射抬高
const scr2 = c => { const l = lvl(c.x, c.z), y = c.y + (c.h || .02), yy = y < l ? l - (l - y) * U.uK.value : y, d = V(c.x, yy, c.z).sub(cam.position); return [d.dot(U.uRight.value), d.dot(U.uUp.value)]; };
// 蹲下时能碰到池子里的；站着时只能指远处的大家伙（鸟、海豹）
function pickAt(cx, cy) { const o = ray(cx, cy).sub(cam.position), a = o.dot(U.uRight.value), b = o.dot(U.uUp.value); let best = null, bd = 1; for (const c of life.all) { if (c.hidden || !c.root.visible || (focus ? c.pid !== focus.id && !c.any : !c.far)) continue; const [x, y] = scr2(c), d = Math.hypot(x - a, y - b) / (c.r * .9 + .018); if (d < bd) { bd = d; best = c; } } return best; }
function finger(dt) {
  if (!pt.on) { pt.v = 0; return; }
  if (focus) {
    const L = Math.max(pool(...XZ(focus.u, focus.v)), sea(), focus.dep ? -9 : focus.rim - .12), [x, z] = onPlane(pt.sx, pt.sy, L); pt.v = lerp(pt.v, Math.hypot(x - pt.x, z - pt.z) / Math.max(dt, .004), .35); pt.x = x; pt.z = z;
    if (Math.hypot(x - pt.rx, z - pt.rz) > .16 && lvl(x, z) > height(x, z) + .01) { pt.rx = x; pt.rz = z; rip(x, z, .32); }
  }
  const c = pickAt(pt.sx, pt.sy); if (c !== pt.near) { pt.near = c; canvas.style.cursor = c ? 'pointer' : ''; } $('tip').hidden = !c; if (c) { $('tip').textContent = c.name; $('tip').style.transform = `translate(${clamp(pt.sx + 16, 0, innerWidth - 150)}px,${Math.max(8, pt.sy - 40)}px)`; }
}
function touch(cx, cy) { pt.on = true; pt.sx = cx; pt.sy = cy; finger(.016); const c = pickAt(cx, cy); if (lvl(pt.x, pt.z) > height(pt.x, pt.z)) { rip(pt.x, pt.z, 1); splash(.18, 1400, .12); } if (c) life.poke(c, E); }

/* ---------- 每一步 ---------- */
let T = 0;
function sim(dt, t) {
  U.uTime.value = t; E.t = t; E.dt = dt; E.night = cur.night; const s0 = sea(); doTide(dt); E.sea = sea(); E.rising = lerp(E.rising, (E.sea - s0) / dt, damp(2, dt)); for (const p of SPOTS) if (p.move && p.zone.ready && p !== focus && p !== going) p.move(p, E.sea);
  const P = pl.pos, ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0); let mx = 0, mz = 0;
  if (ix || iy) { if (focus) leave(); going = null; pl.to = null; const c = Math.cos(C.az), s = Math.sin(C.az), l = Math.hypot(ix, iy); mx = (c * ix - s * iy) / l; mz = (-s * ix - c * iy) / l; }
  else if (pl.to) { const dx = pl.to[0] - P.x, dz = pl.to[1] - P.z, l = Math.hypot(dx, dz); if (pl.stuck > .5) { pl.to = null; if (going) arrive(); } else if (l < .06) { pl.to = pl.way.shift() || null; if (!pl.to && going) arrive(); } else { mx = dx / l; mz = dz / l; } }
  if (pl.cr > .25) mx = mz = 0;
  const wd = clamp((lvl(P.x, P.z) - P.y) / .4), want = (mx || mz) ? (keys.shift || (pl.to && pl.far > 5) ? 2.4 : 1.55) * (1 - wd * .45) : 0; pl.sp = lerp(pl.sp, want, damp(10, dt));
  const face = focus ? Math.atan2(XZ(focus.u, focus.v)[0] - P.x, XZ(focus.u, focus.v)[1] - P.z) : mx || mz ? Math.atan2(mx, mz) : pl.yaw, d = ((face - pl.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; pl.yaw += d * damp(focus ? 6 : 11, dt);
  if (mx || mz) { const vx = mx * pl.sp * dt, vz = mz * pl.sp * dt, ox = P.x, oz = P.z, was = blocked(ox, oz), y0 = foot(ox, oz), can = (x, z) => Math.abs(foot(x, z) - y0) < .36 && (!blocked(x, z) || (was && depthAt(x, z) <= depthAt(ox, oz) + .002)); if (can(P.x + vx, P.z + vz)) { P.x += vx; P.z += vz; } else { if (can(P.x + vx, P.z)) P.x += vx; if (can(P.x, P.z + vz)) P.z += vz; } pl.stuck = Math.hypot(P.x - ox, P.z - oz) < pl.sp * dt * .25 ? pl.stuck + dt : 0; if (pl.stuck > .15 && !pl.to) pl.sp *= .6; }
  P.y = lerp(P.y, foot(P.x, P.z), damp(12, dt)); pl.still = pl.sp > .08 ? 0 : pl.still + dt; [me.u, me.v] = UV(P.x, P.z); me.x = P.x; me.z = P.z; me.y = P.y; me.still = pl.still; me.focus = focus; E.pt = focus ? pt : touchable; pl.cr = lerp(pl.cr, focus ? 1 : 0, damp(5, dt)); pl.ph += pl.sp * dt * 4.4; const wk = clamp(pl.sp / 1.4), sn = Math.sin(pl.ph), st = Math.floor(pl.ph / Math.PI);
  if (st !== pl.step && pl.sp > .4) { pl.step = st; if (lvl(P.x, P.z) > P.y + .01) { rip(P.x, P.z, .8); splash(.3, 700, .22); E.wade = t; } else { splash(.13, 1700, .06); print(st); } }
  // 潮水没过膝盖就退到高处
  if (sea() - P.y > .36 && !pl.flee) { pl.flee = 1; pl.ghost = 1; if (focus) leave(); going = null; const a = refuge(P.x, P.z); if (a) walkTo(...a); say('水涨上来了，先退到高处。'); }
  // 四面都是深水，走不出去：散开，在高处重新拼起来
  if (pl.flee && !pl.to && pl.still > .8 && sea() - P.y > .36) { const a = refuge(P.x, P.z); if (a) { const z = zoneAt(UV(...a)[1]); here = null; travel(z, UV(...a)); } } if (sea() - P.y < .2) pl.flee = pl.ghost = 0; // 被水围住也能蹚出来
  // 姿势
  const m = man, c = pl.cr, k = ss(0, 1, c); m.root.position.copy(P); m.root.rotation.y = pl.yaw; m.hip.position.y = lerp(.8 - .02 * wk + Math.abs(Math.cos(pl.ph)) * .03 * wk, .31, k); m.torso.rotation.x = lerp(.05, .52, k) + Math.sin(t * 1.4) * .008; m.torso.rotation.y = sn * .09 * wk;
  m.legs.forEach(([a, b], i) => { const s = i ? -sn : sn, q = i ? -Math.cos(pl.ph) : Math.cos(pl.ph); a.rotation.x = lerp(-s * .5 * wk, -1.75 - i * .12, k); b.rotation.x = lerp(Math.max(0, q) * .75 * wk + .03, 2.33 + i * .05, k); a.rotation.z = (i ? 1 : -1) * .10 * k * -1; });
  let ay = 0; if (focus && pt.on) ay = clamp(((Math.atan2(pt.x - P.x, pt.z - P.z) - pl.yaw + Math.PI * 5) % 6.28319) - Math.PI, -.8, .8); m.arms.forEach(([a, b], i) => { const s = i ? sn : -sn, r = i ? 1 : 0; a.rotation.x = lerp(-s * .4 * wk, r ? -1.25 - .1 * Math.sin(t * .9) : -.75, k); b.rotation.x = lerp(-.18 - .12 * wk, r ? -.12 : -1.1, k); a.rotation.y = lerp(a.rotation.y, r ? ay * k : 0, damp(7, dt)); });
  m.head.rotation.y = lerp(m.head.rotation.y, ay * .7, damp(5, dt)); m.head.rotation.x = lerp(m.head.rotation.x, k * .12, damp(5, dt));
  // 天光过渡
  const M = MOOD[mood], q = damp(1.8, dt); let mv = 0; for (const f of ['bg', 'sun', 'sky', 'gnd', 'dir', 'hor', 'deep']) for (let i = 0; i < 3; i++) { const e = M[f][i] - cur[f][i]; cur[f][i] += e * q; if (f === 'dir') mv += Math.abs(e); } for (const f of ['gobo', 'night', 'cau']) cur[f] = lerp(cur[f], M[f], q); if (mv > .002) shDirty = 1;
  U.uSun.value.set(...cur.dir).normalize(); for (const [n, f] of [['uSunC', 'sun'], ['uSky', 'sky'], ['uGnd', 'gnd'], ['uBg', 'bg'], ['uHor', 'hor'], ['uDeep', 'deep']]) U[n].value.set(...cur[f]); U.uGobo.value = cur.gobo; U.uNight.value = cur.night; U.uCau.value = cur.cau;
  const flick = .94 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3), lamp = clamp(cur.night * 1.3) * flick, ev = eyeV(); U.uPw.value.set([t % 2.4 < .9 ? 1.2 : .1, .12 + lamp, .5 + .5 * flick, .35 + .8 * lamp]);
  // 相邻两块地的灯用不同的格子，所以站在交界处两边都亮着
  for (const z of ZONES) if (z.ready && Math.abs(ev - z.c) < 13) z.lights.forEach(l => { const o = ZONES[z.i + (ev > z.c ? 2 : -2)]; if (o?.ready && Math.abs(ev - o.c) < Math.abs(ev - z.c)) return; const p = l.lamp ? lamp : l.on(cur.night, t); U.uLp.value[l.slot].set(...l.p); U.uLr.value[l.slot] = l.r; U.uLc.value[l.slot].set(...l.c.map(x => x * p)); });
  U.uLc.value[4].set(.1, .7, 1.1).multiplyScalar(cur.night * (pt.on && focus ? .8 : 0)); U.uLc.value[5].set(3.0, 2.5, 1.7).multiplyScalar(ss(.5, 1, cur.night));
  const fp = focus ? V(...[XZ(focus.u, focus.v)].flatMap(([x, z]) => [x, focus.rim + .72, z])) : V(P.x + Math.sin(pl.yaw) * .7, P.y + 1.35, P.z + Math.cos(pl.yaw) * .7); U.uLp.value[5].lerp(fp, damp(4, dt)); U.uLp.value[4].set(pt.x, lvl(pt.x, pt.z) + .12, pt.z);
  U.uIntro.value = Math.min(1, U.uIntro.value + dt / (calm ? .01 : 3)); U.uGrow.value = U.uIntro.value; grow(dt, ev); U.uMode.value = view; U.uScale.value = lerp(U.uScale.value, view === 1 ? .32 : 1, damp(5, dt)); const ink = U.uInk.value; if (ink.w > 0) { ink.z = Math.min(.55, ink.z + dt * .55); ink.w = Math.max(0, ink.w - dt * .15); }
  // 镜头：走路时看眼前这一片，蹲下时贴近水面
  C.az = lerp(C.az, C.azT, damp(6, dt)); const kk = damp(focus ? 3 : 2.6, dt); let tx, ty, tz, th, te; if (focus) { [tx, tz] = XZ(focus.u - (focus.dep ? .14 : 0), focus.v); const q = clamp((1.25 - C.fz) * 1.4), l = Math.hypot(C.ox, C.oz), mx = focus.rv * q; if (l > mx) { C.ox *= mx / l; C.oz *= mx / l; } tx += C.ox; tz += C.oz; ty = focus.rim; th = focus.h * C.fz; te = focus.el; } else { const f = clamp((C.hT - 3.4) / 5), z = lerp(1, .5, f); [tx, tz] = XZ(me.u * z + .35 * f, me.v); ty = P.y * z + .55; th = C.hT; te = .64; } C.at.lerp(V(tx, ty, tz), kk); C.h = lerp(C.h, th, kk); C.el = lerp(C.el, te, kk);
  U.uPl.set(tx, focus ? focus.rim : P.y, tz); { const [x, z] = XZ(.85, eyeV()), w = U.uWho.value; U.uEye.value.set(x, z); if (focus) w.set(tx, focus.rim + .55, tz, lerp(w.w, focus.h * .55, damp(4, dt))); else w.set(P.x, P.y + .95, P.z, lerp(w.w, .85, damp(4, dt))); }
  finger(dt); life.update(E, eyeV()); arriveAt(zoneAt(me.v)); for (const z of ZONES) if (z.sound && z.shown && Math.abs(me.v - z.c) < 9) z.sound(E, z);
  if (!focus && !going) { const b = poolAt(P.x, P.z, .75); if (b !== near) { near = b; ui(); } }
  wash(); if (titleT > 0 && (titleT -= dt) <= 0) $('place').classList.remove('on'); if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (cardT > 0 && (cardT -= dt) <= 0) $('card').classList.remove('on'); drawScreen(t);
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
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || (focus && ptr.size)) { pt.on = true; pt.sx = e.clientX; pt.sy = e.clientY; } const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 2) { const [a, b] = [...ptr.values()], o = Math.hypot(a[0] - b[0], a[1] - b[1]); p[0] = e.clientX; p[1] = e.clientY; zoom(o / Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), 1)); drag = 99; return; } drag += Math.abs(dx) + Math.abs(e.clientY - p[1]); if (drag > 8) { if (focus) { const s = cam.right * 2 / innerWidth, a = -dx * s, b = -dy * s / Math.sin(C.el), sa = Math.sin(C.az), ca = Math.cos(C.az); C.ox += ca * a + sa * b; C.oz += -sa * a + ca * b; } else C.azT -= dx * .006; } p[0] = e.clientX; p[1] = e.clientY; });
const up = e => { if (!ptr.delete(e.pointerId)) return; if (e.pointerType === 'touch') setTimeout(() => { if (!ptr.size) { pt.on = false; $('tip').hidden = true; } }, 900); if (drag > 8 || e.type === 'pointercancel' || e.button) return; tap(e.clientX, e.clientY); };
// 点哪走哪：沿视线从高到低找第一个碰到的地面
function tap(cx, cy) { if (focus) return touch(cx, cy); const far = pickAt(cx, cy); if (far) { life.poke(far, E); return; } let hit = null; for (let y = 3.4; y > -1; y -= .02) { const [x, z] = onPlane(cx, cy, y); if (Math.max(foot(x, z), pool(x, z), sea()) >= y) { hit = [x, z]; break; } } if (!hit) return; const p = poolAt(...hit, -.12); going = null; p ? enter(p) : walkTo(...hit); ui(); }
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (!ptr.size) { pt.on = false; $('tip').hidden = true; } }); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });

/* ---------- 一块地一块地往外铺 ---------- */
// 先铺脚下这一块，其余的在画面的空当里一小段一小段地做，走近了再长出来
const warm = new THREE.Scene(), queue = []; let job = null, total = 0, here = null, poolMat;
const upload = m => { const f = m.frustumCulled; m.frustumCulled = false; warm.add(m); R.setRenderTarget(RT.tiny); R.render(warm, cam); warm.remove(m); m.frustumCulled = f; };
function* raise(z) {
  const w = yield* buildZone(z); z.mat = splatMaterial({ ...U, uGrow: { value: 0 } }); z.group = new THREE.Group(); z.group.visible = false;
  yield '动物们各就各位'; for (const k of ['ground', 'hard', 'veg']) { total += w[k].n; for (const m of toTiles(w[k], z.mat, 0, k === 'ground')) { if (m) { if (k === 'ground') { ground.push(m); thin(m); } if (m.userData.cone) cones.push(m); upload(m); z.group.add(m); } yield; } w[k] = null; }
  z.water = new THREE.Mesh(poolGeometry(z), poolMat); z.water.visible = false; water.add(z.water); yield; yield* life.populate(z); scene.add(z.group);
  yield; TEX(levT.image.data); levT.needsUpdate = true;
}
function work(ms) { const t0 = performance.now(); do { if (!job) { if (!queue.length) return; queue.sort((a, b) => Math.abs(a.c - me.v) - Math.abs(b.c - me.v)); const z = queue.shift(); job = { z, it: raise(z) }; } if (job.it.next().done) { job.z.ready = true; job = null; strip(); } } while (performance.now() - t0 < ms); }
function grow(dt, ev) { for (const z of ZONES) { if (!z.ready) continue; const g = z.mat.uniforms.uGrow, a = g.value; if (a >= 1 || (!a && Math.max(z.v0 - ev, ev - z.v1) > 8)) continue; g.value = Math.min(1, a + dt / (calm ? .01 : swift ? 1.7 : 3)); z.shown = g.value > .7; if ((a < .45 && g.value >= .45) || g.value === 1) shDirty = 1; } }

/* ---------- 去哪儿 ---------- */
let swift = 0, titleT = 0;
function strip() { $('way').replaceChildren(...ZONES.map(z => { const b = document.createElement('button'); b.textContent = z.name; b.disabled = !z.ready; b.setAttribute('aria-current', z === here); b.onclick = () => { audio(); travel(z); b.blur(); }; return b; })); $('count').textContent = `${(total / 1e4).toFixed(0)} 万片泼溅`; }
function arriveAt(z) { if (z === here || !z.ready || (here && Math.abs(me.v - z.c) > 6.5)) return; const first = !here; here = z; strip(); if (first) return; $('place').textContent = z.name; $('place').classList.add('on'); titleT = 3; }
// 直接过去：眼前的片散开，在那边重新拼起来
function travel(z, to = z.start) { if (!z.ready || z === here) return; if (focus) leave(); going = null; pl.to = null; pl.flee = pl.ghost = 0; swift = 1; put(...to); U.uIntro.value = 0; for (const q of ZONES) if (q.ready) { q.mat.uniforms.uGrow.value = 0; q.shown = false; } splash(.5, 500, 1); arriveAt(z); }
function put(u, v) { const [x, z] = XZ(u, v); pl.pos.set(x, foot(x, z), z); pl.sp = 0; [me.u, me.v] = [u, v]; const [a, b] = XZ(u * .7, v); C.at.set(a, .6, b); shDirty = 1; }

/* ---------- 沙子上的脚印 ---------- */
const PN = 80, prints = new THREE.Group(); let foots, pi = 0; prints.layers.set(2); cam.layers.enable(2);
function print(side) {
  const P = pl.pos, col = ZONES[matAt(P.x, P.z)].soft; if (!col || foot(P.x, P.z) > height(P.x, P.z)) return; const g = foots.geometry.attributes, s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), q = side % 2 ? .075 : -.075, wet = clamp((U.uWet.value + .1 - P.y) * 4), i0 = pi++ % PN * 5;
  for (let k = 0; k < 5; k++) { const a = [-.085, -.03, .03, .075, .1][k], b = q + (k === 4 ? .012 * Math.sign(q) : 0), x = P.x + s * a + c * b, z = P.z + c * a - s * b, i = i0 + k; g.aPos.setXYZ(i, x, height(x, z) + .006, z); g.aT.setXYZW(i, s, 0, c, 0); g.aS.setXYZW(i, .19, k < 2 ? .16 : .19, 1, K.GROUND / 255); g.aC.setXYZW(i, ...col.map(v => v / 255 * (.86 - .1 * wet) * (k === 0 || k === 3 ? .92 : 1)), 0); }
  for (const k of ['aPos', 'aT', 'aS', 'aC']) g[k].needsUpdate = true;
}
// 水一漫过来，脚印就平了
function wash() { const g = foots.geometry.attributes; let hit = 0; for (let k = 0; k < 3; k++) { const i = (T * 60 + k | 0) % PN * 5; if (g.aS.getX(i) > 0 && lvl(g.aPos.getX(i), g.aPos.getZ(i)) > g.aPos.getY(i)) { for (let j = 0; j < 5; j++) g.aS.setX(i + j, 0); hit = 1; } } if (hit) g.aS.needsUpdate = true; }

/* ---------- 启动 ---------- */
async function start(d = {}) {
  resize(); setCam(); const link = ZONES.find(z => z.id === location.hash.slice(1)), at = !link && !d.pos && last(), z0 = link || (d.pos ? zoneAt(UV(d.pos[0], d.pos[2])[1]) : at ? zoneAt(at[1]) : ZONES.find(z => z.id === 'reef')); let n = 0;
  const live = (c, mt) => { n += c.n; const m = toMesh(c, mt); let r = 0; for (let i = 0; i < c.n; i++) r = Math.max(r, Math.hypot(c.f[i * 18], c.f[i * 18 + 1], c.f[i * 18 + 2])); m.geometry.boundingSphere = new THREE.Sphere(V(), r + .1); m.frustumCulled = true; m.layers.set(1); return m; };
  life = makeLife({ scene, mesh: c => live(c, mat), soft: c => { const u = { uOpen: { value: 1 }, uBend: { value: V() }, uWag: { value: .006 } }, m = live(c, splatMaterial({ ...U, ...u })); m.u = u; return m; } }, Object.fromEntries(NOTES.map(n => [n.k, n.name])));
  man = buildPerson(c => live(c, mat)); scene.add(man.root); { const c = new Cloud(PN * 5); for (let i = 0; i < PN * 5; i++) c.push(0, -9, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, K.GROUND, 0); foots = toMesh(c, mat); foots.layers.set(2); scene.add(foots); }
  const g = new THREE.PlaneGeometry(34, 34, 150, 150).rotateX(-Math.PI / 2), sm = new THREE.Mesh(g, waterMaterial(U, true)); sm.frustumCulled = false; water.add(sm); poolMat = waterMaterial(U, false);
  const it = raise(z0); let r, t0 = performance.now(), word = '退潮以后'; while (!(r = it.next()).done) { if (typeof r.value === 'string') word = r.value; if (performance.now() - t0 > 40 && !document.hidden) { $('load').textContent = word + '……'; await new Promise(f => setTimeout(f)); t0 = performance.now(); } } z0.ready = true; queue.push(...ZONES.filter(z => z !== z0));
  if (d.pos) { pl.pos.set(...d.pos); setMood(d.mood); got = new Set(d.got); [me.u, me.v] = UV(pl.pos.x, pl.pos.z); } else if (at && !blocked(...XZ(...at))) put(...at); else if (z0.id !== 'reef') put(...z0.start); else [me.u, me.v] = UV(pl.pos.x, pl.pos.z); pl.pos.y = foot(pl.pos.x, pl.pos.z); C.at.set(...XZ(me.u * .6, me.v).flatMap((x, i) => i ? [.6, x] : [x])); count(); book(); strip(); sim(.016, 0); draw(); document.body.classList.add('ready');
  const seaAt = () => { const k = 34 / 150, e = U.uEye.value; sm.position.set(Math.round(e.x / k) * k, 0, Math.round(e.y / k) * k); };
  window.__G = { sim(fr, dt = 1 / 60) { for (let i = 0; i < fr; i++) sim(dt, T += dt); seaAt(); draw(); }, finish() { while (job || queue.length) work(1e3); }, work, pl, me, C, U, R, keys, tide, got, pt, NOTES, POOLS: SPOTS, ZONES, SOLID, setMood, autoTide, walkTo, enter, leave, tap, touch, travel, put, blocked, foot, height, pool, scr2, XZ, UV, get total() { return total + n; }, get life() { return life; }, get focus() { return focus; }, scene, water, set view(v) { view = v; }, set noCull(v) { noCull = v; },
    at(c) { const [a, b] = scr2(c); setCam(); return [(a / cam.right + 1) / 2 * innerWidth, (1 - b / cam.top) / 2 * innerHeight]; },
    // 测试用：直接蹲到一个地方跟前
    snap(p) { if (focus) leave(); put(...p.stand); going = p; arrive(); pl.cr = 1; }, look(u, v, h) { put(u, v); if (h) C.h = C.hT = h; },
    lite, perf(k = 40, dirty = 0) { const g = R.getContext(), b = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < k; i++) { sim(1 / 60, T += 1 / 60); if (dirty) shDirty = 1; draw(); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return (performance.now() - t0) / k; }, auto: true };
  let was = 0; const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - was) / 1000 || .016); was = now; ema = lerp(ema, dt, .02); if (ema > .036 && U.uFat.value === 1 && !job) lite(true); if (__G.auto) { sim(dt, T += dt); seaAt(); draw(); keep(dt); if (job || queue.length) work(ema > .025 ? 9 : 5); } }; requestAnimationFrame(loop);
}
// 放在 Claude 的网页里改代码时，用它接着上次的位置和手记；别处没有这个对象，直接开始
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ pos: pl.pos.toArray(), mood, got: [...got] }));
const go = d => start(d).catch(e => { console.error(e); $('load').textContent = '这台设备没能启动 WebGL 2，换个浏览器或打开硬件加速再试。'; });
hot?.ready ? hot.ready(go) : go(hot?.data ?? {});
