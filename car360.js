/* Restauració — el SEAT 1430 SLN del taller, càmera fixa: amb el scroll
   cada peça arriba volant i s'enganxa (pum!): diagnosi → xapa → rodes → para-xocs → pintura → llums/vidres → retolació SLN */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const section = document.querySelector('.resto');
const canvas = document.querySelector('.resto__canvas');
const pctEl = document.querySelector('.resto__pct');
const steps = [...document.querySelectorAll('.resto__list li')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const target = new THREE.Vector3(0, 0.62, 0);

scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x0a1640, 0.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(4, 7, 5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
scene.add(key);
const rim = new THREE.DirectionalLight(0x3b6bff, 2.5); rim.position.set(-6, 3, -5); scene.add(rim);
const amberLight = new THREE.PointLight(0xffa21a, 0, 6); amberLight.position.set(3.2, 0.8, 0); scene.add(amberLight);

/* floor */
const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: 0.45 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xdf9600, transparent: true, opacity: 0.5 });
const ring = new THREE.Mesh(new THREE.RingGeometry(2.95, 2.97, 128), ringMat);
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.405, 128), new THREE.MeshBasicMaterial({ color: 0xdce6ff, transparent: true, opacity: 0.15 }));
ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.002; scene.add(ring2);

/* ---------- textures ---------- */
function rustTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  for (let i = 0; i < 140; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 8 + rnd() * 70;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const hue = 18 + rnd() * 14, l = 18 + rnd() * 22;
    grad.addColorStop(0, `hsla(${hue},70%,${l}%,${0.55 + rnd() * 0.4})`);
    grad.addColorStop(1, `hsla(${hue},60%,${l}%,0)`);
    g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(40,22,10,.6)';
  for (let i = 0; i < 60; i++) {
    g.lineWidth = 0.5 + rnd() * 1.5; g.beginPath();
    const x = rnd() * 512, y = rnd() * 512; g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 120, y + (rnd() - 0.5) * 30); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.45, 0.9); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function decalTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#00195A';
  g.fillRect(0, 196, 1024, 18);
  g.font = 'italic 700 170px "Space Grotesk", Arial, sans-serif';
  g.fillText('SLN', 40, 170);
  g.font = '500 44px "Space Grotesk", Arial, sans-serif';
  g.fillText('SALINAS AUTOMOCIÓ', 420, 120);
  g.font = '400 30px "JetBrains Mono", monospace';
  g.fillText('IGUALADA · DES DE 1998', 420, 168);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* ---------- materials ---------- */
const WORN = new THREE.Color('#8f846f'), PRIMER = new THREE.Color('#6c7079'), WHITE = new THREE.Color('#f4f3ee');
const paint = new THREE.MeshPhysicalMaterial({ color: WORN.clone(), roughness: 0.85, metalness: 0.1, clearcoat: 0, clearcoatRoughness: 0.15 });
const rustMat = new THREE.MeshStandardMaterial({ map: rustTexture(), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const glass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#6d7058'), roughness: 0.9, metalness: 0, transparent: true, opacity: 0.92 });
const chrome = new THREE.MeshStandardMaterial({ color: new THREE.Color('#6b5a48'), metalness: 0.6, roughness: 0.8 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.95 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.6 });
const lampMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0, roughness: 0.3 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0x3a0a0a, emissive: 0xff2a2a, emissiveIntensity: 0, roughness: 0.4 });
const decalMat = new THREE.MeshStandardMaterial({ map: decalTexture(), transparent: true, opacity: 0, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });

/* ---------- the car (boxy 70s saloon, length ≈ 4.2) ---------- */
const car = new THREE.Group(); scene.add(car);
const chassis = new THREE.Group(); car.add(chassis);
const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };

const WX = 1.25, WR = 0.32, WY = 0.32, WZ = 0.74;
const body = new THREE.Shape();
body.moveTo(-2.1, 0.3);
body.lineTo(-WX - 0.42, 0.3); body.absarc(-WX, WY, 0.42, Math.PI, 0, true);
body.lineTo(WX - 0.42, 0.3);  body.absarc(WX, WY, 0.42, Math.PI, 0, true);
body.lineTo(2.1, 0.3); body.lineTo(2.13, 0.64); body.lineTo(2.06, 0.82);
body.lineTo(0.78, 0.87); body.lineTo(-1.42, 0.87); body.lineTo(-2.06, 0.84); body.lineTo(-2.13, 0.62);
body.closePath();
const bodyGeo = new THREE.ExtrudeGeometry(body, { depth: 1.56, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 });
bodyGeo.translate(0, 0, -0.78);
chassis.add(shadowy(new THREE.Mesh(bodyGeo, paint)));
chassis.add(new THREE.Mesh(bodyGeo, rustMat));

const house = new THREE.Shape();
house.moveTo(0.74, 0.87); house.lineTo(0.3, 1.3); house.lineTo(-1.02, 1.3); house.lineTo(-1.38, 0.87); house.closePath();
const houseGeo = new THREE.ExtrudeGeometry(house, { depth: 1.38, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
houseGeo.translate(0, 0, -0.69);
chassis.add(shadowy(new THREE.Mesh(houseGeo, glass)));
const roofGeo = new THREE.BoxGeometry(1.36, 0.05, 1.44); roofGeo.translate(-0.36, 1.33, 0);
chassis.add(shadowy(new THREE.Mesh(roofGeo, paint)));
chassis.add(new THREE.Mesh(roofGeo, rustMat));
// pillars
const pillar = (x1, y1, x2, y2, z) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), paint);
  m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  return shadowy(m);
};
[-0.71, 0.71].forEach(z => {
  chassis.add(pillar(0.74, 0.87, 0.3, 1.31, z), pillar(-1.38, 0.87, -1.02, 1.31, z), pillar(-0.38, 0.87, -0.38, 1.31, z));
});

// grille + lamps
const grille = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.62), darkMat); grille.position.set(2.15, 0.62, 0); chassis.add(grille);
const lamps = [];
[-0.62, -0.43, 0.43, 0.62].forEach(z => {
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24), lampMat);
  l.rotation.z = Math.PI / 2; l.position.set(2.15, 0.62, z); chassis.add(l); lamps.push(l);
});
[-0.6, 0.6].forEach(z => {
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.26), tailMat); t.position.set(-2.16, 0.64, z); chassis.add(t);
});

// bumpers (front one hangs loose at the start)
const rearBumper = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.7), chrome)); rearBumper.position.set(-2.2, 0.4, 0); chassis.add(rearBumper);
const frontPivot = new THREE.Group(); frontPivot.position.set(2.2, 0.4, -0.85); chassis.add(frontPivot);
const frontBumper = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.7), chrome)); frontBumper.position.z = 0.85; frontPivot.add(frontBumper);

// SLN livery on both doors
[1, -1].forEach(s => {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.475), decalMat);
  d.position.set(-0.2, 0.6, s * (0.78 + 0.052)); if (s < 0) d.rotation.y = Math.PI;
  chassis.add(d);
});

// wheels
function wheel() {
  const g = new THREE.Group();
  const tyre = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.22, 32), tyreMat)); tyre.rotation.x = Math.PI / 2; g.add(tyre);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.23, 24), chrome); rim.rotation.x = Math.PI / 2; g.add(rim);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.02, 24), chrome); cap.rotation.x = Math.PI / 2; cap.position.z = 0.12; g.add(cap);
  g.userData = { tyre, cap };
  return g;
}
const wheels = [[WX, WZ], [WX, -WZ], [-WX, WZ], [-WX, -WZ]].map(([x, z]) => {
  const w = wheel(); w.position.set(x, WY, z); if (z < 0) w.rotation.y = Math.PI; car.add(w); return w;
});
const looseWheel = wheels[0];                  // front-left: off the car at the start
const flatWheel = wheels[3];                   // rear-right: flat tyre
const LOOSE_FROM = new THREE.Vector3(2.55, 0.11, 1.75);
const LOOSE_TO = looseWheel.position.clone();

// diagnosis scan ring
const scan = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: 0xdf9600, transparent: true, opacity: 0 }));
scan.rotation.y = Math.PI / 2; car.add(scan);

/* ---------- state from progress ---------- */
function apply(p) {
  car.rotation.y = -0.65 + p * Math.PI * 2;

  // 01 diagnosi
  const sd = seg(p, 0.02, 0.13);
  scan.position.set(lerp(2.4, -2.4, sd), 0.75, 0);
  scan.material.opacity = sd > 0 && sd < 1 ? 0.9 : 0;

  // 02 xapa: rust off, faded paint → primer
  const sx = seg(p, 0.15, 0.27);
  rustMat.opacity = 1 - sx;
  paint.color.copy(WORN).lerp(PRIMER, sx);

  // 03 rodes: loose wheel rolls in, car levels, flat tyre inflates
  const sw = seg(p, 0.29, 0.42);
  looseWheel.position.lerpVectors(LOOSE_FROM, LOOSE_TO, sw);
  looseWheel.position.y = lerp(0.11, WY, seg(p, 0.33, 0.42));
  looseWheel.rotation.x = lerp(Math.PI / 2, 0, seg(p, 0.33, 0.42));
  looseWheel.rotation.z = -sw * Math.PI * 3;
  chassis.rotation.z = -0.055 * (1 - sw);
  chassis.rotation.x = 0.045 * (1 - sw);
  chassis.position.y = -0.07 * (1 - sw);
  const tyre = flatWheel.userData.tyre;
  tyre.scale.set(1, 1, 1); tyre.scale.x = tyre.scale.z = 1;
  flatWheel.scale.y = lerp(0.8, 1, sw);
  flatWheel.position.y = lerp(WY - 0.065, WY, sw);

  // 04 para-xocs i cromats
  const sb = seg(p, 0.44, 0.56);
  frontPivot.rotation.x = 0.42 * (1 - sb);
  chrome.color.set('#6b5a48').lerp(new THREE.Color('#e8ecf2'), sb);
  chrome.metalness = lerp(0.6, 1, sb); chrome.roughness = lerp(0.8, 0.12, sb);
  wheels.forEach(w => (w.userData.cap.visible = sb > 0.5 || w === looseWheel));

  // 05 pintura
  const sp = seg(p, 0.58, 0.7);
  paint.color.lerp(WHITE, sp);
  paint.roughness = lerp(0.85, 0.28, sp); paint.clearcoat = sp;

  // 06 llums i vidres
  const sl = seg(p, 0.72, 0.82);
  glass.color.set('#6d7058').lerp(new THREE.Color('#0b1a3d'), sl);
  glass.roughness = lerp(0.9, 0.05, sl); glass.metalness = lerp(0, 0.4, sl); glass.opacity = lerp(0.92, 0.85, sl);
  lampMat.emissiveIntensity = sl * 2.2; tailMat.emissiveIntensity = sl * 1.2;
  amberLight.intensity = sl * 6;

  // 07 retolació SLN
  decalMat.opacity = seg(p, 0.86, 0.94);
  ringMat.opacity = 0.25 + 0.5 * p;

  pctEl.textContent = Math.round(seg(p, 0.02, 0.95) * 100);
  steps.forEach(li => li.classList.toggle('done', p >= +li.dataset.at));
}

/* ---------- loop ---------- */
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const narrow = camera.aspect < 1;
  camera.position.set(narrow ? 0 : 0.9, narrow ? 3.4 : 2.8, narrow ? 15 : 12.5);
  camera.lookAt(narrow ? 0 : 0.9, narrow ? 1.1 : 0.5, 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let visible = false, cur = reduce ? 1 : 0;
new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '200px' }).observe(section);

function progress() {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}
/* ---------- realistic mode: Higgsfield video scrubbed by scroll ----------
   Fixed camera. assets/car/recorregut.json gives, for each checklist item, the
   second of the video where its part slams onto the car ("hits"). When the
   scroll crosses a hit the item ticks and the frame does a "pum" (flash + shake).
   Without the video the 3D car above is used. */
const video = document.querySelector('.resto__video');
const pin = document.querySelector('.resto__pin');
let vid = null, seeking = false, doneCount = 0, fxCount = 0;
(async () => {
  try {
    const meta = await fetch('assets/car/recorregut.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null));
    if (!meta || !meta.hits) return;
    const blob = await fetch('assets/car/recorregut.mp4').then(r => (r.ok ? r.blob() : null));
    if (!blob) return;
    video.src = URL.createObjectURL(blob);          // blob = always seekable
    video.poster = 'assets/car/poster.jpg';
    await new Promise(res => video.addEventListener('loadedmetadata', res, { once: true }));
    vid = { dur: video.duration, hits: meta.hits, fx: meta.fx || [] };
    video.addEventListener('seeked', () => (seeking = false));
    section.classList.add('has-video');
    section.style.height = Math.round(meta.hits.length * 85 + 120) + 'vh';
    window.ScrollTrigger?.refresh();
  } catch (e) { /* keep 3D fallback */ }
})();

function pum(li) {
  pin.classList.remove('pum'); void pin.offsetWidth; pin.classList.add('pum');
  if (li) { li.classList.remove('pop'); void li.offsetWidth; li.classList.add('pop'); }
}

function applyVideo(p) {
  const t = clamp(p) * (vid.dur - 0.05);
  const now = performance.now();
  if (seeking && now - seeking > 250) seeking = false;          // seeked event lost → unlock
  if (!seeking && Math.abs(video.currentTime - t) > 0.01) { seeking = now; video.currentTime = t; }
  const n = vid.hits.filter(h => t >= h).length;
  pctEl.textContent = Math.round((n / steps.length) * 100);
  steps.forEach((li, i) => li.classList.toggle('done', i < n));
  if (n > doneCount && !reduce) pum(steps[n - 1]);
  doneCount = n;
  const f = vid.fx.filter(h => t >= h).length;                  // extra impacts (SLN letters)
  if (f > fxCount && !reduce) pum(null);
  fxCount = f;
  section.classList.toggle('is-scanning', t < vid.hits[0] && p > 0.002);
}

function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const p = reduce ? 1 : progress();
  cur += (p - cur) * 0.12;
  if (vid) { applyVideo(cur); return; }
  apply(cur);
  renderer.render(scene, camera);
}
apply(cur); renderer.render(scene, camera);
document.fonts?.ready.then(() => { decalMat.map = decalTexture(); decalMat.needsUpdate = true; });
frame();
