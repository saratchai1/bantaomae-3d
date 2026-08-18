import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const stations = [
  {
    id: 'WL01', name: 'อ่างเก็บน้ำบางเท่าแม่', type: 'reservoir', status: 'normal', trend: 'Stable',
    currentLevel: 86.47, waterDepth: 5.83, invertLevel: 80.64, bankLevel: 88.10,
    warningLevel: 86.90, criticalLevel: 87.40, freeboard: 1.63,
    note: '3D reservoir cutaway — แสดงอ่างเป็นทรงแอ่งเปิดเพื่อให้อ่านระดับน้ำและ freeboard ได้ทันที.'
  },
  {
    id: 'WL03', name: 'กม.1+270', type: 'channel', status: 'critical', trend: 'Rising',
    currentLevel: 64.74, waterDepth: 4.36, invertLevel: 60.38, bankLevel: 65.20,
    warningLevel: 64.20, criticalLevel: 64.70, freeboard: 0.46,
    note: '3D canal cross-section with warning and critical reference levels.'
  },
  {
    id: 'WL06', name: 'กม.4+225', type: 'channel', status: 'normal', trend: 'Rising',
    currentLevel: 48.16, waterDepth: 3.92, invertLevel: 44.24, bankLevel: 49.50,
    warningLevel: 48.50, criticalLevel: 49.00, freeboard: 1.34,
    note: '3D canal cross-section with animated water surface.'
  },
  {
    id: 'WL08', name: 'กม.7+389', type: 'channel', status: 'normal', trend: 'Rising',
    currentLevel: 31.88, waterDepth: 2.72, invertLevel: 29.16, bankLevel: 32.50,
    warningLevel: 31.95, criticalLevel: 32.20, freeboard: 0.62,
    note: '3D canal cross-section with animated water surface.'
  },
  {
    id: 'TANK01', name: 'ถังเก็บน้ำ 3000 ลบ.ม.', type: 'tank', status: 'normal', trend: 'Stable',
    currentLevel: 3.00, tankHeight: 4.70, warningLevel: 3.45, criticalLevel: 3.95, freeboard: 1.70,
    note: '3D tank cutaway — ระดับน้ำภายในแสดงเป็นน้ำสีฟ้าตามค่าปัจจุบัน.'
  },
  {
    id: 'TANK02', name: 'ถังเก็บน้ำ 3000 ลบ.ม.', type: 'tank', status: 'normal', trend: 'Stable',
    currentLevel: 3.39, tankHeight: 4.90, warningLevel: 3.60, criticalLevel: 4.10, freeboard: 1.51,
    note: '3D tank cutaway — ระดับน้ำภายในแสดงเป็นน้ำสีฟ้าตามค่าปัจจุบัน.'
  }
];

const grid = document.getElementById('stations-grid');
const template = document.getElementById('station-card-template');
const toggleMotionBtn = document.getElementById('toggle-motion');
const statusClassMap = { normal: 'status-normal', warning: 'status-warning', critical: 'status-critical' };
let motionEnabled = true;

stations.forEach((station) => {
  const node = template.content.firstElementChild.cloneNode(true);
  if (station.id === 'WL01') node.classList.add('hero-station');

  node.querySelector('.station-code').textContent = station.id;
  node.querySelector('.station-name').textContent = station.name;
  node.querySelector('.current-value').textContent = `${station.currentLevel.toFixed(2)} m`;
  node.querySelector('.depth-value').textContent = `${getDepth(station).toFixed(2)} m`;
  node.querySelector('.freeboard-value').textContent = `${station.freeboard.toFixed(2)} m`;
  node.querySelector('.section-note').textContent = station.note;

  const statusBadge = node.querySelector('.status-badge');
  statusBadge.textContent = station.status.toUpperCase();
  statusBadge.className = `status-badge ${statusClassMap[station.status]}`;

  const trendChip = node.querySelector('.trend-chip');
  trendChip.textContent = `Trend: ${station.trend}`;
  trendChip.className = `trend-chip ${statusClassMap[station.status]}`;

  renderScale(node.querySelector('.level-scale'), station);
  const controller = createMiniScene(node.querySelector('.mini-scene'), station);
  node.querySelector('.focus-btn').addEventListener('click', controller.resetView);
  grid.appendChild(node);
});

updateSummary();

toggleMotionBtn.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  toggleMotionBtn.textContent = motionEnabled ? 'Pause Water Motion' : 'Resume Water Motion';
});

function updateSummary() {
  document.getElementById('summary-stations').textContent = String(stations.length);
  document.getElementById('summary-critical').textContent = String(stations.filter(s => s.status === 'critical').length);
  document.getElementById('summary-normal').textContent = String(stations.filter(s => s.status === 'normal').length);
}

function getDepth(station) {
  if (station.type === 'tank') return station.currentLevel;
  return station.waterDepth;
}

function buildScaleRows(station) {
  if (station.type === 'tank') {
    return [
      { label: 'Tank Top', value: station.tankHeight, kind: 'normal' },
      { label: 'Critical', value: station.criticalLevel, kind: 'critical' },
      { label: 'Warning', value: station.warningLevel, kind: 'warning' },
      { label: 'Water', value: station.currentLevel, kind: station.status },
      { label: 'Bottom', value: 0, kind: 'normal' }
    ];
  }
  return [
    { label: station.type === 'reservoir' ? 'Crest' : 'Bank', value: station.bankLevel, kind: 'normal' },
    { label: 'Critical', value: station.criticalLevel, kind: 'critical' },
    { label: 'Warning', value: station.warningLevel, kind: 'warning' },
    { label: 'Water', value: station.currentLevel, kind: station.status },
    { label: station.type === 'reservoir' ? 'Basin' : 'Invert', value: station.invertLevel, kind: 'normal' }
  ];
}

function renderScale(container, station) {
  container.innerHTML = '';
  buildScaleRows(station).forEach((row) => {
    const el = document.createElement('div');
    el.className = 'scale-row';
    const label = document.createElement('span');
    label.className = 'scale-label';
    label.textContent = row.label;
    const value = document.createElement('span');
    value.className = `scale-value ${statusClassMap[row.kind] || ''}`;
    value.textContent = `${row.value.toFixed(2)} m`;
    el.append(label, value);
    container.appendChild(el);
  });
}

function createMiniScene(host, station) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x091218);
  scene.fog = new THREE.FogExp2(0x091218, station.type === 'reservoir' ? 0.021 : 0.038);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = station.type === 'reservoir' ? 8 : 4;
  controls.maxDistance = station.type === 'reservoir' ? 30 : 18;
  controls.maxPolarAngle = Math.PI * 0.48;

  scene.add(new THREE.HemisphereLight(0xbfefff, 0x143229, 1.38));
  const key = new THREE.DirectionalLight(0xeefcff, 1.95);
  key.position.set(6, 11, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x47d6ea, 0.78);
  rim.position.set(-6, 4, -7);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(station.type === 'reservoir' ? 18 : 10, 64),
    new THREE.MeshStandardMaterial({ color: 0x091116, roughness: 0.98 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  scene.add(floor);

  const world = new THREE.Group();
  scene.add(world);

  let animateWater;
  if (station.type === 'reservoir') animateWater = buildReservoirScene(world, station);
  else if (station.type === 'channel') animateWater = buildChannelScene(world, station);
  else animateWater = buildTankScene(world, station);

  function resetView() {
    if (station.type === 'reservoir') {
      camera.position.set(11.5, 9.4, 13.8);
      controls.target.set(0, 2.5, -0.8);
    } else if (station.type === 'tank') {
      camera.position.set(7.3, 5.8, 8.8);
      controls.target.set(0, station.tankHeight * 0.46, 0);
    } else {
      const h = station.bankLevel - station.invertLevel;
      const d = Math.max(8.3, h * 1.55);
      camera.position.set(d * 0.82, h * 0.45 + d * 0.42, d);
      controls.target.set(0, Math.max(1.8, h * 0.45), 0);
    }
    controls.update();
  }
  resetView();

  const clock = new THREE.Clock();
  function render() {
    const t = clock.getElapsedTime();
    if (motionEnabled && animateWater) animateWater(t);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  const ro = new ResizeObserver(() => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  return { resetView };
}

function buildReservoirScene(world, station) {
  const maxDepth = station.bankLevel - station.invertLevel;
  const waterDepth = station.currentLevel - station.invertLevel;
  const warningDepth = station.warningLevel - station.invertLevel;
  const criticalDepth = station.criticalLevel - station.invertLevel;
  const radius = 7.4;

  const bowlGeo = makeParabolicHalfBowl(radius, maxDepth, 60, 28);
  const bowl = new THREE.Mesh(
    bowlGeo,
    new THREE.MeshStandardMaterial({
      color: 0x516353,
      roughness: 0.94,
      metalness: 0.01,
      side: THREE.DoubleSide,
      vertexColors: true
    })
  );
  bowl.receiveShadow = true;
  bowl.castShadow = true;
  world.add(bowl);

  const profile = makeBowlProfile(radius, maxDepth, 80);
  const profileLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(profile),
    new THREE.LineBasicMaterial({ color: 0xc9d9d6, transparent: true, opacity: 0.82 })
  );
  profileLine.position.z = 0.02;
  world.add(profileLine);

  const waterRadius = radius * Math.sqrt(THREE.MathUtils.clamp(waterDepth / maxDepth, 0.02, 1));
  const waterSurfaceGeo = new THREE.CircleGeometry(waterRadius, 64, Math.PI, Math.PI);
  const waterSurface = new THREE.Mesh(
    waterSurfaceGeo,
    new THREE.MeshStandardMaterial({
      color: 0x4fe3ff,
      emissive: 0x0d566c,
      emissiveIntensity: 0.58,
      transparent: true,
      opacity: 0.9,
      roughness: 0.08,
      metalness: 0.03,
      side: THREE.DoubleSide
    })
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.rotation.z = Math.PI;
  waterSurface.position.y = waterDepth + 0.04;
  world.add(waterSurface);

  const waterCutShape = new THREE.Shape();
  const xs = [];
  for (let i = 0; i <= 60; i++) xs.push(-waterRadius + (2 * waterRadius * i / 60));
  waterCutShape.moveTo(-waterRadius, waterDepth);
  xs.forEach(x => waterCutShape.lineTo(x, maxDepth * Math.pow(Math.abs(x) / radius, 2)));
  waterCutShape.lineTo(waterRadius, waterDepth);
  waterCutShape.closePath();
  const cutFace = new THREE.Mesh(
    new THREE.ShapeGeometry(waterCutShape),
    new THREE.MeshPhysicalMaterial({
      color: 0x159fc8,
      emissive: 0x063e53,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      side: THREE.DoubleSide
    })
  );
  cutFace.position.z = 0.035;
  world.add(cutFace);

  addReservoirLevelArc(world, radius, maxDepth, warningDepth, 0xf1c96d);
  addReservoirLevelArc(world, radius, maxDepth, criticalDepth, 0xff6d7e);
  addDepthAxis(world, maxDepth, station, -radius - 1.35, 0);
  addCurrentLevelMarker(world, waterDepth, waterRadius + 0.25, station.currentLevel, station.status, 0.06);

  world.position.y = 0.15;
  world.rotation.y = -0.05;

  const pos = waterSurfaceGeo.attributes.position;
  const baseZ = Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
  return (t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const wave = Math.sin(x * 1.0 + t * 1.7) * 0.065 + Math.cos(y * 1.3 - t * 1.35) * 0.045;
      pos.setZ(i, baseZ[i] + wave);
    }
    pos.needsUpdate = true;
    waterSurfaceGeo.computeVertexNormals();
  };
}

function makeParabolicHalfBowl(radius, depth, radialSegments, ringSegments) {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();
  for (let j = 0; j <= ringSegments; j++) {
    const rr = radius * (j / ringSegments);
    const y = depth * Math.pow(rr / radius, 2);
    for (let i = 0; i <= radialSegments; i++) {
      const theta = Math.PI + Math.PI * (i / radialSegments);
      const x = rr * Math.cos(theta);
      const z = rr * Math.sin(theta);
      positions.push(x, y, z);
      const t = j / ringSegments;
      color.setRGB(0.22 - t * 0.06, 0.31 + t * 0.05, 0.24 - t * 0.04);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let j = 0; j < ringSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * (radialSegments + 1) + i;
      const b = a + radialSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeBowlProfile(radius, depth, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const x = -radius + 2 * radius * i / segments;
    const y = depth * Math.pow(Math.abs(x) / radius, 2);
    pts.push(new THREE.Vector3(x, y, 0));
  }
  return pts;
}

function addReservoirLevelArc(world, radius, maxDepth, y, color) {
  const rr = radius * Math.sqrt(THREE.MathUtils.clamp(y / maxDepth, 0.01, 1));
  const curve = new THREE.EllipseCurve(0, 0, rr, rr, Math.PI, Math.PI * 2, false, 0);
  const pts2 = curve.getPoints(72);
  const pts3 = pts2.map(p => new THREE.Vector3(p.x, y + 0.02, p.y));
  world.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts3),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })
  ));
}

function buildChannelScene(world, station) {
  const maxDepth = station.bankLevel - station.invertLevel;
  const waterDepth = station.currentLevel - station.invertLevel;
  const warningDepth = station.warningLevel - station.invertLevel;
  const criticalDepth = station.criticalLevel - station.invertLevel;
  const bottomWidth = 2.6;
  const topWidth = 6.2;
  const extrudeDepth = 4.8;
  const halfZ = extrudeDepth / 2;

  const trough = new THREE.BufferGeometry();
  const v = new Float32Array([
    -bottomWidth/2,0,-halfZ, bottomWidth/2,0,-halfZ, bottomWidth/2,0,halfZ, -bottomWidth/2,0,halfZ,
    -topWidth/2,maxDepth,-halfZ, -bottomWidth/2,0,-halfZ, -bottomWidth/2,0,halfZ, -topWidth/2,maxDepth,halfZ,
    bottomWidth/2,0,-halfZ, topWidth/2,maxDepth,-halfZ, topWidth/2,maxDepth,halfZ, bottomWidth/2,0,halfZ
  ]);
  trough.setAttribute('position', new THREE.BufferAttribute(v, 3));
  trough.setIndex([0,1,2,0,2,3, 4,5,6,4,6,7, 8,9,10,8,10,11]);
  trough.computeVertexNormals();
  const troughMesh = new THREE.Mesh(
    trough,
    new THREE.MeshStandardMaterial({ color: 0x55615b, roughness: 0.92, side: THREE.DoubleSide })
  );
  troughMesh.castShadow = true;
  troughMesh.receiveShadow = true;
  world.add(troughMesh);

  const sectionPts = [
    new THREE.Vector3(-topWidth/2,maxDepth,halfZ),
    new THREE.Vector3(-bottomWidth/2,0,halfZ),
    new THREE.Vector3(bottomWidth/2,0,halfZ),
    new THREE.Vector3(topWidth/2,maxDepth,halfZ)
  ];
  world.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(sectionPts),
    new THREE.LineBasicMaterial({ color: 0xc2d5d8, transparent: true, opacity: 0.72 })
  ));

  const waterShape = getWaterChannelShape(bottomWidth, topWidth, maxDepth, waterDepth);
  const waterGeo = new THREE.ExtrudeGeometry(waterShape, { depth: extrudeDepth - 0.34, bevelEnabled: false });
  waterGeo.translate(0, 0, -(extrudeDepth - 0.34) / 2);
  const waterBody = new THREE.Mesh(
    waterGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x1daed2, emissive: 0x063848, emissiveIntensity: 0.24,
      transparent: true, opacity: 0.78, roughness: 0.13, ior: 1.33, side: THREE.DoubleSide
    })
  );
  waterBody.position.y = 0.04;
  world.add(waterBody);

  const waterTopWidth = bottomWidth + (topWidth - bottomWidth) * THREE.MathUtils.clamp(waterDepth / maxDepth, 0, 1);
  const topGeo = new THREE.PlaneGeometry(waterTopWidth, extrudeDepth - 0.42, 34, 20);
  const top = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({
      color: 0x58e5ff, emissive: 0x0e5166, emissiveIntensity: 0.5,
      transparent: true, opacity: 0.9, roughness: 0.09, side: THREE.DoubleSide
    })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = waterDepth + 0.045;
  world.add(top);

  addLevelPlane(world, topWidth + 0.8, extrudeDepth + 0.25, warningDepth, 0xf1c96d, 0.20);
  addLevelPlane(world, topWidth + 0.8, extrudeDepth + 0.25, criticalDepth, 0xff6d7e, 0.24);
  addDepthAxis(world, maxDepth, station, -4.65, 0);
  addCurrentLevelMarker(world, waterDepth, waterTopWidth/2 + 0.25, station.currentLevel, station.status, halfZ + 0.08);
  world.position.y = 0.12;

  const pos = topGeo.attributes.position;
  const baseZ = Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
  return (t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, baseZ[i] + Math.sin(x*1.7+t*2.05)*0.055 + Math.cos(y*1.9-t*1.55)*0.045);
    }
    pos.needsUpdate = true;
    topGeo.computeVertexNormals();
  };
}

function getWaterChannelShape(bottomWidth, topWidth, maxDepth, waterDepth) {
  const width = bottomWidth + (topWidth - bottomWidth) * THREE.MathUtils.clamp(waterDepth / maxDepth, 0, 1);
  const s = new THREE.Shape();
  s.moveTo(-bottomWidth/2, 0);
  s.lineTo(bottomWidth/2, 0);
  s.lineTo(width/2, waterDepth);
  s.lineTo(-width/2, waterDepth);
  s.closePath();
  return s;
}

function buildTankScene(world, station) {
  const h = station.tankHeight;
  const waterH = station.currentLevel;
  const radius = 2.2;

  const shellGeo = new THREE.CylinderGeometry(radius, radius, h, 64, 1, true, Math.PI * 0.22, Math.PI * 1.56);
  const shell = new THREE.Mesh(
    shellGeo,
    new THREE.MeshStandardMaterial({
      color: 0x8698a2, roughness: 0.48, metalness: 0.34,
      transparent: true, opacity: 0.82, side: THREE.DoubleSide
    })
  );
  shell.position.y = h / 2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  world.add(shell);

  const bottom = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.16, 64),
    new THREE.MeshStandardMaterial({ color: 0x687981, roughness: 0.68, metalness: 0.22 })
  );
  bottom.position.y = 0.08;
  world.add(bottom);

  const waterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.91, radius * 0.91, waterH, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x0eadd9,
      emissive: 0x063f56,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.88,
      roughness: 0.08,
      transmission: 0.08,
      ior: 1.33
    })
  );
  waterBody.position.y = waterH / 2 + 0.08;
  world.add(waterBody);

  const topGeo = new THREE.CircleGeometry(radius * 0.91, 64);
  const top = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({
      color: 0x69eaff, emissive: 0x0a5770, emissiveIntensity: 0.65,
      transparent: true, opacity: 0.96, roughness: 0.06, side: THREE.DoubleSide
    })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = waterH + 0.08;
  world.add(top);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 1.55, Math.max(0.1, waterH)),
    new THREE.MeshBasicMaterial({ color: 0x19bfe9, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  face.position.set(0, waterH / 2 + 0.08, radius * 0.73);
  world.add(face);

  addLevelRing(world, radius * 1.025, station.warningLevel, 0xf1c96d);
  addLevelRing(world, radius * 1.05, station.criticalLevel, 0xff6d7e);
  addDepthAxis(world, h, station, -3.65, 0);
  addCurrentLevelMarker(world, waterH, radius + 0.08, station.currentLevel, station.status, radius * 0.8);
  world.position.y = 0.12;

  const pos = topGeo.attributes.position;
  const baseZ = Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
  return (t) => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, baseZ[i] + Math.sin(x*2.1+t*1.8)*0.045 + Math.cos(y*2.5-t*1.4)*0.035);
    }
    pos.needsUpdate = true;
    topGeo.computeVertexNormals();
  };
}

function addLevelPlane(world, width, depth, y, color, opacity) {
  const p = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide })
  );
  p.rotation.x = -Math.PI / 2;
  p.position.y = y;
  world.add(p);
}

function addLevelRing(world, radius, y, color) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.045, 10, 64),
    new THREE.MeshBasicMaterial({ color })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y + 0.08;
  world.add(ring);
}

function addCurrentLevelMarker(world, y, x, value, status, z = 0) {
  const color = status === 'critical' ? 0xff6d7e : status === 'warning' ? 0xf1c96d : 0x58e5ff;
  world.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x + 0.9, y, z)
    ]),
    new THREE.LineBasicMaterial({ color })
  ));
  const sprite = makeTextSprite(`${value.toFixed(2)} m`, color);
  sprite.position.set(x + 1.65, y, z);
  sprite.scale.set(1.9, 0.54, 1);
  world.add(sprite);
}

function addDepthAxis(world, maxY, station, x = -4.6, z = 0) {
  world.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x, maxY + 0.2, z)
    ]),
    new THREE.LineBasicMaterial({ color: 0x9dc4d0 })
  ));

  const bottom = station.type === 'tank' ? 0 : station.invertLevel;
  const top = station.type === 'tank' ? station.tankHeight : station.bankLevel;
  for (let i = 0; i <= 4; i++) {
    const ratio = i / 4;
    const y = ratio * maxY;
    world.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x - 0.18, y, z),
        new THREE.Vector3(x + 0.22, y, z)
      ]),
      new THREE.LineBasicMaterial({ color: 0x9dc4d0 })
    ));
    const sprite = makeTextSprite((bottom + (top-bottom)*ratio).toFixed(2));
    sprite.position.set(x - 0.9, y, z);
    sprite.scale.set(1.25, 0.36, 1);
    world.add(sprite);
  }
}

function makeTextSprite(text, color = 0xd6edf4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 72);
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillStyle = `#${new THREE.Color(color).getHexString()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 36);
  const tex = new THREE.CanvasTexture(canvas);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
}
