import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const stations = [
  {
    id: 'WL01', name: 'อ่างเก็บน้ำบางเท่าแม่', value: 86.47, unit: 'เมตร รทก.', capacity: 73.34,
    freeboard: '+4.17 m', trend: 'Stable', status: 'normal', pos: [0.3, 2.0, 0.2],
    spark: [9,10,10,11,10,11,11,11,12,11,11,12]
  },
  {
    id: 'WL03', name: 'กม.1+270', value: 64.74, unit: 'เมตร รทก.', capacity: 100,
    freeboard: '+0.71 m', trend: 'Rising', status: 'critical', pos: [-8.4, 2.2, 3.7],
    spark: [4,5,6,7,7,8,9,10,11,12,13,15]
  },
  {
    id: 'WL06', name: 'กม.4+225', value: 48.16, unit: 'เมตร รทก.', capacity: 75.64,
    freeboard: '+1.34 m', trend: 'Rising', status: 'normal', pos: [8.8, 2.2, 4.0],
    spark: [6,6,7,7,8,9,9,10,9,10,11,11]
  },
  {
    id: 'WL08', name: 'กม.7+389', value: 31.88, unit: 'เมตร รทก.', capacity: 82.29,
    freeboard: '+0.62 m', trend: 'Rising', status: 'normal', pos: [-10.2, 2.1, -2.6],
    spark: [4,4,5,5,6,7,7,8,9,8,9,10]
  },
  {
    id: 'TANK01', name: 'ถังเก็บน้ำ 3000 ลบ.ม.', value: 3.00, unit: 'เมตร', capacity: 64.10,
    freeboard: '+2.80 m', trend: 'Stable', status: 'normal', pos: [18.0, 5.3, 1.6],
    spark: [8,8,8,9,8,8,8,8,9,8,8,8]
  },
  {
    id: 'TANK02', name: 'ถังเก็บน้ำ 3000 ลบ.ม.', value: 3.39, unit: 'เมตร', capacity: 69.10,
    freeboard: '+2.41 m', trend: 'Stable', status: 'normal', pos: [21.0, 5.1, -1.2],
    spark: [7,7,7,8,7,7,8,8,8,8,8,8]
  }
];

const state = {
  activeId: 'WL01',
  waves: true,
  labels: true,
  autoRotate: false,
  elapsed: 0,
  cameraTween: null,
  hoverId: null
};

const sceneWrap = document.querySelector('#scene-wrap');
const markerLayer = document.querySelector('#marker-layer');
const loading = document.querySelector('#loading');
const stationList = document.querySelector('#station-list');

// -----------------------------------------------------------------------------
// Renderer / Scene / Camera
// -----------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071820);
scene.fog = new THREE.FogExp2(0x071820, 0.019);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
sceneWrap.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(39, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(24, 19, 28);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 8;
controls.maxDistance = 62;
controls.maxPolarAngle = Math.PI * 0.485;
controls.target.set(1, 0.5, 0);
controls.autoRotateSpeed = 0.34;

// -----------------------------------------------------------------------------
// Lighting
// -----------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xbcefff, 0x14331e, 1.35));

const sun = new THREE.DirectionalLight(0xeefbff, 2.2);
sun.position.set(-18, 30, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 34;
sun.shadow.camera.bottom = -34;
sun.shadow.bias = -0.0006;
scene.add(sun);

const rim = new THREE.DirectionalLight(0x2fc9df, 0.85);
rim.position.set(22, 10, -22);
scene.add(rim);

// Stylized sky dome
const skyGeo = new THREE.SphereGeometry(115, 40, 20);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {
    topColor: { value: new THREE.Color(0x0b3541) },
    bottomColor: { value: new THREE.Color(0x071117) },
    offset: { value: 9.0 },
    exponent: { value: 0.72 }
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main(){
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform float offset;
    uniform float exponent;
    varying vec3 vWorldPosition;
    void main(){
      float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
      float f = max(pow(max(h, 0.0), exponent), 0.0);
      gl_FragColor = vec4(mix(bottomColor, topColor, f), 1.0);
    }
  `
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// -----------------------------------------------------------------------------
// Terrain
// -----------------------------------------------------------------------------
function pseudoNoise(x, z) {
  return Math.sin(x * 0.46) * 0.42 + Math.sin(z * 0.61 + 0.8) * 0.32 + Math.sin((x + z) * 0.25) * 0.26;
}

function lakeMetric(x, z) {
  const xx = (x + 0.6) / 14.0;
  const zz = (z - 0.15) / 7.2;
  return xx * xx + zz * zz;
}

function terrainHeight(x, z) {
  const d = lakeMetric(x, z);
  const rough = pseudoNoise(x, z);
  if (d < 1.02) return -1.55 + d * 0.42 + rough * 0.08;
  const shoreline = Math.min(Math.max((d - 1.02) * 2.25, 0), 1.8);
  const edgeRise = Math.max(Math.abs(x) / 29, Math.abs(z) / 20);
  const mountain = Math.pow(Math.max(edgeRise - 0.52, 0), 1.5) * 19;
  const ridge = Math.max(0, Math.sin(x * 0.18 + 0.3) + Math.cos(z * 0.23)) * edgeRise * 0.95;
  return 0.18 + shoreline + mountain + ridge + rough * (0.28 + edgeRise * 0.4);
}

const terrainGeo = new THREE.PlaneGeometry(64, 45, 128, 90);
const tPos = terrainGeo.attributes.position;
const colors = [];
const col = new THREE.Color();

for (let i = 0; i < tPos.count; i++) {
  const x = tPos.getX(i);
  const planeY = tPos.getY(i);
  const zWorld = -planeY;
  const h = terrainHeight(x, zWorld);
  tPos.setZ(i, h);

  const d = lakeMetric(x, zWorld);
  if (d < 1.05) col.setRGB(0.11, 0.18, 0.15);
  else if (h < 0.55) col.setRGB(0.27, 0.33, 0.22);
  else if (h < 2.0) col.setRGB(0.10, 0.28 + Math.min(h * 0.025, 0.04), 0.19);
  else if (h < 4.5) col.setRGB(0.07, 0.20, 0.15);
  else col.setRGB(0.055, 0.14, 0.12);
  const n = pseudoNoise(x, zWorld) * 0.018;
  colors.push(col.r + n, col.g + n, col.b + n);
}
terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
terrainGeo.computeVertexNormals();
terrainGeo.rotateX(-Math.PI / 2);

const terrainMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  metalness: 0.02
});
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
terrain.receiveShadow = true;
scene.add(terrain);

// Far ridges to deepen the horizon.
function createRidge(radius, height, y, color) {
  const geo = new THREE.CylinderGeometry(radius * 0.7, radius, height, 22, 1, false);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, y, 1);
  mesh.scale.set(1.4, 1, 0.78);
  mesh.receiveShadow = true;
  return mesh;
}
const ridgeA = createRidge(34, 8, -2.9, 0x0c3029);
ridgeA.position.z = 29;
ridgeA.rotation.y = 0.1;
scene.add(ridgeA);
const ridgeB = createRidge(27, 7, -3.0, 0x0a2926);
ridgeB.position.set(-30, -3.0, 15);
ridgeB.rotation.y = -0.3;
scene.add(ridgeB);

// -----------------------------------------------------------------------------
// Reservoir water — procedural animated wave shader
// -----------------------------------------------------------------------------
const lakeShape = new THREE.Shape();
lakeShape.moveTo(-12.4, -1.2);
lakeShape.bezierCurveTo(-12.6, -4.1, -9.0, -6.3, -4.2, -6.7);
lakeShape.bezierCurveTo(1.0, -7.5, 8.2, -6.1, 11.7, -3.8);
lakeShape.bezierCurveTo(13.2, -1.5, 12.4, 2.4, 9.6, 4.6);
lakeShape.bezierCurveTo(6.7, 6.9, 0.0, 7.1, -5.7, 5.9);
lakeShape.bezierCurveTo(-10.2, 5.0, -12.7, 2.0, -12.4, -1.2);

const waterGeo = new THREE.ShapeGeometry(lakeShape, 72);
waterGeo.rotateX(-Math.PI / 2);

const waterUniforms = {
  uTime: { value: 0 },
  uWaveStrength: { value: 0.12 },
  uDeep: { value: new THREE.Color(0x087b97) },
  uShallow: { value: new THREE.Color(0x40c8df) },
  uSun: { value: new THREE.Color(0xa7f4ff) }
};

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: true,
  uniforms: waterUniforms,
  vertexShader: `
    uniform float uTime;
    uniform float uWaveStrength;
    varying float vWave;
    varying vec3 vWorld;
    varying vec3 vNormalApprox;

    float wave(vec2 p){
      float w1 = sin(p.x * 1.72 + uTime * 1.45) * 0.48;
      float w2 = sin(p.y * 2.25 - uTime * 1.12 + p.x * 0.42) * 0.31;
      float w3 = sin((p.x + p.y) * 3.15 + uTime * 0.78) * 0.17;
      return (w1 + w2 + w3) * uWaveStrength;
    }

    void main(){
      vec3 p = position;
      float h = wave(vec2(p.x, p.z));
      p.y += h;
      float e = 0.06;
      float hx = wave(vec2(p.x + e, p.z));
      float hz = wave(vec2(p.x, p.z + e));
      vNormalApprox = normalize(vec3(h - hx, e, h - hz));
      vWave = h;
      vec4 world = modelMatrix * vec4(p,1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: `
    uniform vec3 uDeep;
    uniform vec3 uShallow;
    uniform vec3 uSun;
    varying float vWave;
    varying vec3 vWorld;
    varying vec3 vNormalApprox;

    void main(){
      vec3 N = normalize(vNormalApprox);
      vec3 V = normalize(cameraPosition - vWorld);
      vec3 L = normalize(vec3(-0.4, 1.0, 0.3));
      float fresnel = pow(1.0 - max(dot(N,V), 0.0), 2.4);
      float spec = pow(max(dot(reflect(-L,N),V),0.0), 72.0);
      float shimmer = smoothstep(0.03, 0.12, vWave) * 0.11;
      vec3 base = mix(uDeep, uShallow, 0.38 + vWave * 1.7);
      vec3 color = base + uSun * spec * 0.9 + uSun * fresnel * 0.18 + shimmer;
      gl_FragColor = vec4(color, 0.90);
    }
  `
});
const water = new THREE.Mesh(waterGeo, waterMat);
water.position.y = 0.62;
water.receiveShadow = true;
scene.add(water);

// Soft luminous rim around shoreline.
const shoreCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-12.4, .65, 1.2),
  new THREE.Vector3(-8.8, .65, 5.5),
  new THREE.Vector3(-2.0, .65, 6.8),
  new THREE.Vector3(7.4, .65, 5.7),
  new THREE.Vector3(12.1, .65, 2.5),
  new THREE.Vector3(11.6, .65, -3.7),
  new THREE.Vector3(3.0, .65, -6.9),
  new THREE.Vector3(-6.3, .65, -5.8),
  new THREE.Vector3(-12.4, .65, 1.2)
], true);
const shoreGeo = new THREE.TubeGeometry(shoreCurve, 170, 0.035, 5, true);
const shore = new THREE.Mesh(shoreGeo, new THREE.MeshBasicMaterial({ color: 0x66dbea, transparent: true, opacity: 0.16 }));
scene.add(shore);

// -----------------------------------------------------------------------------
// Dam / service road / inlet structures
// -----------------------------------------------------------------------------
const damGroup = new THREE.Group();
const damBody = new THREE.Mesh(
  new THREE.BoxGeometry(18, 1.15, 2.8),
  new THREE.MeshStandardMaterial({ color: 0x52605b, roughness: 0.94 })
);
damBody.position.set(1.6, 0.28, -7.6);
damBody.rotation.y = -0.04;
damBody.castShadow = damBody.receiveShadow = true;
damGroup.add(damBody);

const road = new THREE.Mesh(
  new THREE.BoxGeometry(18.2, 0.08, 0.74),
  new THREE.MeshStandardMaterial({ color: 0x687372, roughness: 0.9 })
);
road.position.set(1.6, 0.9, -7.55);
road.rotation.y = -0.04;
damGroup.add(road);

for (let i = -6; i <= 7; i += 2.6) {
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x94a7a5 }));
  lampPole.position.set(i + 1.5, 1.28, -7.5);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xa8f5ff }));
  bulb.position.set(0, .38, 0);
  lampPole.add(bulb);
  damGroup.add(lampPole);
}
scene.add(damGroup);

// -----------------------------------------------------------------------------
// Forest — instanced low-poly trees
// -----------------------------------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const random = rng(1086);
const treeCount = 430;
const trunkMesh = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.035, 0.055, 0.65, 5),
  new THREE.MeshStandardMaterial({ color: 0x3c3328, roughness: 1 }),
  treeCount
);
const crownMesh = new THREE.InstancedMesh(
  new THREE.ConeGeometry(0.42, 1.35, 7),
  new THREE.MeshStandardMaterial({ color: 0x0d5b42, roughness: 0.96 }),
  treeCount
);
trunkMesh.castShadow = true;
crownMesh.castShadow = true;
const matrix = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const scale = new THREE.Vector3();
let usedTrees = 0;
for (let i = 0; i < treeCount * 4 && usedTrees < treeCount; i++) {
  const x = random() * 58 - 29;
  const z = random() * 38 - 19;
  const d = lakeMetric(x, z);
  if (d < 1.18) continue;
  if (z < -6.4 && z > -9.2 && x > -9 && x < 12) continue;
  if (x > 14 && x < 24 && z > -4 && z < 5) continue;
  const y = terrainHeight(x, z);
  if (y < 0.05 || y > 8.5) continue;
  const s = 0.64 + random() * 1.22;
  quat.setFromEuler(new THREE.Euler(0, random() * Math.PI, (random() - .5) * .04));
  scale.set(s, s, s);
  matrix.compose(new THREE.Vector3(x, y + 0.30 * s, z), quat, scale);
  trunkMesh.setMatrixAt(usedTrees, matrix);
  matrix.compose(new THREE.Vector3(x, y + 1.11 * s, z), quat, scale);
  crownMesh.setMatrixAt(usedTrees, matrix);
  usedTrees++;
}
trunkMesh.count = usedTrees;
crownMesh.count = usedTrees;
trunkMesh.instanceMatrix.needsUpdate = true;
crownMesh.instanceMatrix.needsUpdate = true;
scene.add(trunkMesh, crownMesh);

// -----------------------------------------------------------------------------
// Tanks
// -----------------------------------------------------------------------------
function createTank(x, z, fillPct = 0.66) {
  const group = new THREE.Group();
  const h = terrainHeight(x, z);
  group.position.set(x, h + 0.08, z);

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, .18, 24), new THREE.MeshStandardMaterial({ color: 0x768484, roughness: .92 }));
  pad.position.y = .09;
  pad.receiveShadow = true;
  group.add(pad);

  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(.67, .72, 2.8, 28, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0x0a78ae, roughness: .26, metalness: .42, clearcoat: .35 })
  );
  shell.position.y = 1.58;
  shell.castShadow = true;
  group.add(shell);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(.67, .67, .10, 28), new THREE.MeshStandardMaterial({ color: 0x1c9bd0, roughness: .32, metalness: .35 }));
  top.position.y = 3.02;
  top.castShadow = true;
  group.add(top);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.21, .24, .20, 16), new THREE.MeshStandardMaterial({ color: 0x066491, metalness: .4, roughness: .38 }));
  cap.position.y = 3.17;
  group.add(cap);

  const waterFill = new THREE.Mesh(
    new THREE.CylinderGeometry(.64, .67, Math.max(.22, 2.62 * fillPct), 28),
    new THREE.MeshPhysicalMaterial({ color: 0x36d6ee, transparent: true, opacity: .62, roughness: .06, transmission: .15 })
  );
  waterFill.position.y = .22 + (2.62 * fillPct) / 2;
  group.add(waterFill);

  const band = new THREE.Mesh(new THREE.TorusGeometry(.715, .035, 8, 28), new THREE.MeshBasicMaterial({ color: 0x62e7f2 }));
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.47;
  group.add(band);

  scene.add(group);
  return group;
}
createTank(18.0, 1.6, 0.641);
createTank(21.0, -1.2, 0.691);

// Service building near tanks.
const service = new THREE.Group();
service.position.set(17.4, terrainHeight(17.4, -3.7), -3.7);
const serviceBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 2.1), new THREE.MeshStandardMaterial({ color: 0x4d6865, roughness: .9 }));
serviceBody.position.y = .75;
serviceBody.castShadow = true;
service.add(serviceBody);
const serviceRoof = new THREE.Mesh(new THREE.BoxGeometry(3.55, .16, 2.45), new THREE.MeshStandardMaterial({ color: 0x263e40, roughness: .78 }));
serviceRoof.position.y = 1.58;
service.add(serviceRoof);
scene.add(service);

// -----------------------------------------------------------------------------
// Station beacons + HTML markers
// -----------------------------------------------------------------------------
const beaconMeshes = [];
const markerEls = new Map();

function createBeacon(station) {
  const [x, markerY, z] = station.pos;
  const ground = station.id.startsWith('TANK') ? markerY - 1.0 : Math.max(0.72, terrainHeight(x, z) + 0.25);
  const group = new THREE.Group();
  group.position.set(x, ground, z);
  group.userData.stationId = station.id;

  const critical = station.status === 'critical';
  const color = new THREE.Color(critical ? 0xff6578 : 0x55e5d2);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, 1.25, 8), new THREE.MeshBasicMaterial({ color, transparent:true, opacity:.55 }));
  pole.position.y = .62;
  pole.userData.stationId = station.id;
  group.add(pole);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 16), new THREE.MeshBasicMaterial({ color }));
  orb.position.y = 1.35;
  orb.userData.stationId = station.id;
  group.add(orb);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(.34, .018, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .6 }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.25;
  halo.userData.stationId = station.id;
  group.add(halo);

  const ring2 = new THREE.Mesh(new THREE.RingGeometry(.39, .42, 40), new THREE.MeshBasicMaterial({ color, transparent:true, opacity:.13, side:THREE.DoubleSide, depthWrite:false }));
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = .05;
  ring2.userData.stationId = station.id;
  group.add(ring2);

  const light = new THREE.PointLight(color, critical ? 2.4 : 1.25, critical ? 5.2 : 3.4, 2);
  light.position.y = 1.25;
  group.add(light);

  group.userData.halo = halo;
  group.userData.ring2 = ring2;
  group.userData.orb = orb;
  scene.add(group);
  beaconMeshes.push(group);

  const el = document.createElement('div');
  el.className = `station-marker ${critical ? 'critical' : ''}`;
  el.dataset.id = station.id;
  el.innerHTML = `<div class="pin-card"><span class="pin-dot"></span><strong>${station.id}</strong><b>${station.value.toFixed(2)}</b></div><div class="pin-line"></div>`;
  markerLayer.appendChild(el);
  markerEls.set(station.id, el);
}
stations.forEach(createBeacon);

// -----------------------------------------------------------------------------
// UI
// -----------------------------------------------------------------------------
function sparklinePoints(values) {
  const w = 94, h = 18;
  const min = Math.min(...values), max = Math.max(...values);
  return values.map((v, i) => {
    const x = i * (w / (values.length - 1));
    const y = h - 2 - ((v - min) / Math.max(max - min, 1)) * (h - 5);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

function renderStationList() {
  stationList.innerHTML = stations.map(s => `
    <button class="station-row ${s.id === state.activeId ? 'active' : ''}" data-id="${s.id}" data-status="${s.status}">
      <div class="station-top">
        <div><div class="station-code">${s.id}</div><div class="station-name">${s.name}</div></div>
        <div class="station-reading ${s.status === 'critical' ? 'critical' : ''}"><b>${s.value.toFixed(2)}</b><span>${s.unit}</span></div>
      </div>
      <div class="station-bottom">
        <span class="status-badge ${s.status === 'critical' ? 'critical' : ''}">${s.status.toUpperCase()}</span>
        <svg class="sparkline" viewBox="0 0 94 18" preserveAspectRatio="none"><polyline points="${sparklinePoints(s.spark)}"/></svg>
      </div>
    </button>
  `).join('');

  stationList.querySelectorAll('.station-row').forEach(row => {
    row.addEventListener('click', () => focusStation(row.dataset.id, true));
  });
}

function updateActiveCard(station) {
  document.querySelector('#active-code').textContent = station.id;
  document.querySelector('#active-name').textContent = station.name;
  document.querySelector('#active-value').textContent = station.value.toFixed(2);
  document.querySelector('#active-unit').textContent = station.unit;
  document.querySelector('#active-freeboard').textContent = station.freeboard;
  document.querySelector('#active-trend').textContent = station.trend;
  document.querySelector('#active-status').textContent = station.status[0].toUpperCase() + station.status.slice(1);
  document.querySelector('#gauge-value').textContent = `${Math.round(station.capacity)}%`;
  document.querySelector('#gauge').style.setProperty('--gauge', `${Math.min(station.capacity, 100)}%`);
  document.querySelector('#capacity-bar').style.width = `${Math.min(station.capacity, 100)}%`;
  document.querySelector('#active-card').classList.toggle('critical', station.status === 'critical');
}

function focusStation(id, flyCamera = true) {
  const station = stations.find(s => s.id === id);
  if (!station) return;
  state.activeId = id;
  updateActiveCard(station);
  renderStationList();

  markerEls.forEach((el, key) => el.classList.toggle('active', key === id));
  beaconMeshes.forEach(g => {
    const selected = g.userData.stationId === id;
    g.userData.halo.material.opacity = selected ? .95 : .56;
    g.userData.orb.scale.setScalar(selected ? 1.35 : 1);
  });

  if (!flyCamera) return;
  const target = new THREE.Vector3(station.pos[0], station.id.startsWith('TANK') ? 2.3 : .9, station.pos[2]);
  let offset;
  if (station.id.startsWith('TANK')) offset = new THREE.Vector3(7.5, 6.4, 8.8);
  else if (station.id === 'WL03') offset = new THREE.Vector3(-8.5, 7.3, 9.0);
  else if (station.id === 'WL08') offset = new THREE.Vector3(-7.0, 6.6, -8.7);
  else offset = new THREE.Vector3(8.4, 7.2, 9.5);

  const endPos = target.clone().add(offset);
  state.cameraTween = {
    start: performance.now(),
    duration: 1050,
    fromPos: camera.position.clone(),
    toPos: endPos,
    fromTarget: controls.target.clone(),
    toTarget: target
  };
}

renderStationList();
updateActiveCard(stations[0]);
markerEls.get('WL01')?.classList.add('active');

// -----------------------------------------------------------------------------
// Interaction
// -----------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pickStation(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const pickables = [];
  beaconMeshes.forEach(g => g.traverse(o => { if (o.isMesh) pickables.push(o); }));
  const hit = raycaster.intersectObjects(pickables, false)[0];
  const id = hit?.object?.userData?.stationId;
  if (id) focusStation(id, true);
}

renderer.domElement.addEventListener('click', pickStation);
renderer.domElement.addEventListener('mousemove', event => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const pickables = [];
  beaconMeshes.forEach(g => g.traverse(o => { if (o.isMesh) pickables.push(o); }));
  const hit = raycaster.intersectObjects(pickables, false)[0];
  renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
});

function setToggle(button, active) {
  button.classList.toggle('active', active);
}

const waveBtn = document.querySelector('#toggle-waves');
waveBtn.addEventListener('click', () => {
  state.waves = !state.waves;
  setToggle(waveBtn, state.waves);
  waterUniforms.uWaveStrength.value = state.waves ? .12 : 0;
});

const autoBtn = document.querySelector('#toggle-autorotate');
autoBtn.addEventListener('click', () => {
  state.autoRotate = !state.autoRotate;
  controls.autoRotate = state.autoRotate;
  setToggle(autoBtn, state.autoRotate);
});

const labelBtn = document.querySelector('#toggle-labels');
labelBtn.addEventListener('click', () => {
  state.labels = !state.labels;
  document.body.classList.toggle('labels-off', !state.labels);
  setToggle(labelBtn, state.labels);
});

document.querySelector('#reset-camera').addEventListener('click', () => {
  state.cameraTween = {
    start: performance.now(), duration: 1100,
    fromPos: camera.position.clone(), toPos: new THREE.Vector3(24,19,28),
    fromTarget: controls.target.clone(), toTarget: new THREE.Vector3(1,.5,0)
  };
});

// -----------------------------------------------------------------------------
// Animation helpers
// -----------------------------------------------------------------------------
function easeInOutCubic(t) {
  return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
}

function updateCameraTween(now) {
  const tw = state.cameraTween;
  if (!tw) return;
  const t = Math.min((now - tw.start) / tw.duration, 1);
  const e = easeInOutCubic(t);
  camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
  controls.target.lerpVectors(tw.fromTarget, tw.toTarget, e);
  if (t >= 1) state.cameraTween = null;
}

function updateMarkers() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const tmp = new THREE.Vector3();
  stations.forEach(station => {
    const beacon = beaconMeshes.find(g => g.userData.stationId === station.id);
    const el = markerEls.get(station.id);
    if (!beacon || !el) return;
    beacon.getWorldPosition(tmp);
    tmp.y += 2.05;
    const dist = camera.position.distanceTo(tmp);
    const projected = tmp.clone().project(camera);
    const visible = projected.z > -1 && projected.z < 1 && dist < 53;
    if (!visible) {
      el.style.opacity = 0;
      return;
    }
    const x = (projected.x * .5 + .5) * width;
    const y = (-projected.y * .5 + .5) * height;
    const edge = x < 82 || x > width - 325 || y < 84 || y > height - 110;
    el.style.opacity = edge ? .18 : 1;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  });
}

function animateBeacons(time) {
  beaconMeshes.forEach((g, i) => {
    const pulse = 1 + Math.sin(time * 2.0 + i * .9) * .12;
    g.userData.halo.scale.setScalar(pulse);
    g.userData.halo.rotation.z = time * .3 + i;
    const groundPulse = 1 + (Math.sin(time * 1.4 + i) + 1) * .18;
    g.userData.ring2.scale.setScalar(groundPulse);
    g.userData.ring2.material.opacity = .18 - (groundPulse - 1) * .22;
  });
}

// Minimal floating particles over water to show environmental movement.
const particleCount = 95;
const particleGeo = new THREE.BufferGeometry();
const pPositions = new Float32Array(particleCount * 3);
for (let i=0;i<particleCount;i++) {
  const a = random() * Math.PI * 2;
  const r = Math.sqrt(random());
  pPositions[i*3] = Math.cos(a) * r * 13;
  pPositions[i*3+1] = .95 + random() * 3.6;
  pPositions[i*3+2] = Math.sin(a) * r * 6.4;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({ color:0xa8edf3,size:.035,transparent:true,opacity:.23,depthWrite:false }));
scene.add(particles);

// -----------------------------------------------------------------------------
// Clock / resize / render loop
// -----------------------------------------------------------------------------
function updateClock() {
  const el = document.querySelector('#clock');
  const now = new Date();
  el.textContent = new Intl.DateTimeFormat('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false, timeZone:'Asia/Bangkok' }).format(now);
}
setInterval(updateClock, 1000);
updateClock();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
});

const clock = new THREE.Clock();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), .05);
  state.elapsed += dt;
  waterUniforms.uTime.value = state.elapsed;
  particles.rotation.y = state.elapsed * .012;
  animateBeacons(state.elapsed);
  updateCameraTween(now);
  controls.update();
  updateMarkers();
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);

// Loading transition + a gentle intro camera move.
window.addEventListener('load', () => {
  setTimeout(() => {
    loading.classList.add('hidden');
    state.cameraTween = {
      start: performance.now(), duration: 1500,
      fromPos: new THREE.Vector3(30, 23, 36), toPos: new THREE.Vector3(24,19,28),
      fromTarget: new THREE.Vector3(0,0,0), toTarget: new THREE.Vector3(1,.5,0)
    };
  }, 700);
});

// Fallback in case the load event already fired while module was evaluating.
if (document.readyState === 'complete') {
  setTimeout(() => loading.classList.add('hidden'), 900);
}
