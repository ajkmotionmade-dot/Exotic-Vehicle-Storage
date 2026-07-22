import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

/* ═══════════════ Renderer / scene ═══════════════ */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x08080a, 0.055);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

/* ═══════════════ Lighting ═══════════════ */
scene.add(new THREE.AmbientLight(0x30303a, 1.2));

const keyLight = new THREE.SpotLight(0xfff2dc, 900, 60, Math.PI / 5, 0.5, 2);
keyLight.position.set(6, 12, 6);
scene.add(keyLight);

const rimLight = new THREE.SpotLight(0xc8a45c, 500, 60, Math.PI / 4, 0.6, 2);
rimLight.position.set(-8, 6, -8);
scene.add(rimLight);

const fillLight = new THREE.PointLight(0x5a6a9a, 60, 40, 2);
fillLight.position.set(0, 3, -10);
scene.add(fillLight);

/* ═══════════════ Floor ═══════════════ */
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(50, 64),
  new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.25, metalness: 0.75 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// soft contact shadow (radial gradient sprite under the car)
const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = shadowCanvas.height = 256;
const sctx = shadowCanvas.getContext("2d");
const grad = sctx.createRadialGradient(128, 128, 10, 128, 128, 126);
grad.addColorStop(0, "rgba(0,0,0,0.85)");
grad.addColorStop(1, "rgba(0,0,0,0)");
sctx.fillStyle = grad;
sctx.fillRect(0, 0, 256, 256);
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(6.4, 3.2),
  new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.015;
scene.add(contactShadow);

/* ═══════════════ The car ═══════════════ */
const carGroup = new THREE.Group();
scene.add(carGroup);

const bodyMat = new THREE.MeshPhysicalMaterial({
  color: 0x1a1c22,
  metalness: 0.85,
  roughness: 0.22,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,
  transparent: true,
});

// side profile of a low supercar, extruded across
const profile = new THREE.Shape();
profile.moveTo(-2.35, 0.18);
profile.lineTo(-2.42, 0.52);                              // tail
profile.quadraticCurveTo(-2.1, 0.72, -1.35, 0.76);        // rear deck
profile.quadraticCurveTo(-0.7, 1.02, -0.05, 1.0);         // roof
profile.quadraticCurveTo(0.75, 0.82, 1.45, 0.6);          // windshield → bonnet
profile.quadraticCurveTo(2.15, 0.46, 2.5, 0.34);          // nose
profile.lineTo(2.44, 0.18);
profile.lineTo(-2.35, 0.18);

const body = new THREE.Mesh(
  new THREE.ExtrudeGeometry(profile, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 5, curveSegments: 24 }),
  bodyMat
);
body.position.z = -0.9 - 0.07;
carGroup.add(body);

// canopy / glass
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a0c10, metalness: 0, roughness: 0.05,
  transmission: 0.4, transparent: true, opacity: 0.9, clearcoat: 1,
});
const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
canopy.scale.set(1.25, 0.52, 1.02);
canopy.position.set(-0.05, 0.82, 0);
carGroup.add(canopy);

// wheels
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.85, metalness: 0.1 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.25, metalness: 1.0 });
const wheels = [];
for (const [wx, wz] of [[1.5, 1.02], [1.5, -1.02], [-1.5, 1.02], [-1.5, -1.02]]) {
  const w = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.3, 32), tyreMat);
  tyre.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.32, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  w.add(tyre, rim);
  w.position.set(wx, 0.37, wz);
  carGroup.add(w);
  wheels.push(w);
}

// gold pin-line + light bar accents
const accentMat = new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true });
const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.7), accentMat);
tailBar.position.set(-2.43, 0.44, 0);
carGroup.add(tailBar);
const noseBarL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.4), accentMat.clone());
noseBarL.position.set(2.3, 0.36, 0.62);
const noseBarR = noseBarL.clone();
noseBarR.position.z = -0.62;
carGroup.add(noseBarL, noseBarR);

// wireframe ghost of the body (for the Dashboard frame)
const wireMat = new THREE.LineBasicMaterial({ color: 0xc8a45c, transparent: true, opacity: 0 });
const wire = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 18), wireMat);
wire.position.copy(body.position);
wire.scale.setScalar(1.012);
carGroup.add(wire);

/* ═══════════════ Porsche 911 GT3 model ═══════════════
   "Porsche 911 GT3" by ChevroletSS — CC Attribution 4.0 (credited in footer).
   Sources are tried in order: a locally installed copy (assets/porsche/ —
   see README.txt there), then a CDN-hosted GLB of the same model. If neither
   loads, the stylized procedural car above stays on stage. */
const MODEL_SOURCES = [
  "assets/porsche/scene.gltf",
  "https://cdn.jsdelivr.net/gh/Kaseral/3d_Models@main/porsche_911_gt3.glb",
];
const proceduralParts = [body, canopy, tailBar, noseBarL, noseBarR, wire, ...wheels];
let usingModel = false;
let modelMats = []; // { mat, transparent, opacity } for the frame-4 ghost fade

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/");
gltfLoader.setDRACOLoader(dracoLoader);

function installCarModel(gltf) {
  const model = gltf.scene;

  // Orient: put the car's long axis on X (camera keyframes assume it).
  let box = new THREE.Box3().setFromObject(model);
  let size = box.getSize(new THREE.Vector3());
  if (size.z > size.x) model.rotation.y = Math.PI / 2;

  // Scale to the footprint the procedural car occupied (~4.9m long).
  box = new THREE.Box3().setFromObject(model);
  size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(4.9 / Math.max(size.x, size.z));

  // Centre on origin, wheels on the floor.
  box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;

  // Collect unique materials for the frame-4 ghost fade.
  const seenMats = new Set();
  model.traverse((node) => {
    if (node.isMesh) {
      node.frustumCulled = false;
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!seenMats.has(mat)) {
          seenMats.add(mat);
          modelMats.push({ mat, transparent: mat.transparent, opacity: mat.opacity });
        }
      }
    }
  });

  for (const part of proceduralParts) carGroup.remove(part);
  carGroup.add(model);
  usingModel = true;
}

(function loadCar(idx) {
  if (idx >= MODEL_SOURCES.length) {
    console.info("No Porsche model source loaded — showing the stylized fallback car. See assets/porsche/README.txt.");
    return;
  }
  gltfLoader.load(MODEL_SOURCES[idx], installCarModel, undefined, () => loadCar(idx + 1));
})(0);

/* ═══════════════ Frame props ═══════════════ */
function fadeGroup(group, o) {
  group.visible = o > 0.001;
  group.traverse((n) => { if (n.material) n.material.opacity = o * (n.userData.maxO ?? 1); });
}

/* — Frame 1 · storage bay: gold posts + glass panels that rise from the floor — */
const bayGroup = new THREE.Group();
scene.add(bayGroup);
const postMat = new THREE.MeshStandardMaterial({ color: 0xc8a45c, metalness: 1, roughness: 0.3, transparent: true });
const bayGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x8899aa, metalness: 0, roughness: 0.05, transmission: 0.9,
  transparent: true, side: THREE.DoubleSide,
});
for (const [px, pz] of [[3.4, 2.4], [3.4, -2.4], [-3.4, 2.4], [-3.4, -2.4]]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.4, 0.09), postMat);
  post.position.set(px, 1.7, pz);
  bayGroup.add(post);
}
for (const [w, h, x, z, ry] of [
  [6.8, 3.4, 0, 2.4, 0], [6.8, 3.4, 0, -2.4, 0], [4.8, 3.4, 3.4, 0, Math.PI / 2], [4.8, 3.4, -3.4, 0, Math.PI / 2],
]) {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bayGlassMat.clone());
  pane.userData.maxO = 0.22;
  pane.position.set(x, 1.7, z);
  pane.rotation.y = ry;
  bayGroup.add(pane);
}
// cool climate particles
const climateCount = 260;
const climatePos = new Float32Array(climateCount * 3);
for (let i = 0; i < climateCount; i++) {
  climatePos[i * 3] = (Math.random() - 0.5) * 6.4;
  climatePos[i * 3 + 1] = Math.random() * 3.2;
  climatePos[i * 3 + 2] = (Math.random() - 0.5) * 4.4;
}
const climateGeo = new THREE.BufferGeometry();
climateGeo.setAttribute("position", new THREE.BufferAttribute(climatePos, 3));
const climateMat = new THREE.PointsMaterial({ color: 0x9fc4e8, size: 0.025, transparent: true, opacity: 0, depthWrite: false });
climateMat.userData = {};
const climate = new THREE.Points(climateGeo, climateMat);
bayGroup.add(climate);
fadeGroup(bayGroup, 0);

/* — Frame 2 · care: scanning light rings that sweep the body — */
const careGroup = new THREE.Group();
scene.add(careGroup);
const rings = [];
for (let i = 0; i < 2; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.015, 12, 80),
    new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true })
  );
  ring.rotation.y = Math.PI / 2;
  ring.position.y = 0.85;
  careGroup.add(ring);
  rings.push(ring);
}
const sparkCount = 160;
const sparkPos = new Float32Array(sparkCount * 3);
for (let i = 0; i < sparkCount; i++) {
  sparkPos[i * 3] = (Math.random() - 0.5) * 5.4;
  sparkPos[i * 3 + 1] = 0.3 + Math.random() * 1.3;
  sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 2.6;
}
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xf3e3bd, size: 0.03, transparent: true, opacity: 0, depthWrite: false }));
careGroup.add(sparks);
fadeGroup(careGroup, 0);

/* — Frame 3 · transport: enclosed trailer outline + moving road — */
const transportGroup = new THREE.Group();
scene.add(transportGroup);
const trailerWire = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(6.6, 2.9, 3.1)),
  new THREE.LineBasicMaterial({ color: 0xc8a45c, transparent: true })
);
trailerWire.position.y = 1.55;
transportGroup.add(trailerWire);
const trailerPanels = new THREE.Mesh(
  new THREE.BoxGeometry(6.6, 2.9, 3.1),
  new THREE.MeshPhysicalMaterial({ color: 0x30343c, metalness: 0.8, roughness: 0.4, transparent: true, side: THREE.BackSide })
);
trailerPanels.userData.maxO = 0.28;
trailerPanels.position.y = 1.55;
transportGroup.add(trailerPanels);
const laneMat = new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true });
const lanes = [];
for (let i = 0; i < 14; i++) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.08), laneMat.clone());
  dash.userData.maxO = 0.7;
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(-24 + i * 3.6, 0.02, 2.6);
  transportGroup.add(dash);
  lanes.push(dash);
  const dash2 = dash.clone();
  dash2.material = laneMat.clone();
  dash2.userData.maxO = 0.7;
  dash2.position.z = -2.6;
  transportGroup.add(dash2);
  lanes.push(dash2);
}
fadeGroup(transportGroup, 0);

/* — Frame 4 · dashboard: telemetry nodes on the body — */
const dataGroup = new THREE.Group();
scene.add(dataGroup);
const nodePts = [[2.3, 0.5, 0.7], [-2.3, 0.6, -0.6], [-0.05, 1.25, 0], [1.5, 0.45, 1.15], [-1.5, 0.45, -1.15]];
const nodes = [];
for (const [nx, ny, nz] of nodePts) {
  const n = new THREE.Group();
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true }));
  const stemGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.55, 0)]);
  const stem = new THREE.Line(stemGeo, new THREE.LineBasicMaterial({ color: 0xc8a45c, transparent: true }));
  stem.material.userData = {};
  stem.userData.maxO = 0.6;
  n.add(dot, stem);
  n.position.set(nx, ny, nz);
  dataGroup.add(n);
  nodes.push(n);
}
fadeGroup(dataGroup, 0);

/* — Frame 5 · membership: three floor rings — */
const tierGroup = new THREE.Group();
scene.add(tierGroup);
const tierRings = [];
for (const [tx, r] of [[-4.6, 1.5], [0, 2.1], [4.6, 1.5]]) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r - 0.03, r, 80),
    new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(tx, 0.02, 0);
  tierGroup.add(ring);
  tierRings.push(ring);
}
fadeGroup(tierGroup, 0);

/* ═══════════════ Camera keyframes (one per frame) ═══════════════ */
const KF = [
  { pos: [6.6, 1.7, 7.4],  look: [0, 0.65, 0] },  // 0 hero — front 3/4
  { pos: [0.0, 2.1, 9.0],  look: [0, 1.0, 0] },   // 1 storage — straight on, inside bay
  { pos: [-5.6, 1.15, 5.4], look: [0, 0.7, 0] },  // 2 care — low side
  { pos: [7.6, 2.7, -6.4], look: [0, 0.9, 0] },   // 3 transport — rear 3/4
  { pos: [0.4, 4.8, 6.4],  look: [0, 0.35, 0] },  // 4 dashboard — high front
  { pos: [0.0, 8.2, 11.5], look: [0, 0.1, 0] },   // 5 membership — pulled back
  { pos: [2.6, 1.05, 9.6], look: [0, 0.85, 0] },  // 6 outro — low, close
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t); // smoothstep

const camPos = new THREE.Vector3().fromArray(KF[0].pos);
const camLook = new THREE.Vector3().fromArray(KF[0].look);

/* ═══════════════ Scroll plumbing ═══════════════ */
const story = document.getElementById("story");
const cards = [...document.querySelectorAll(".frame-card")];
const FRAMES = KF.length;

const rail = document.getElementById("rail");
const dots = [];
for (let i = 0; i < FRAMES; i++) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", `Go to frame ${i + 1}`);
  b.addEventListener("click", () => {
    const max = story.offsetHeight - window.innerHeight;
    window.scrollTo({ top: story.offsetTop + (i / (FRAMES - 1)) * max, behavior: "smooth" });
  });
  rail.appendChild(b);
  dots.push(b);
}

let scrollP = 0; // 0..1 through the story
function readScroll() {
  const max = story.offsetHeight - window.innerHeight;
  scrollP = clamp01((window.scrollY - story.offsetTop) / max);
}
addEventListener("scroll", readScroll, { passive: true });
readScroll();

// nav backdrop
const nav = document.getElementById("nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", window.scrollY > 40), { passive: true });

/* ═══════════════ Per-frame animation ═══════════════ */
// intensity: 1 when centred on frame i, fading to 0 within ±0.55
const intensity = (f, i) => clamp01(1 - Math.abs(f - i) / 0.55);

function updateFrames(f, t) {
  // camera along keyframes
  const i = Math.min(FRAMES - 2, Math.floor(f));
  const k = ease(clamp01(f - i));
  const a = KF[i], b = KF[i + 1];
  camPos.set(lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k));
  camLook.set(lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k));
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // hero turntable eases off as you leave frame 0
  const heroI = intensity(f, 0);
  carGroup.rotation.y = Math.sin(t * 0.22) * 0.35 * heroI;

  // 1 · storage — bay rises and seals
  const i1 = intensity(f, 1);
  fadeGroup(bayGroup, i1);
  bayGroup.position.y = lerp(-3.6, 0, ease(i1));
  if (i1 > 0) {
    const p = climate.geometry.attributes.position;
    for (let j = 0; j < climateCount; j++) {
      let y = p.getY(j) - 0.0022;
      if (y < 0) y = 3.2;
      p.setY(j, y);
    }
    p.needsUpdate = true;
    climate.material.opacity = 0.55 * i1;
  }

  // 2 · care — rings sweep nose→tail, sparks shimmer
  const i2 = intensity(f, 2);
  fadeGroup(careGroup, i2);
  if (i2 > 0) {
    const sweep = (t * 0.35) % 1;
    rings[0].position.x = lerp(2.9, -2.9, sweep);
    rings[1].position.x = lerp(2.9, -2.9, (sweep + 0.5) % 1);
    rings[0].material.opacity = i2 * Math.sin(sweep * Math.PI);
    rings[1].material.opacity = i2 * Math.sin(((sweep + 0.5) % 1) * Math.PI);
    sparks.material.opacity = i2 * (0.35 + 0.25 * Math.sin(t * 3));
  }

  // 3 · transport — trailer forms, road streams past
  const i3 = intensity(f, 3);
  fadeGroup(transportGroup, i3);
  trailerWire.material.opacity = i3;
  if (i3 > 0) {
    for (const dash of lanes) {
      dash.position.x -= 0.16 * i3;
      if (dash.position.x < -25) dash.position.x += 50.4;
    }
    // model wheels don't pivot at their centres, so only the fallback car spins them
    if (!usingModel) for (const w of wheels) w.rotation.z -= 0.12 * i3;
  }

  // 4 · dashboard — body turns to glass, telemetry lights up
  const i4 = intensity(f, 4);
  if (usingModel) {
    const ghost = ease(i4);
    for (const r of modelMats) {
      if (ghost > 0.001) {
        r.mat.transparent = true;
        r.mat.opacity = r.opacity * (1 - 0.72 * ghost);
      } else {
        r.mat.transparent = r.transparent;
        r.mat.opacity = r.opacity;
      }
    }
  } else {
    bodyMat.opacity = 1 - 0.72 * ease(i4);
    wireMat.opacity = 0.85 * i4;
  }
  fadeGroup(dataGroup, i4);
  if (i4 > 0) nodes.forEach((n, j) => { n.scale.setScalar(1 + 0.18 * Math.sin(t * 2.4 + j)); });

  // 5 · membership — three rings glow
  const i5 = intensity(f, 5);
  fadeGroup(tierGroup, i5);
  tierRings.forEach((r, j) => {
    r.material.opacity = i5 * (0.45 + 0.4 * Math.abs(Math.sin(t * 1.4 + j * 1.1)));
    r.scale.setScalar(1 + 0.04 * Math.sin(t * 1.4 + j * 1.1));
  });

  // HTML cards
  cards.forEach((card) => {
    const idx = Number(card.dataset.frame);
    const ci = intensity(f, idx);
    card.style.opacity = ci;
    card.style.transform = `translateY(${(1 - ci) * 26}px)`;
    card.classList.toggle("on", ci > 0.5);
  });
  const active = Math.round(f);
  dots.forEach((d, j) => d.classList.toggle("active", j === active));
}

/* ═══════════════ Resize + loop ═══════════════ */
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", () => { resize(); readScroll(); });
resize();

const clock = new THREE.Clock();
let smoothed = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 1.5);
  const t = clock.getElapsedTime();
  const target = scrollP * (FRAMES - 1);
  smoothed += (target - smoothed) * (1 - Math.exp(-5.5 * dt)); // frame-rate-independent inertia
  updateFrames(smoothed, t);
  renderer.render(scene, camera);
});

/* ═══════════════ Section reveals + form ═══════════════ */
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("revealed")),
  { threshold: 0.15 }
);
document.querySelectorAll(".section-head, .card, .trust-item, .consult-inner").forEach((el) => io.observe(el));

const form = document.getElementById("consultForm");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  form.querySelectorAll("input, select, textarea, button").forEach((el) => (el.disabled = true));
  document.getElementById("formDone").hidden = false;
});

/* ═══════════════ Consultation prefill (tiers + facilities) ═══════════════ */
const interestSelect = form.elements.interest;
const notesField = form.elements.notes;

function prefillConsult({ interest, note } = {}) {
  if (interest && interestSelect) {
    for (const opt of interestSelect.options) {
      if (opt.value === interest || opt.text === interest) { interestSelect.value = opt.value; break; }
    }
  }
  if (note && notesField && !notesField.value.trim()) notesField.value = note;
  document.getElementById("consult").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => { try { form.elements.name.focus({ preventScroll: true }); } catch {} }, 650);
}

// Membership "Enquire" buttons → open the form with the tier pre-selected
document.querySelectorAll("[data-tier]").forEach((btn) => {
  btn.addEventListener("click", () =>
    prefillConsult({ interest: btn.dataset.interest, note: `Interested in the ${btn.dataset.tier} membership.` })
  );
});

/* ═══════════════ Facility detail modal ═══════════════ */
const modal = document.getElementById("facilityModal");
const modalImg = document.getElementById("modalImg");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalDetail = document.getElementById("modalDetail");
const modalSpecs = document.getElementById("modalSpecs");
const modalCta = document.getElementById("modalCta");
let modalInterest = "";
let lastFocused = null;

function openFacility(card) {
  lastFocused = card;
  modalImg.src = card.dataset.img;
  modalImg.alt = card.querySelector("img")?.alt || "";
  modalTag.textContent = card.dataset.tag;
  modalTitle.textContent = card.dataset.title;
  modalDetail.textContent = card.dataset.detail;
  modalSpecs.innerHTML = "";
  (card.dataset.specs || "").split("|").forEach((s) => {
    if (!s) return;
    const li = document.createElement("li");
    li.textContent = s;
    modalSpecs.appendChild(li);
  });
  modalInterest = card.dataset.interest || "";
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modalCta.focus();
}

function closeFacility() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (lastFocused) lastFocused.focus();
}

document.querySelectorAll("[data-facility]").forEach((card) => {
  card.addEventListener("click", () => openFacility(card));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFacility(card); }
  });
});

modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeFacility));
modalCta.addEventListener("click", () => {
  const title = modalTitle.textContent;
  const interest = modalInterest;
  closeFacility();
  prefillConsult({ interest, note: `Interested in ${title}.` });
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeFacility(); });
