/* ═══ The Card — own-code engine, built the Obverse way ═══
   Procedural metal business card: faces painted on canvas, artwork converted
   into PBR masks (ink = dielectric, bare silver = metal), a procedural studio
   environment for reflections, and a tilt / flip / float choreography. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 2048, H = 1292;                 // face canvas (card ratio 1.586)
const SERIF = '"Instrument Serif", Georgia, serif';
const GROT = '"Schibsted Grotesk", sans-serif';
const INK = '#141310';

/* tracked text — per-glyph advance, like the reference's text helper */
function J(ctx, text, { x, y, size, weight = 700, family = GROT, track = 0, fill = INK, align = 'left' }) {
  ctx.save(); ctx.font = `${weight} ${size}px ${family}`; ctx.fillStyle = fill; ctx.textBaseline = 'middle';
  const widths = [...text].map(ch => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + track * (text.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  [...text].forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i] + track; });
  ctx.restore(); return total;
}
function silver(ctx, rough) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#dedee1'); g.addColorStop(.5, '#cfcfd4'); g.addColorStop(1, '#dcdce0');
  ctx.fillStyle = rough ? '#787878' : g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 3200; i++) {                       // brushed-metal streaks
    const y = Math.random() * H, x = Math.random() * W - 200, len = 60 + Math.random() * 420;
    ctx.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${.02 + Math.random() * .06})` : `rgba(30,30,40,${.015 + Math.random() * .05})`;
    ctx.fillRect(x, y, len, 1);
  }
  for (let i = 0; i < 900; i++) {                        // fine grain
    ctx.fillStyle = `rgba(20,20,30,${Math.random() * .05})`;
    ctx.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6);
  }
}
function makeCanvas() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function drawQR(ctx, data, x, y, size) {
  const qr = qrcode(0, 'M'); qr.addData(data); qr.make();
  const n = qr.getModuleCount(), cell = size / (n + 4), ox = x + cell * 2, oy = y + cell * 2;
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (qr.isDark(r, c)) ctx.fillRect(ox + c * cell, oy + r * cell, Math.ceil(cell), Math.ceil(cell));
}

async function paintFaces(portrait) {
  /* FRONT */
  const fC = makeCanvas(), fM = makeCanvas(), fR = makeCanvas();
  const f = fC.getContext('2d'), fm = fM.getContext('2d'), fr = fR.getContext('2d');
  silver(f); silver(fr, true);
  fm.fillStyle = '#fff'; fm.fillRect(0, 0, W, H);        // bare silver = metal
  const inkBoth = (fn) => { fn(f); fn(fm); };
  // portrait — printed, so dielectric on the mask
  f.save(); f.beginPath(); f.roundRect(92, 96, 660, 1100, 30); f.clip();
  { const iw = portrait.naturalWidth, ih = portrait.naturalHeight, k = Math.max(660 / iw, 1100 / ih);
    f.drawImage(portrait, 92 + (660 - iw * k) / 2, 96 + (1100 - ih * k) / 2, iw * k, ih * k); }
  f.restore();
  fm.fillStyle = '#000'; fm.beginPath(); fm.roundRect(92, 96, 660, 1100, 30); fm.fill();
  // monogram, top right
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : INK;
    [[1886, 84], [1922, 84], [1886, 120], [1922, 120]].forEach(([x, y], i) => {
      if (c !== fm) c.fillStyle = [INK, '#d6b26e', '#b08d4f', INK][i];
      c.beginPath(); c.roundRect(x, y, 30, 30, 6); c.fill(); }); });
  // name block
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : INK;
    J(c, 'DINESH', { x: 838, y: 452, size: 218, family: SERIF, weight: 400, track: 2, fill: c.fillStyle }); });
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : INK; c.fillRect(846, 556, 1050, 4); });
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : '#26241f';
    J(c, 'MindCurator Studio', { x: 842, y: 648, size: 76, family: SERIF, weight: 400, fill: c.fillStyle }); });
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : '#55534c';
    J(c, 'FOUNDER · WEB DESIGNER', { x: 846, y: 762, size: 37, weight: 700, track: 7, fill: c.fillStyle }); });
  inkBoth(c => { c.fillStyle = c === fm ? '#000' : '#55534c';
    J(c, 'HYDERABAD / INDIA', { x: 846, y: 1150, size: 34, weight: 700, track: 5, fill: c.fillStyle });
    J(c, '+91 93983 59538', { x: 1956, y: 1150, size: 34, weight: 700, track: 5, align: 'right', fill: c.fillStyle }); });

  /* BACK */
  const bC = makeCanvas(), bM = makeCanvas(), bR = makeCanvas();
  const b = bC.getContext('2d'), bm = bM.getContext('2d'), br = bR.getContext('2d');
  silver(b); silver(br, true);
  bm.fillStyle = '#fff'; bm.fillRect(0, 0, W, H);
  const inkB = (fn) => { fn(b); fn(bm); };
  inkB(c => { c.fillStyle = c === bm ? '#000' : INK;
    J(c, 'We curate your business into a', { x: 112, y: 218, size: 86, family: SERIF, weight: 400, fill: c.fillStyle });
    J(c, 'website people remember.', { x: 112, y: 322, size: 86, family: SERIF, weight: 400, fill: c.fillStyle }); });
  inkB(c => { c.fillStyle = c === bm ? '#000' : '#55534c';
    J(c, 'LOCATION — HYDERABAD / INDIA', { x: 116, y: 452, size: 36, weight: 700, track: 6, fill: c.fillStyle });
    J(c, 'PHONE — +91 93983 59538', { x: 116, y: 516, size: 36, weight: 700, track: 6, fill: c.fillStyle }); });
  const qrs = [
    ['https://wa.me/919398359538', 'WHATSAPP', 112],
    ['https://www.instagram.com/themindcurator_studio', 'INSTAGRAM', 859],
    ['mailto:themindcuratorstudio@gmail.com', 'EMAIL', 1606]
  ];
  for (const [data, label, x] of qrs) {
    drawQR(b, data, x, 622, 330);
    bm.fillStyle = '#000'; bm.fillRect(x, 622, 330, 330);
    inkB(c => { c.fillStyle = c === bm ? '#000' : '#55534c';
      J(c, label, { x: x + 165, y: 1006, size: 31, weight: 700, track: 8, align: 'center', fill: c.fillStyle }); });
  }
  inkB(c => { c.fillStyle = c === bm ? '#000' : '#26241f';
    J(c, '@themindcurator_studio  •  themindcuratorstudio@gmail.com', { x: W / 2, y: 1130, size: 40, weight: 500, align: 'center', fill: c.fillStyle }); });
  inkB(c => { c.fillStyle = c === bm ? '#000' : '#55534c';
    J(c, 'WEB DESIGNER • PORTFOLIOS • BUSINESS WEBSITES', { x: W / 2, y: 1204, size: 29, weight: 700, track: 6, align: 'center', fill: c.fillStyle }); });

  document.getElementById('flatFront').src = fC.toDataURL('image/png');
  document.getElementById('flatBack').src = bC.toDataURL('image/png');
  const fb = document.getElementById('fallbackFront'); if (fb) fb.src = fC.toDataURL('image/png');
  return { front: [fC, fM, fR], back: [bC, bM, bR] };
}

/* procedural studio environment — softbox panels + warm sweep, PMREM'd */
function makeStudioEnv(renderer) {
  const scene = new THREE.Scene();
  const grad = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP;
      void main(){ float e = normalize(vP).y;
        vec3 wall = mix(vec3(.42,.412,.40), vec3(.66,.65,.63), smoothstep(0.,.85,e));
        vec3 flr  = mix(vec3(.20,.193,.18), vec3(.05), smoothstep(-.08,-.95,e));
        gl_FragColor = vec4(e < 0.0 ? flr : wall, 1.0); }`
  }));
  scene.add(grad);
  const panel = (w, h, color, intensity, pos, lookAt = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...lookAt); scene.add(m);
  };
  panel(9, 4.5, 0xffffff, 7, [0, 7, 5]);              // key softbox
  panel(7, 2.2, 0xfff1d6, 4, [-8, 2.5, 2]);           // warm side strip
  panel(5, 1.6, 0xdfe8ff, 3, [8, 1.5, -1]);           // cool rim strip
  panel(10, 3, 0xffffff, 2.2, [0, 3, -8]);            // back wall wash
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, .04).texture;
  pmrem.dispose();
  return env;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

async function init() {
  await Promise.all([
    document.fonts.load('218px "Instrument Serif"'), document.fonts.load('700 37px "Schibsted Grotesk"'),
    document.fonts.load('italic 86px "Instrument Serif"'), document.fonts.ready
  ]);
  const portrait = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/portrait.png'; });
  const faces = await paintFaces(portrait);

  const canvas = document.getElementById('card3d');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { document.querySelector('.hero-fallback').hidden = false; canvas.remove(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnv(renderer);
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 60);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2.2, 7, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
  scene.add(sun, new THREE.HemisphereLight(0xfffaf0, 0x8a8578, .35));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .16 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.5; floor.receiveShadow = true; scene.add(floor);

  const tex = ([c, m, r]) => {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    const mt = new THREE.CanvasTexture(m), rt = new THREE.CanvasTexture(r);
    return new THREE.MeshPhysicalMaterial({
      map: t, metalnessMap: mt, roughnessMap: rt, metalness: 1, roughness: 1,
      clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.15
    });
  };
  const card = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.37, 2.125, .1, 5, .048),
    new THREE.MeshStandardMaterial({ color: 0xd7d7db, metalness: 1, roughness: .3, envMapIntensity: 1.1 }));
  body.castShadow = true; card.add(body);
  const faceGeo = new THREE.ShapeGeometry(roundedRectShape(3.35, 2.105, .17), 24);
  { // ShapeGeometry UVs are raw XY — remap to 0..1 so the painted faces land correctly
    const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.35 + .5, p.getY(i) / 2.105 + .5);
  }
  const front = new THREE.Mesh(faceGeo, tex(faces.front)); front.position.z = .0505; card.add(front);
  const back = new THREE.Mesh(faceGeo, tex(faces.back)); back.rotation.y = Math.PI; back.position.z = -.0505; card.add(back);
  card.rotation.set(-.06, -.32, .03);
  scene.add(card);

  /* choreography: float + pointer tilt + click flip (easeInOutCubic) */
  let mx = 0, my = 0, flipFrom = -.32, flipTo = -.32, flipT = 1, flipped = false;
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function flip() {
    flipFrom = currentY(); flipTo = flipFrom + Math.PI; flipT = 0; flipped = !flipped;
  }
  let baseY = -.32;
  function currentY() { return flipT >= 1 ? baseY : flipFrom + (flipTo - flipFrom) * easeIO(flipT); }
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  canvas.addEventListener('click', flip);
  document.getElementById('flipBtn').addEventListener('click', flip);

  let mobile = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    mobile = w / h < 1;
    camera.aspect = w / h; camera.position.set(0, .3, mobile ? 13.4 : 7.4);
    card.scale.setScalar(mobile ? .88 : 1);
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  (function tick() {
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    if (flipT < 1) { flipT = Math.min(1, flipT + .016 / 1.15); if (flipT >= 1) baseY = flipTo % (Math.PI * 2); }
    const targetY = currentY() + mx * .4, targetX = -.06 + my * .34 + Math.sin(t * .6) * .012;
    card.rotation.y += (targetY - card.rotation.y) * .06;
    card.rotation.x += (targetX - card.rotation.x) * .06;
    card.rotation.z = Math.sin(t * .45) * .012;
    card.position.y = Math.sin(t * .9) * .055 + (mobile ? 1.0 : .05);
    card.position.x = (mobile ? 0 : 1.18) + mx * .18;
    renderer.render(scene, camera);
  })();
}
init().catch(() => { const f = document.querySelector('.hero-fallback'); if (f) f.hidden = false; });
