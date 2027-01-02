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

// follows the viewer in the 360° view, so no side of a car is ever in the dark
const viewerLight = new THREE.DirectionalLight(0xffffff, 0);
scene.add(viewerLight);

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

/* ═══════════════ The car ═══════════════ */
const carGroup = new THREE.Group();
scene.add(carGroup);
carGroup.add(contactShadow);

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

// Put a model's long axis on X, scale it to `length`, centre it, wheels on the floor.
// `flip` turns a car that was authored facing the other way.
function fitCar(model, length, flip = false) {
  // precise bounds — rotated parts inflate the quick box and leave the car floating
  const size = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3());
  if (size.z > size.x) model.rotation.y += Math.PI / 2;
  if (flip) model.rotation.y += Math.PI;
  model.scale.multiplyScalar(length / Math.max(size.x, size.z));
  const box = new THREE.Box3().setFromObject(model, true);
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
}

function installCarModel(gltf) {
  const model = gltf.scene;
  fitCar(model, 4.9);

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

/* — Frame 1 · garage bay: gold posts + glass panels that rise from the floor — */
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

/* — Frame 2 · preparation: scanning light rings that sweep the body — */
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

/* — Frame 3 · delivery: enclosed trailer outline + moving road — */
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

/* — Frame 5 · ways to hire: three floor rings — */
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

/* — Frame 6 · car selector: a six-slot turntable —
   Slot 0 is the Porsche used through the whole story. The rest are compressed
   GLBs in assets/cars/ (credited in the footer); a plain stand-in shows until
   each one loads. `length` is scene units (real length × 1.07);
   `shine` lifts reflections so black paint reads against the dark hall. */
const CARS = [
  {
    name: "Porsche 911 GT3 RS", year: 2016, body: "Coupe",
    hp: 500, sprint: ["0–60 mph", "3.1 s"], top: "193 mph", engine: "4.0L flat-six",
    torque: "338 lb-ft", gearbox: "7-speed PDK", drive: "Rear-wheel drive",
    day: 1950,
    about: "The track-bred 911: a naturally aspirated flat-six that revs to 8,800 rpm, wrapped in lightweight, high-downforce bodywork.",
  },
  {
    name: "Audi R8 Green Hell", year: 2021, body: "Coupe",
    hp: 611, sprint: ["0–62 mph", "3.1 s"], top: "206 mph", engine: "5.2L V10",
    torque: "428 lb-ft", gearbox: "7-speed S tronic", drive: "quattro all-wheel drive",
    day: 1690,
    about: "One of 50, built to mark the R8 LMS race car's five overall wins at the Nürburgring 24 Hours.",
    file: "assets/cars/audi-r8.glb", length: 4.74, paint: 0x1f3a2a,
  },
  {
    name: "Toyota GR Supra 3.0", year: 2021, body: "Coupe",
    hp: 382, sprint: ["0–60 mph", "3.9 s"], top: "155 mph", engine: "3.0L turbo inline-six",
    torque: "368 lb-ft", gearbox: "8-speed automatic", drive: "Rear-wheel drive",
    day: 450,
    about: "The fifth-generation Supra, in the year its turbocharged straight-six was lifted from 335 to 382 hp.",
    file: "assets/cars/toyota-supra.glb", length: 4.69, paint: 0x6d1a1a,
  },
  {
    name: "BMW M4 Competition", year: 2021, body: "Coupe",
    hp: 503, sprint: ["0–60 mph", "3.8 s"], top: "155 mph", engine: "3.0L twin-turbo inline-six",
    torque: "479 lb-ft", gearbox: "8-speed automatic", drive: "Rear-wheel drive",
    day: 650,
    about: "The sharper M4. Top speed rises to 180 mph with the optional M Driver's Package.",
    file: "assets/cars/bmw-m4.glb", length: 5.13, paint: 0x1f4e8c, shine: 3,
  },
  {
    name: "Mercedes-Maybach S\u00a0680", year: 2022, body: "Sedan",
    hp: 621, sprint: ["0–60 mph", "4.4 s"], top: "130 mph", engine: "6.0L twin-turbo V12",
    torque: "664 lb-ft", gearbox: "9-speed automatic", drive: "All-wheel drive",
    day: 1500,
    about: "The flagship S-Class: a twin-turbo V12 up front and a lounge in the back.",
    file: "assets/cars/mercedes-maybach.glb?v=2", length: 5.6, paint: 0x4a1420, shine: 3, flip: true,
  },
  {
    name: "Mercedes\u2011AMG C\u00a063\u00a0S", year: 2019, body: "Coupe",
    hp: 503, sprint: ["0–60 mph", "3.7 s"], top: "180 mph", engine: "4.0L twin-turbo V8",
    torque: "516 lb-ft", gearbox: "9-speed AMG Speedshift", drive: "Rear-wheel drive",
    day: 690,
    about: "The final V8 generation of the C 63 coupe, with 503 hp sent to the rear wheels alone.",
    file: "assets/cars/mercedes-c63.glb", length: 5.09, paint: 0x8d9298,
  },
];

/* Hire rates come from each car's `day` figure (AUD): 10% off from 3 days, 20% off from 7. */
const hireCost = (car, days) => Math.round((car.day * days * (days >= 7 ? 0.8 : days >= 3 ? 0.9 : 1)) / 10) * 10;
const aud = (n) => `A$${n.toLocaleString("en-AU")}`;
const plainName = (car) => car.name.replace(/\u00a0/g, " ").replace(/\u2011/g, "-");

const SEL_N = CARS.length;
const SEL_STEP = (Math.PI * 2) / SEL_N;
const POD_R = 2.9;               // podium radius — frames a whole car
const RING_R = 6.8;              // turntable radius
const RING_CZ = -RING_R;         // offset so the front slot lands on the origin

const orbitGroup = new THREE.Group();
orbitGroup.position.z = RING_CZ;
scene.add(orbitGroup);

const floorRing = (inner, outer, segments) => {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, segments),
    new THREE.MeshBasicMaterial({ color: 0xc8a45c, transparent: true, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  return ring;
};
const bigCircle = floorRing(RING_R - 0.02, RING_R + 0.02, 240);
bigCircle.position.y = 0.018;
orbitGroup.add(bigCircle);
const slotRings = CARS.map((_, j) => {
  const ring = floorRing(POD_R - 0.035, POD_R, 96);
  ring.position.set(Math.sin(j * SEL_STEP) * RING_R, 0.02, Math.cos(j * SEL_STEP) * RING_R);
  orbitGroup.add(ring);
  return ring;
});
fadeGroup(orbitGroup, 0);

// cars live in their own group so they can rise through the floor independently of the rings
const guestCars = new THREE.Group();
guestCars.position.z = RING_CZ;
guestCars.visible = false;
scene.add(guestCars);

function standInCar(paint) {
  const g = new THREE.Group();
  const mat = bodyMat.clone();
  mat.color.set(paint);
  mat.transparent = false;
  const shell = new THREE.Mesh(body.geometry, mat);
  shell.position.copy(body.position);
  g.add(shell, canopy.clone(), ...wheels.map((w) => w.clone()));
  return g;
}
const guestSlots = CARS.map((car, j) => {
  if (j === 0) return null;
  const slot = new THREE.Group();
  slot.position.set(Math.sin(j * SEL_STEP) * RING_R, 0, Math.cos(j * SEL_STEP) * RING_R);
  slot.rotation.y = j * SEL_STEP;   // side-on to the viewer when it reaches the front
  const placeholder = standInCar(car.paint);
  fitCar(placeholder, car.length);
  slot.add(placeholder, contactShadow.clone());
  slot.userData.placeholder = placeholder;
  guestCars.add(slot);
  return slot;
});

// True refraction re-renders the whole scene every frame; plain tinted glass
// looks the same at this distance.
function cheapGlass(model) {
  model.traverse((n) => {
    if (!n.isMesh || !n.material.transmission) return;
    n.material.transmission = 0;
    n.material.transparent = true;
    n.material.opacity = Math.min(n.material.opacity, 0.45);
    n.material.depthWrite = false;
  });
}

let guestsRequested = false;
function loadGuestCars() {
  if (guestsRequested) return;
  guestsRequested = true;
  CARS.forEach((car, j) => {
    if (!car.file) return;
    gltfLoader.load(car.file, ({ scene: model }) => {
      cheapGlass(model);
      if (car.shine) model.traverse((n) => { if (n.isMesh) n.material.envMapIntensity = car.shine; });
      fitCar(model, car.length, car.flip);
      guestSlots[j].remove(guestSlots[j].userData.placeholder);
      guestSlots[j].add(model);
    }, undefined, (err) => console.warn(`Could not load ${car.name}`, err));
  });
}

/* ═══════════════ Camera keyframes (one per frame) ═══════════════ */
const KF = [
  { pos: [6.6, 1.7, 7.4],  look: [0, 0.65, 0] },  // 0 hero — front 3/4
  { pos: [0.0, 2.1, 9.0],  look: [0, 1.0, 0] },   // 1 garage — straight on, inside bay
  { pos: [-5.6, 1.15, 5.4], look: [0, 0.7, 0] },  // 2 preparation — low side
  { pos: [7.6, 2.7, -6.4], look: [0, 0.9, 0] },   // 3 delivery — rear 3/4
  { pos: [0.4, 4.8, 6.4],  look: [0, 0.35, 0] },  // 4 dashboard — high front
  { pos: [0.0, 8.2, 11.5], look: [0, 0.1, 0] },   // 5 ways to hire — pulled back
  { pos: [3.6, 3.1, 14.6], look: [0, 0.45, -2.0] }, // 6 outro — selector, pulled back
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

// the last stretch of the story holds on the car selector before the page moves on
const storyTravel = () => story.offsetHeight - window.innerHeight * 1.8;

const rail = document.getElementById("rail");
const dots = [];
for (let i = 0; i < FRAMES; i++) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", `Go to frame ${i + 1}`);
  b.addEventListener("click", () => {
    window.scrollTo({ top: story.offsetTop + (i / (FRAMES - 1)) * storyTravel(), behavior: "smooth" });
  });
  rail.appendChild(b);
  dots.push(b);
}

let scrollP = 0; // 0..1 through the story
function readScroll() {
  scrollP = clamp01((window.scrollY - story.offsetTop) / storyTravel());
}
addEventListener("scroll", readScroll, { passive: true });
readScroll();

// nav backdrop
const nav = document.getElementById("nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", window.scrollY > 40), { passive: true });

/* ═══════════════ Car selector input ═══════════════
   Sideways scroll, drag/touch swipe, ← → keys, or the arrow buttons.
   selIndex counts freely in either direction; the turntable wraps. */
let selIndex = 0;
let selPos = 0; // eased follower of selIndex
const stage = story.querySelector(".story-sticky");
const selectorNav = document.getElementById("selectorNav");
const selectorLive = document.getElementById("selectorLive");
const selectorActive = () =>
  scrollP > 5.9 / (FRAMES - 1) && window.scrollY < story.offsetTop + story.offsetHeight - window.innerHeight * 0.5;

const $ = (id) => document.getElementById(id);
const carInfo = $("carInfo");
const carDetail = $("carDetail");
const selectedSlot = () => ((selIndex % SEL_N) + SEL_N) % SEL_N;

const specRow = (label, value) => {
  const row = document.createElement("div");
  const dt = document.createElement("dt"), dd = document.createElement("dd");
  dt.textContent = label;
  dd.textContent = value;
  row.append(dt, dd);
  return row;
};
function renderCar() {
  const car = CARS[selectedSlot()];
  const kind = `${car.year} · ${car.body}`;
  $("infoKind").textContent = $("detailKind").textContent = kind;
  $("infoName").textContent = $("detailName").textContent = car.name;
  $("detailAbout").textContent = car.about;
  $("infoSpecs").replaceChildren(
    specRow("Power", `${car.hp} hp`), specRow(...car.sprint), specRow("Top speed", car.top), specRow("Engine", car.engine));
  $("detailSpecs").replaceChildren(
    specRow("Engine", car.engine), specRow("Power", `${car.hp} hp`), specRow("Torque", car.torque),
    specRow(...car.sprint), specRow("Top speed", car.top), specRow("Gearbox", car.gearbox), specRow("Drivetrain", car.drive));
  $("infoRate").textContent = $("rateDay").textContent = aud(car.day);
  $("rateWeekend").textContent = aud(hireCost(car, 3));
  $("rateWeek").textContent = aud(hireCost(car, 7));
}
renderCar();

let infoTimer = 0;
function stepCar(dir) {
  selIndex += dir;
  selectorLive.textContent = CARS[selectedSlot()].name;
  carInfo.classList.add("swapping");
  clearTimeout(infoTimer);
  infoTimer = setTimeout(() => { renderCar(); carInfo.classList.remove("swapping"); }, 260);
}

/* — 360° view: orbit the selected car; drag to turn, scroll to zoom — */
const VIEW_START = { yaw: 0.62, pitch: 0.2, zoom: 1 };
const view = { open: false, blend: 0, ...VIEW_START, to: { ...VIEW_START } };
const PITCH_MIN = 0.03, PITCH_MAX = 1.25;
function turnView(dYaw, dPitch) {
  view.to.yaw += dYaw;
  view.to.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, view.to.pitch + dPitch));
}
function openDetail() {
  if (view.open || !selectorActive()) return;
  clearTimeout(infoTimer);
  renderCar();
  carInfo.classList.remove("swapping");
  view.open = true;
  Object.assign(view, VIEW_START);
  view.to = { ...VIEW_START };
  // settle on the pinned part of the story, then hold the page still
  window.scrollTo({ top: story.offsetTop + storyTravel() + window.innerHeight * 0.4, behavior: "smooth" });
  document.body.classList.add("car-open");
  carDetail.inert = false;
  carDetail.scrollTop = 0;
  $("detailBack").focus({ preventScroll: true });
}
function closeDetail(returnFocus = true) {
  if (!view.open) return;
  view.open = false;
  // drop whole turns so the camera takes the short way home
  const turns = Math.PI * 2 * Math.round(view.yaw / (Math.PI * 2));
  view.yaw -= turns;
  view.to.yaw = view.yaw;
  document.body.classList.remove("car-open");
  carDetail.inert = true;
  carInfo.inert = false;
  if (returnFocus) $("infoOpen").focus({ preventScroll: true });
}
$("infoOpen").addEventListener("click", openDetail);
$("detailBack").addEventListener("click", () => closeDetail());
$("detailBook").addEventListener("click", () => {
  const car = CARS[selectedSlot()];
  closeDetail(false);
  prefillBooking({ car: plainName(car) });
});
document.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener("click", () => closeDetail(false)));

document.getElementById("carPrev").addEventListener("click", () => stepCar(-1));
document.getElementById("carNext").addEventListener("click", () => stepCar(1));

// One swipe = one car. Trackpads keep sending events as a swipe coasts, so after
// a step, ignore input until it goes quiet or clearly speeds up again (a new swipe).
let wheelSum = 0, wheelLast = 0, wheelStepAt = 0, wheelPrev = 0, wheelLocked = false;
stage.addEventListener("wheel", (e) => {
  if (view.open) {
    if (e.target.closest(".car-detail")) return; // let a long panel scroll
    e.preventDefault();
    view.to.zoom = Math.min(1.35, Math.max(0.6, view.to.zoom * Math.exp(e.deltaY * 0.0012)));
    return;
  }
  if (!selectorActive() || e.ctrlKey) return;
  const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
  if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return; // vertical scroll passes through
  e.preventDefault();
  const now = performance.now(), mag = Math.abs(dx);
  if (now - wheelLast > 140) { wheelSum = 0; wheelLocked = false; }
  else if (wheelLocked && now - wheelStepAt > 450 && mag > wheelPrev * 1.6 && mag > 12) { wheelSum = 0; wheelLocked = false; }
  wheelLast = now;
  wheelPrev = mag;
  if (wheelLocked) return;
  wheelSum += dx;
  if (Math.abs(wheelSum) > 36) {
    stepCar(Math.sign(wheelSum));
    wheelLocked = true;
    wheelStepAt = now;
  }
}, { passive: false });

let drag = null; // { id, x, y } of the pointer being dragged
stage.addEventListener("pointerdown", (e) => {
  if (drag || e.button || !(view.open || selectorActive()) || e.target.closest("button, a, .car-info, .car-detail")) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  stage.classList.add("dragging");
});
addEventListener("pointermove", (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (view.open) {
    turnView(-dx * 0.0075, dy * 0.005);
    drag.x = e.clientX;
    drag.y = e.clientY;
  } else if (Math.abs(dx) > 50) {
    stepCar(dx < 0 ? 1 : -1);
    endDrag(e);
  }
});
function endDrag(e) {
  if (drag?.id !== e.pointerId) return;
  drag = null;
  stage.classList.remove("dragging");
}
addEventListener("pointerup", endDrag);
addEventListener("pointercancel", endDrag);

addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, select, textarea, .modal")) return;
  if (view.open) {
    const turn = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
    if (turn) { e.preventDefault(); turnView(...turn); }
    if (e.key === "Escape") closeDetail();
    return;
  }
  if (!selectorActive()) return;
  if (e.key === "ArrowRight") stepCar(1);
  if (e.key === "ArrowLeft") stepCar(-1);
});

/* ═══════════════ Per-frame animation ═══════════════ */
// intensity: 1 when centred on frame i, fading to 0 within ±0.55
const intensity = (f, i) => clamp01(1 - Math.abs(f - i) / 0.55);

const orbit = new THREE.Spherical();
const VIEW_CENTRE = new THREE.Vector3(0, 0.62, 0);

function updateFrames(f, t) {
  // camera along keyframes
  const i = Math.min(FRAMES - 2, Math.floor(f));
  const k = ease(clamp01((f - i - 0.24) / 0.52)); // hold camera on each text chapter, then glide
  const a = KF[i], b = KF[i + 1];
  camPos.set(lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k));
  camLook.set(lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k));
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // hero turntable eases off as you leave frame 0
  const heroI = intensity(f, 0);
  carGroup.rotation.y = Math.sin(t * 0.22) * 0.35 * heroI;

  // 1 · garage — bay rises and seals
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

  // 2 · preparation — rings sweep nose→tail, sparks shimmer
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

  // 3 · delivery — trailer forms, road streams past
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

  // 5 · ways to hire — three rings glow
  const i5 = intensity(f, 5);
  fadeGroup(tierGroup, i5);
  tierRings.forEach((r, j) => {
    r.material.opacity = i5 * (0.45 + 0.4 * Math.abs(Math.sin(t * 1.4 + j * 1.1)));
    r.scale.setScalar(1 + 0.04 * Math.sin(t * 1.4 + j * 1.1));
  });

  // 6 · car selector — guest cars rise from the floor, turntable follows selPos.
  // On the way back up the story it unwinds, so the Porsche is always home by frame 5.
  const present = ease(clamp01((f - 5.45) / 0.45));
  if (f > 3) loadGuestCars();
  fadeGroup(orbitGroup, present);
  const wrapped = selPos - SEL_N * Math.round(selPos / SEL_N);
  const turn = -wrapped * SEL_STEP * present;
  orbitGroup.rotation.y = guestCars.rotation.y = turn;
  guestCars.visible = present > 0.001;
  guestCars.position.y = lerp(-2.6, 0, present);
  carGroup.position.set(Math.sin(turn) * RING_R, 0, RING_CZ + Math.cos(turn) * RING_R);
  carGroup.rotation.y += turn;
  scene.fog.density = lerp(0.055, 0.024, present); // let the far side of the ring read
  if (present > 0) {
    bigCircle.material.opacity = present * 0.35;
    slotRings.forEach((r, j) => {
      const front = Math.max(0, Math.cos(j * SEL_STEP + turn)) ** 6; // 1 at the front slot
      r.material.opacity = present * lerp(0.45, 0.95, front);
    });
    // portrait screens: step back so the whole car fits
    const back = lerp(1, Math.min(1.6, Math.max(1, 0.65 / camera.aspect)), present);
    camera.position.sub(camLook).multiplyScalar(back).add(camLook);
  }

  // 360° view — the other cars sink away and the camera orbits the chosen one
  const e = ease(clamp01(view.blend)) * present;
  const chosen = selectedSlot();
  const sink = lerp(0, -2.8, e);
  carGroup.position.y = chosen === 0 ? 0 : sink;
  guestSlots.forEach((slot, j) => { if (slot) slot.position.y = j === chosen ? 0 : sink; });
  viewerLight.intensity = 1.8 * e;
  floor.material.envMapIntensity = lerp(1, 0.06, e); // room reflections glare from low angles behind the car
  const narrow = window.innerWidth <= 860;
  if (e > 0) {
    bigCircle.material.opacity *= 1 - e;
    slotRings.forEach((r, j) => { if (j !== chosen) r.material.opacity *= 1 - e; });
    orbit.setFromVector3(camera.position.sub(camLook));
    const dist = 8.2 * (narrow ? Math.max(1, 0.9 / camera.aspect) : Math.max(1, 1.7 / camera.aspect)) * view.zoom;
    orbit.set(lerp(orbit.radius, dist, e), lerp(orbit.phi, Math.PI / 2 - view.pitch, e), lerp(orbit.theta, view.yaw, e));
    camLook.lerp(VIEW_CENTRE, e);
    camera.position.setFromSpherical(orbit).add(camLook);
    camera.lookAt(camLook);
    viewerLight.position.copy(camera.position);
  }

  // slide the picture aside to leave room for the panel (up, on phones)
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (present > 0) {
    const across = narrow ? 0 : lerp(camera.aspect < 1.5 ? 0.19 : 0.14, 0.17, e);
    const up = narrow ? lerp(0.15, 0.2, e) : 0;
    camera.setViewOffset(w, h, -across * present * w, up * present * h, w, h);
  } else if (camera.view?.enabled) camera.clearViewOffset();

  const navOn = f > 5.8 && !view.open;
  for (const el of [selectorNav, carInfo]) {
    el.classList.toggle("on", navOn);
    el.inert = !navOn;
  }
  carDetail.classList.toggle("on", view.open);

  // HTML cards
  cards.forEach((card) => {
    const idx = Number(card.dataset.frame);
    const distance = Math.abs(f - idx);
    // Hold copy at full opacity through most of each chapter; reserve only the edge for transition.
    const ci = 1 - ease(clamp01((distance - 0.36) / 0.19));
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
  smoothed += (target - smoothed) * (1 - Math.exp(-3.0 * dt)); // frame-rate-independent inertia (lower = smoother glide)
  selPos += (selIndex - selPos) * (1 - Math.exp(-4.0 * dt));
  view.blend += ((view.open ? 1 : 0) - view.blend) * (1 - Math.exp(-3.5 * dt));
  if (!view.open && view.blend < 0.002) view.blend = 0;
  for (const key of ["yaw", "pitch", "zoom"]) view[key] += (view.to[key] - view[key]) * (1 - Math.exp(-9 * dt));
  updateFrames(smoothed, t);
  renderer.render(scene, camera);
});

/* ═══════════════ Section reveals + form ═══════════════ */
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("revealed")),
  { threshold: 0.15 }
);
document.querySelectorAll(".section-head, .card, .trust-item, .booking-inner").forEach((el) => io.observe(el));

/* ═══════════════ Booking form ═══════════════ */
const form = document.getElementById("bookingForm");
const field = form.elements;
for (const car of CARS) field.car.add(new Option(`${plainName(car)} · ${aud(car.day)} a day`, plainName(car)));

const DAY_MS = 864e5;
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nextDay = (iso) => new Date(Date.parse(iso) + DAY_MS).toISOString().slice(0, 10);
const today = isoDate(new Date());
field.from.min = today;
field.to.min = nextDay(today);

function updateEstimate() {
  if (field.from.value) {
    field.to.min = nextDay(field.from.value);
    if (field.to.value && field.to.value < field.to.min) field.to.value = field.to.min;
  }
  const car = CARS.find((c) => plainName(c) === field.car.value);
  const days = (Date.parse(field.to.value) - Date.parse(field.from.value)) / DAY_MS;
  const estimate = document.getElementById("estimate");
  if (!car || !(days > 0)) {
    estimate.textContent = "Pick a car and your dates to see an estimate.";
    return;
  }
  const total = document.createElement("b");
  total.textContent = aud(hireCost(car, days));
  const saving = days >= 7 ? ", 20% off the daily rate" : days >= 3 ? ", 10% off the daily rate" : "";
  estimate.replaceChildren("Estimated hire ", total,
    ` for ${days} ${days === 1 ? "day" : "days"}${saving}. Bond${field.handover.value === "Deliver it to me" ? " and delivery" : ""} quoted separately.`);
}
form.addEventListener("change", updateEstimate);
updateEstimate();

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  form.querySelectorAll("input, select, textarea, button").forEach((el) => (el.disabled = true));
  document.getElementById("formDone").hidden = false;
});

// Every "book" button on the page lands here with whatever it already knows.
let autoNote = "";
function prefillBooking({ car, handover, note } = {}) {
  if (car) field.car.value = car;
  if (handover) field.handover.value = handover;
  // replace our own earlier note, never something the visitor typed
  if (note && (!field.notes.value.trim() || field.notes.value === autoNote)) field.notes.value = autoNote = note;
  updateEstimate();
  document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => field.name.focus({ preventScroll: true }), 650);
}

document.querySelectorAll("[data-tier]").forEach((btn) => {
  btn.addEventListener("click", () => prefillBooking({ note: `Interested in ${btn.dataset.tier}.` }));
});

// "from" prices follow the cheapest car, so they never drift from the rates above
const cheapest = CARS.reduce((a, b) => (b.day < a.day ? b : a));
document.querySelectorAll("[data-from-days]").forEach((el) => {
  el.textContent = aud(hireCost(cheapest, Number(el.dataset.fromDays)));
});

/* ═══════════════ Workshop panel: each press shows the next photo and details ═══════════════ */
const trustPhotos = document.querySelectorAll("#trustBand .trust-photos img");
const trustSlides = document.querySelectorAll("#trustBand .trust-slide");
let trustAt = 0;
document.getElementById("trustNext").addEventListener("click", (e) => {
  trustAt = (trustAt + 1) % trustSlides.length;
  for (const set of [trustPhotos, trustSlides]) set.forEach((el, i) => el.classList.toggle("on", i === trustAt));
  document.getElementById("trustCount").textContent = `${trustAt + 1} of ${trustSlides.length}`;
  e.currentTarget.textContent = trustAt === trustSlides.length - 1 ? "Back to start" : "More information";
});

/* ═══════════════ Location detail modal ═══════════════ */
const modal = document.getElementById("locationModal");
const modalImg = document.getElementById("modalImg");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalDetail = document.getElementById("modalDetail");
const modalSpecs = document.getElementById("modalSpecs");
const modalCta = document.getElementById("modalCta");
let lastFocused = null;

function openLocation(card) {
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
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modalCta.focus();
}

function closeLocation() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (lastFocused) lastFocused.focus();
}

document.querySelectorAll("[data-location]").forEach((card) => {
  card.addEventListener("click", () => openLocation(card));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLocation(card); }
  });
});

modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeLocation));
modalCta.addEventListener("click", () => {
  closeLocation();
  prefillBooking({ handover: modalTitle.textContent });
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeLocation(); });
