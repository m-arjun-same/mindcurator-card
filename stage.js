/* MindCurator — the live 3D stage, in our own code, built the Obverse way:
   a fixed WebGL stage behind the page. Card + coins are 100% procedural —
   faces painted on canvases, artwork converted into PBR masks (printed ink
   dielectric, bare metal metal), a GLSL-style studio environment baked with
   PMREM, an interactive particle atmosphere (field, dust, sparks, glints),
   and a scroll-driven state machine (hero / card / frost / plans / finale). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const MC = window.MC;
const canvas = document.getElementById('stage');
const shade = document.getElementById('stageShade');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) { canvas.style.display = 'none'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 60);
camera.position.set(0, 0, 6.4);

/* ---------------- studio environment (PMREM from a painted room) ------- */
function buildEnvironment() {
  const env = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#fdfbf6'); g.addColorStop(0.55, '#d9d2c2'); g.addColorStop(1, '#8f887a');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const room = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide }));
  env.add(room);
  const panel = (w, h, px, py, pz, ry, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }));
    m.position.set(px, py, pz); m.rotation.y = ry; env.add(m);
  };
  panel(6, 3, -4, 3.4, -3, 0.5, 22);   // key softbox
  panel(5, 2.4, 4.5, 2.2, -2, -0.6, 13); // fill
  panel(7, 1.1, 0, 4.6, 1.5, 0, 9);      // top strip
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.06).texture;
  scene.environment = tex;
  scene.environmentIntensity = 0.95;
}
buildEnvironment();

/* ---------------- canvas painting helpers ------------------------------ */
function tracked(x, text, cx, y, tracking, align = 'center') {
  const widths = [...text].map(ch => x.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
  let px = align === 'center' ? cx - total / 2 : cx;
  [...text].forEach((ch, i) => { x.fillText(ch, px, y); px += widths[i] + tracking; });
  return total;
}
function brushed(x, W, H, base) {
  const g = x.createLinearGradient(0, 0, W, H);
  base.forEach((col, i) => g.addColorStop(i / (base.length - 1), col));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.05;
  for (let i = 0; i < 900; i++) {
    x.strokeStyle = Math.random() > 0.5 ? '#ffffff' : '#7a7a80';
    const y = Math.random() * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + (Math.random() - 0.5) * 8); x.stroke();
  }
  x.globalAlpha = 1;
}
function qrModules(text) {
  const qr = window.qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), cells = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) cells.push([r, c]);
  return { n, cells };
}
function drawQR(x, text, px, py, size) {
  x.fillStyle = '#ffffff';
  x.beginPath(); x.roundRect(px - 14, py - 14, size + 28, size + 28, 18); x.fill();
  const { n, cells } = qrModules(text), cell = size / n;
  x.fillStyle = '#141414';
  cells.forEach(([r, c]) => x.fillRect(px + c * cell, py + r * cell, cell + 0.5, cell + 0.5));
}

/* ---------------- the card faces --------------------------------------- */
const CW = 2048, CH = 1292;
const SKINS = {
  silver:   { base: ['#c9c9cf', '#f4f4f6', '#d5d5db', '#ececf0'], ink: '#16130E', tint: 0xffffff },
  graphite: { base: ['#23262d', '#3a3f49', '#20242b', '#2c3038'], ink: '#F2EFE8', tint: 0xb9bec9 },
  gold:     { base: ['#a8894f', '#e8cc8c', '#c2a262', '#d6b26e'], ink: '#241a08', tint: 0xffe9bb },
};
let portraitImg = null;

function paintFront(skin) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const x = cv.getContext('2d'); const S = SKINS[skin];
  brushed(x, CW, CH, S.base);
  const met = document.createElement('canvas'); met.width = CW; met.height = CH;
  const mx = met.getContext('2d'); mx.fillStyle = '#ffffff'; mx.fillRect(0, 0, CW, CH); mx.fillStyle = '#000000';
  const rgh = document.createElement('canvas'); rgh.width = CW; rgh.height = CH;
  const rx = rgh.getContext('2d'); rx.fillStyle = '#5a5a5a'; rx.fillRect(0, 0, CW, CH); rx.fillStyle = '#8c8c8c';
  const inkAll = (fn) => { fn(x); fn(mx); fn(rx); };

  // guilloché emblem, top right
  inkAll(c => { c.save(); c.translate(1760, 300); c.strokeStyle = S.ink; c.globalAlpha = 0.85; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 128, 0, 7); c.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * 88, Math.sin(a) * 88, 17, 0, 7); c.stroke(); }
    c.restore(); c.globalAlpha = 1; });

  // portrait, left
  if (portraitImg) {
    x.save(); x.beginPath(); x.roundRect(96, 96, 660, CH - 192, 36); x.clip();
    const s = Math.max(660 / portraitImg.width, (CH - 192) / portraitImg.height);
    x.drawImage(portraitImg, 96 + (660 - portraitImg.width * s) / 2, 96 + (CH - 192 - portraitImg.height * s) / 2, portraitImg.width * s, portraitImg.height * s);
    x.restore();
    mx.fillRect(96, 96, 660, CH - 192); rx.fillRect(96, 96, 660, CH - 192);
  }
  x.fillStyle = S.ink; mx.fillStyle = '#000'; rx.fillStyle = '#8c8c8c';
  x.textBaseline = 'alphabetic';
  x.font = '400 300px "Instrument Serif", Georgia, serif';
  tracked(x, 'DINESH', 1290, 560, 6);
  mx.font = x.font; tracked(mx, 'DINESH', 1290, 560, 6);
  rx.font = x.font; tracked(rx, 'DINESH', 1290, 560, 6);
  x.font = '700 92px "Schibsted Grotesk", sans-serif';
  tracked(x, 'MindCurator Studio', 1290, 700, 10);
  x.font = '500 54px ui-monospace, Menlo, monospace'; x.fillStyle = S.ink;
  x.globalAlpha = 0.75; tracked(x, 'FOUNDER · HYDERABAD', 1290, 830, 8); x.globalAlpha = 1;
  // rotated studio word, left edge of the text block
  x.save(); x.translate(1972, 1150); x.rotate(-Math.PI / 2);
  x.font = '700 52px "Schibsted Grotesk", sans-serif'; tracked(x, 'MINDCURATOR', 0, 0, 14); x.restore();
  x.font = '500 50px ui-monospace, Menlo, monospace';
  x.fillText('EST · 2026', 96, CH - 64);
  return { map: cv, met, rgh };
}
function paintBack(skin) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const x = cv.getContext('2d'); const S = SKINS[skin];
  brushed(x, CW, CH, S.base);
  const met = document.createElement('canvas'); met.width = CW; met.height = CH;
  const mx = met.getContext('2d'); mx.fillStyle = '#ffffff'; mx.fillRect(0, 0, CW, CH);
  const rgh = document.createElement('canvas'); rgh.width = CW; rgh.height = CH;
  const rx = rgh.getContext('2d'); rx.fillStyle = '#5a5a5a'; rx.fillRect(0, 0, CW, CH);

  x.fillStyle = S.ink; x.textBaseline = 'alphabetic';
  x.font = 'italic 400 118px "Instrument Serif", Georgia, serif';
  x.fillText('We curate your business into', 110, 250);
  x.fillText('a website people remember', 110, 392);
  x.font = '700 84px "Schibsted Grotesk", sans-serif';
  x.fillText('Hyderabad · India', 110, 560);
  x.font = '500 96px ui-monospace, Menlo, monospace';
  x.fillText('+91 93983 59538', 110, 700);
  // QR row
  const qs = [['https://wa.me/919398359538', 'WHATSAPP'],
              ['https://www.instagram.com/themindcurator_studio', 'INSTAGRAM'],
              ['mailto:themindcuratorstudio@gmail.com', 'EMAIL']];
  qs.forEach(([url, label], i) => {
    const px = 130 + i * 400, py = 830;
    drawQR(x, url, px, py, 250);
    x.fillStyle = S.ink; x.font = '700 44px "Schibsted Grotesk", sans-serif';
    x.textAlign = 'center'; x.fillText(label, px + 125, py + 330); x.textAlign = 'left';
    mx.fillStyle = '#000'; mx.fillRect(px - 14, py - 14, 278, 278);
    rx.fillStyle = '#8c8c8c'; rx.fillRect(px - 14, py - 14, 278, 278);
  });
  x.font = '500 52px ui-monospace, Menlo, monospace'; x.globalAlpha = 0.8;
  x.fillText('@themindcurator_studio · themindcuratorstudio@gmail.com', 1500, 900);
  x.fillText('Merugu Dinesh Kumar · Founder', 1500, 985);
  x.fillText('Web Designer · Portfolios · Business Websites', 1500, 1070);
  x.globalAlpha = 1;
  // signature band
  x.fillStyle = S.ink; x.globalAlpha = 0.14; x.fillRect(0, CH - 92, CW, 2); x.globalAlpha = 1;
  x.font = 'italic 400 64px "Instrument Serif", Georgia, serif';
  x.fillText('Dinesh', 110, CH - 110);
  return { map: cv, met, rgh };
}
function faceMaterial(painted) {
  const t = (cv, srgb) => { const tx = new THREE.CanvasTexture(cv); if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; };
  return new THREE.MeshPhysicalMaterial({
    map: t(painted.map, true), metalnessMap: t(painted.met), roughnessMap: t(painted.rgh),
    metalness: 1.0, roughness: 1.0, clearcoat: 0.55, clearcoatRoughness: 0.32,
    envMapIntensity: 1.15, side: THREE.FrontSide,
  });
}
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function faceMesh(painted, flip) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(3.4, 2.147, 0.14), 24);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) { const u = (pos.getX(i) + 1.7) / 3.4; uv.setXY(i, flip ? 1 - u : u, (pos.getY(i) + 1.0735) / 2.147); }
  const m = new THREE.Mesh(geo, faceMaterial(painted));
  if (flip) { m.rotation.y = Math.PI; m.position.z = -0.0415; } else m.position.z = 0.0415;
  return m;
}

/* ---------------- coins ------------------------------------------------- */
function knurlTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const x = c.getContext('2d');
  for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#8a8a8a' : '#e8e8e8'; x.fillRect(i * 8, 0, 8, 32); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}
function coinFace(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function ringText(x, text, cx, cy, r, size, flip) {
  x.font = `700 ${size}px "Schibsted Grotesk", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const step = (Math.PI * 2) / text.length;
  [...text].forEach((ch, i) => { const a = -Math.PI / 2 + i * step * (flip ? -1 : 1);
    x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); x.fillText(ch, 0, 0); x.restore(); });
}
function coinMesh(kind) {
  const gold = kind === 'rupee';
  const metal = gold ? ['#8a6a34', '#e8cc8c', '#c2a262'] : ['#7d7d84', '#f2f2f4', '#c9c9cf'];
  const face = (heads) => coinFace(x => {
    const g = x.createRadialGradient(380, 360, 60, 512, 512, 520);
    g.addColorStop(0, metal[1]); g.addColorStop(0.7, metal[2]); g.addColorStop(1, metal[0]);
    x.fillStyle = g; x.beginPath(); x.arc(512, 512, 512, 0, 7); x.fill();
    x.strokeStyle = 'rgba(60,45,15,.55)'; x.lineWidth = 6;
    x.beginPath(); x.arc(512, 512, 470, 0, 7); x.stroke();
    x.beginPath(); x.arc(512, 512, 330, 0, 7); x.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.beginPath(); x.arc(512 + Math.cos(a) * 400, 512 + Math.sin(a) * 400, 15, 0, 7); x.stroke(); }
    x.fillStyle = gold ? '#3a2a0c' : '#26262b';
    if (kind === 'rupee') {
      if (heads) { x.font = '400 430px "Instrument Serif", Georgia, serif'; x.textAlign = 'center'; x.fillText('₹', 512, 640); ringText(x, 'ONE PROJECT · MINDCURATOR · ', 512, 512, 402, 54); }
      else { x.font = '400 300px "Instrument Serif", Georgia, serif'; x.textAlign = 'center'; x.fillText('M', 512, 620); ringText(x, 'EST 2026 · HYDERABAD · INDIA · ', 512, 512, 402, 54); }
    } else {
      if (heads) { x.font = '400 380px "Instrument Serif", Georgia, serif'; x.textAlign = 'center'; x.fillText('✦', 512, 630); ringText(x, 'DREAM IT · BUILD IT · ', 512, 512, 402, 58); }
      else { x.font = '700 250px "Schibsted Grotesk", sans-serif'; x.textAlign = 'center'; x.fillText('MC', 512, 600); ringText(x, 'MINDCURATOR STUDIO · SERIES 26 · ', 512, 512, 402, 50); }
    }
  });
  const knurl = knurlTexture();
  const side = new THREE.MeshStandardMaterial({ color: gold ? 0xc2a262 : 0xd5d5db, metalness: 1, roughness: 0.42, bumpMap: knurl, bumpScale: 0.6 });
  const fm = (heads) => new THREE.MeshStandardMaterial({ map: face(heads), metalness: 0.9, roughness: 0.34, envMapIntensity: 1.2 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.075, 72), [side, fm(true), fm(false)]);
  mesh.rotation.x = Math.PI / 2;
  const pivot = new THREE.Group(); pivot.add(mesh); pivot.userData.mesh = mesh;
  return pivot;
}

/* ---------------- atmosphere: field, dust, sparks, glints --------------- */
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const dotTex = dotTexture();
function makePoints(n, size, color, opacity, spread) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * spread.x; pos[i * 3 + 1] = (Math.random() - 0.5) * spread.y; pos[i * 3 + 2] = -Math.random() * 2.5 - 0.5; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size, map: dotTex, transparent: true, opacity, color, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); scene.add(pts); return pts;
}
const field = makePoints(420, 0.045, 0x8a8272, 0.5, { x: 15, y: 9 });
const dust = makePoints(140, 0.07, 0xb0a888, 0.35, { x: 13, y: 8 });
const SPARKS = 110;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARKS * 3), sparkVel = [], sparkLife = new Float32Array(SPARKS);
for (let i = 0; i < SPARKS; i++) { sparkVel.push(new THREE.Vector3()); sparkPos[i * 3 + 1] = -99; }
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex, transparent: true, opacity: 0.9, color: 0xa8894f, depthWrite: false }));
scene.add(sparks);
let sparkIdx = 0;
function burst(world, n = 6, spread = 0.7) {
  for (let k = 0; k < n; k++) { const i = sparkIdx = (sparkIdx + 1) % SPARKS;
    sparkPos[i * 3] = world.x; sparkPos[i * 3 + 1] = world.y; sparkPos[i * 3 + 2] = 0.4;
    sparkVel[i].set((Math.random() - 0.5) * spread, Math.random() * 0.8 + 0.2, 0); sparkLife[i] = 1; }
}
const glints = [];
for (let i = 0; i < 22; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09),
    new THREE.MeshBasicMaterial({ map: dotTex, transparent: true, color: 0xd8b878, depthWrite: false, opacity: 0 }));
  m.position.set((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 6.5, -0.8 - Math.random());
  m.userData.ph = Math.random() * 9; scene.add(m); glints.push(m);
}

/* ---------------- build the card + coins -------------------------------- */
const stage3d = new THREE.Group(); scene.add(stage3d);
const cardGroup = new THREE.Group(); stage3d.add(cardGroup);
const rim = new THREE.Mesh(new RoundedBoxGeometry(3.44, 2.19, 0.075, 4, 0.1),
  new THREE.MeshStandardMaterial({ color: 0xd8d8de, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 }));
cardGroup.add(rim);
let frontMesh = null, backMesh = null;
function buildCardFaces(skin) {
  if (frontMesh) { cardGroup.remove(frontMesh, backMesh); }
  frontMesh = faceMesh(paintFront(skin), false);
  backMesh = faceMesh(paintBack(skin), true);
  cardGroup.add(frontMesh, backMesh);
  rim.material.color.set(SKINS[skin].tint);
}
const coinL = coinMesh('rupee'), coinR = coinMesh('star');
stage3d.add(coinL, coinR);
coinL.position.set(-1.15, -1.28, 0.2); coinR.position.set(2.25, -1.28, 0.2);
coinL.rotation.z = 0.2; coinR.rotation.z = -0.15;

// soft contact shadow
const shadowMesh = (function(){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(20,16,8,.3)'); g.addColorStop(1, 'rgba(20,16,8,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.05),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sh.position.set(0.55, -1.62, -0.6); stage3d.add(sh); return sh;
})();

// frost sheet in front of the card
const frostMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
(function(){
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  for (let i = 0; i < 5200; i++) { const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.4) * 250;
    const px = 256 + Math.cos(a) * r, py = 256 + Math.sin(a) * r * 0.63;
    x.fillStyle = `rgba(235,246,255,${0.12 + Math.random() * 0.5})`;
    x.beginPath(); x.arc(px, py, Math.random() * 3.2 + 0.4, 0, 7); x.fill(); }
  frostMat.map = new THREE.CanvasTexture(c);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.24), frostMat);
  f.position.z = 0.055; f.name = 'frost'; cardGroup.add(f);
})();

/* ---------------- state machine ----------------------------------------- */
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const state = {
  chapter: 'hero', chapterT: 0, flip: 0, flipTarget: 0,
  pointer: new THREE.Vector2(0, 0), pointerWorld: new THREE.Vector3(),
  tosses: new Map(), // pivot -> {t, face}
};
MC.flipCard = () => { state.flipTarget = state.flipTarget ? 0 : 1; };
function toss(pivot) {
  if (state.tosses.has(pivot)) return;
  const face = Math.random() > 0.5 ? 'heads' : 'tails';
  state.tosses.set(pivot, { t: 0, face });
  setTimeout(() => MC.onToss(face), reduceMotion ? 60 : 1150);
}
MC.tossCoin = () => toss(state.chapter === 'finale' ? coinR : coinR);
MC.tossHeroCoin = which => toss(which === 'l' ? coinL : coinR);

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let downAt = 0;
addEventListener('pointermove', e => {
  state.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ndc.copy(state.pointer); ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3(); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), p);
  if (p) { state.pointerWorld.copy(p); if (Math.random() < 0.3) burst(p, 1, 0.4); }
  field.rotation.y = state.pointer.x * 0.03; field.rotation.x = -state.pointer.y * 0.02;
});
canvas.style.pointerEvents = 'none';
addEventListener('pointerdown', e => { downAt = Date.now(); });
addEventListener('pointerup', e => {
  if (Date.now() - downAt > 350) return;
  if (e.target.closest('a,button,input,select,textarea,label,details,summary,.panel')) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([coinL.children[0], coinR.children[0], rim, frontMesh, backMesh].filter(Boolean), false);
  if (!hits.length) return;
  const obj = hits[0].object;
  if (obj === coinL.children[0]) toss(coinL);
  else if (obj === coinR.children[0]) toss(coinR);
  else MC.flipCard();
});

/* chapters from scroll */
const chapters = [...document.querySelectorAll('[data-stage]')].map(el => ({ el, stage: el.dataset.stage, dark: el.classList.contains('dark') }));
function currentChapter() {
  const mid = innerHeight * 0.45;
  for (const ch of chapters) { const r = ch.el.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) return ch; }
  return null;
}
const POSES = {
  hero:   { card: [0.55, 0.22, 0], cardS: 0.82, cardRY: -0.32, coins: 1, coinsY: -1.28 },
  card:   { card: [1.55, 0.1, 0], cardS: 1.22, cardRY: 0, coins: 0, coinsY: -3.4 },
  away:   { card: [0, 3.6, 0], cardS: 0.7, cardRY: 0.4, coins: 0, coinsY: -3.4 },
  frost:  { card: [1.45, 0.1, 0], cardS: 1.18, cardRY: -0.1, coins: 0, coinsY: -3.4 },
  plans:  { card: [-1.7, 0.35, 0], cardS: 1.05, cardRY: 0.3, coins: 0, coinsY: -3.4 },
  finale: { card: [0, 1.15, 0], cardS: 0.62, cardRY: 0, coins: 1, coinsY: -0.9 },
};
const cur = { card: new THREE.Vector3(...POSES.hero.card), cardS: 1, cardRY: -0.32, coins: 1, coinsY: -1.72 };
let lastSkin = null, lastFrozen = null;

function tick(now) {
  requestAnimationFrame(tick);
  const t = now * 0.001;
  const ch = currentChapter();
  const stageName = ch ? ch.stage : 'hero';
  state.chapter = stageName;
  shade.style.opacity = ch && ch.dark ? '1' : '0';
  shade.style.background = '#12100C';
  const pose = { ...(POSES[stageName] || POSES.away) };
  if (innerWidth < 760) { // portrait: card drops to the lower third, centred
    if (stageName === 'hero') pose.card = [0, -0.62, 0];
    else if (stageName !== 'away' && stageName !== 'finale') pose.card = [0, -0.85, 0];
    pose.cardS = Math.min(pose.cardS, 0.92);
  }

  // card-chapter progress: front in the first half, back in the second
  let beatFlip = 0;
  if (stageName === 'card' && ch) {
    const r = ch.el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    beatFlip = p > 0.45 ? 1 : 0;
  }
  state.flip += ((stageName === 'card' ? beatFlip : state.flipTarget) - state.flip) * 0.055;

  const damp = 0.055;
  cur.card.lerp(new THREE.Vector3(...pose.card), damp);
  cur.cardS += (pose.cardS - cur.cardS) * damp;
  cur.cardRY += (pose.cardRY - cur.cardRY) * damp;
  cur.coins += (pose.coins - cur.coins) * damp;
  cur.coinsY += (pose.coinsY - cur.coinsY) * damp;

  const fit = Math.min(1, innerWidth / 1150 + 0.25);
  cardGroup.position.copy(cur.card);
  cardGroup.position.y += Math.sin(t * 0.9) * 0.045;
  cardGroup.scale.setScalar(cur.cardS * fit);
  const tiltX = stageName === 'hero' ? -state.pointer.y * 0.16 : -0.04;
  const tiltY = stageName === 'hero' ? state.pointer.x * 0.22 : 0;
  cardGroup.rotation.set(tiltX + Math.sin(t * 0.6) * 0.02, cur.cardRY + tiltY + state.flip * Math.PI, Math.sin(t * 0.5) * 0.012);
  shadowMesh.position.x = cur.card.x; shadowMesh.position.y = cur.card.y - 1.85;
  shadowMesh.material.opacity = stageName === 'away' ? 0 : 0.9;

  // coins idle spin + toss animation
  [coinL, coinR].forEach((coin, i) => {
    const base = i === 0 ? -1.15 : 2.25;
    coin.position.x = base * (stageName === 'finale' ? 0.42 : 1);
    coin.position.y = cur.coinsY + Math.sin(t * 1.1 + i * 2.1) * 0.05;
    coin.scale.setScalar(Math.max(0.001, cur.coins) * (stageName === 'finale' ? 1.5 : 0.62) * fit);
    coin.visible = cur.coins > 0.02;
    const mesh = coin.userData.mesh;
    const active = state.tosses.get(coin);
    if (active) {
      active.t += reduceMotion ? 0.2 : 0.016;
      const k = Math.min(1, active.t);
      mesh.rotation.x = Math.PI / 2 + easeInOut(k) * Math.PI * 6 + (active.face === 'tails' ? Math.PI : 0);
      coin.position.y += Math.sin(k * Math.PI) * 1.5 * (1 - k * 0.3);
      if (k >= 1) { state.tosses.delete(coin); mesh.rotation.x = Math.PI / 2 + (active.face === 'tails' ? Math.PI : 0); coin.userData.face = active.face; }
    } else {
      mesh.rotation.y = Math.sin(t * 0.7 + i * 2.4) * 0.35;
    }
  });

  // skin + frost from the page state
  if (MC.skin !== lastSkin) { lastSkin = MC.skin; buildCardFaces(MC.skin); }
  const frostGoal = MC.frozen ? 0.96 : 0;
  frostMat.opacity += (frostGoal - frostMat.opacity) * 0.07;

  // atmosphere
  if (!reduceMotion) {
    field.rotation.z = t * 0.004;
    const fp = field.geometry.attributes.position;
    for (let i = 0; i < fp.count; i += 7) fp.setY(i, fp.getY(i) + Math.sin(t * 0.4 + i) * 0.0006);
    fp.needsUpdate = true;
    const dp = dust.geometry.attributes.position;
    for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) + 0.0016; if (y > 4.4) y = -4.4; dp.setY(i, y); }
    dp.needsUpdate = true;
    for (let i = 0; i < SPARKS; i++) { if (sparkLife[i] > 0) { sparkLife[i] -= 0.02;
      sparkPos[i * 3] += sparkVel[i].x * 0.016; sparkPos[i * 3 + 1] += sparkVel[i].y * 0.016; sparkVel[i].y -= 0.012;
      if (sparkLife[i] <= 0) sparkPos[i * 3 + 1] = -99; } }
    sparkGeo.attributes.position.needsUpdate = true;
    glints.forEach(g => { const s = Math.pow(Math.max(0, Math.sin(t * 1.4 + g.userData.ph)), 6); g.material.opacity = s * 0.85; g.scale.setScalar(0.6 + s); });
  }
  renderer.render(scene, camera);
}

/* portrait first, then paint */
const img = new Image();
img.onload = () => { portraitImg = img; buildCardFaces(MC.skin); };
img.onerror = () => buildCardFaces(MC.skin);
img.src = 'assets/portrait.png';
buildCardFaces(MC.skin);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => buildCardFaces(MC.skin));

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
requestAnimationFrame(tick);
