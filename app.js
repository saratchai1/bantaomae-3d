import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const stations = [
  {
    id: 'WL01',
    name: 'อ่างเก็บน้ำบางเท่าแม่',
    type: 'channel',
    status: 'normal',
    trend: 'Stable',
    currentLevel: 86.47,
    waterDepth: 5.83,
    invertLevel: 80.64,
    bankLevel: 88.10,
    warningLevel: 86.90,
    criticalLevel: 87.40,
    freeboard: 1.63,
    note: 'Extruded 3D cross-section. Width/depth in perspective is presentation-only.',
  },
  {
    id: 'WL03',
    name: 'กม.1+270',
    type: 'channel',
    status: 'critical',
    trend: 'Rising',
    currentLevel: 64.74,
    waterDepth: 4.36,
    invertLevel: 60.38,
    bankLevel: 65.20,
    warningLevel: 64.20,
    criticalLevel: 64.70,
    freeboard: 0.46,
    note: 'Critical example: highlight is on the level threshold, not on terrain scale.',
  },
  {
    id: 'WL06',
    name: 'กม.4+225',
    type: 'channel',
    status: 'normal',
    trend: 'Rising',
    currentLevel: 48.16,
    waterDepth: 3.92,
    invertLevel: 44.24,
    bankLevel: 49.50,
    warningLevel: 48.50,
    criticalLevel: 49.00,
    freeboard: 1.34,
    note: 'Vertical reading is preserved; canal width is stylized for readability.',
  },
  {
    id: 'WL08',
    name: 'กม.7+389',
    type: 'channel',
    status: 'normal',
    trend: 'Rising',
    currentLevel: 31.88,
    waterDepth: 2.72,
    invertLevel: 29.16,
    bankLevel: 32.50,
    warningLevel: 31.95,
    criticalLevel: 32.20,
    freeboard: 0.62,
    note: 'Channel section shown in 3D cutaway, with water surface motion for quick interpretation.',
  },
  {
    id: 'TANK01',
    name: 'ถังเก็บน้ำ 3000 ลบ.ม.',
    type: 'tank',
    status: 'normal',
    trend: 'Stable',
    currentLevel: 3.00,
    tankHeight: 4.70,
    warningLevel: 3.45,
    criticalLevel: 3.95,
    freeboard: 1.70,
    note: 'Tank shown as 3D cutaway. Water height is the primary data channel.',
  },
  {
    id: 'TANK02',
    name: 'ถังเก็บน้ำ 3000 ลบ.ม.',
    type: 'tank',
    status: 'normal',
    trend: 'Stable',
    currentLevel: 3.39,
    tankHeight: 4.90,
    warningLevel: 3.60,
    criticalLevel: 4.10,
    freeboard: 1.51,
    note: '3D cylindrical section replaces the former flat 2D tank graphic.',
  },
];

const grid = document.getElementById('stations-grid');
const template = document.getElementById('station-card-template');
const toggleMotionBtn = document.getElementById('toggle-motion');

const statusClassMap = {
  normal: 'status-normal',
  warning: 'status-warning',
  critical: 'status-critical',
};

let motionEnabled = true;
const sceneControllers = [];

stations.forEach((station) => {
  const node = template.content.firstElementChild.cloneNode(true);

  node.querySelector('.station-code').textContent = station.id;
  node.querySelector('.station-name').textContent = station.name;
  node.querySelector('.current-value').textContent = `${station.currentLevel.toFixed(2)} m`;
  node.querySelector('.depth-value').textContent = `${getDepthText(station)} m`;
  node.querySelector('.freeboard-value').textContent = `${station.freeboard.toFixed(2)} m`;
  node.querySelector('.section-note').textContent = station.note;

  const statusBadge = node.querySelector('.status-badge');
  statusBadge.textContent = station.status.toUpperCase();
  statusBadge.className = `status-badge ${statusClassMap[station.status]}`;

  const trendChip = node.querySelector('.trend-chip');
  trendChip.textContent = `Trend: ${station.trend}`;
  trendChip.className = `trend-chip ${statusClassMap[station.status]}`;

  renderScale(node.querySelector('.level-scale'), station);

  const sceneHost = node.querySelector('.mini-scene');
  const controller = createMiniScene(sceneHost, station);
  sceneControllers.push(controller);

  node.querySelector('.focus-btn').addEventListener('click', () => controller.resetView());
  grid.appendChild(node);
});

updateSummary();

toggleMotionBtn.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  toggleMotionBtn.textContent = motionEnabled ? 'Pause Water Motion' : 'Resume Water Motion';
});

function updateSummary() {
  document.getElementById('summary-stations').textContent = String(stations.length);
  document.getElementById('summary-critical').textContent = String(stations.filter((s) => s.status === 'critical').length);
  document.getElementById('summary-normal').textContent = String(stations.filter((s) => s.status === 'normal').length);
}

function getDepthText(station) {
  if (station.type === 'tank') return station.currentLevel.toFixed(2);
  return station.waterDepth.toFixed(2);
}

function renderScale(container, station) {
  const rows = buildScaleRows(station);
  container.innerHTML = '';
  rows.forEach((row) => {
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

function buildScaleRows(station) {
  if (station.type === 'tank') {
    return [
      { label: 'Tank Top', value: station.tankHeight, kind: 'normal' },
      { label: 'Critical', value: station.criticalLevel, kind: 'critical' },
      { label: 'Warning', value: station.warningLevel, kind: 'warning' },
      { label: 'Water', value: station.currentLevel, kind: station.status },
      { label: 'Bottom', value: 0, kind: 'normal' },
    ];
  }

  return [
    { label: 'Bank', value: station.bankLevel, kind: 'normal' },
    { label: 'Critical', value: station.criticalLevel, kind: 'critical' },
    { label: 'Warning', value: station.warningLevel, kind: 'warning' },
    { label: 'Water', value: station.currentLevel, kind: station.status },
    { label: 'Invert', value: station.invertLevel, kind: 'normal' },
  ];
}

function createMiniScene(host, station) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x091218);
  scene.fog = new THREE.FogExp2(0x091218, 0.038);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 80);
  camera.position.set(7.2, 5.8, 8.0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.target.set(0, 1.85, 0);

  scene.add(new THREE.HemisphereLight(0xbfefff, 0x133024, 1.3));

  const key = new THREE.DirectionalLight(0xeefcff, 1.9);
  key.position.set(5, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x47d6ea, 0.8);
  rim.position.set(-5, 3, -6);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(10, 48),
    new THREE.MeshStandardMaterial({ color: 0x091116, roughness: 0.98 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  scene.add(floor);

  const world = new THREE.Group();
  scene.add(world);

  let animateWater;
  if (station.type === 'channel') {
    animateWater = buildChannelScene(world, station);
  } else {
    animateWater = buildTankScene(world, station);
  }

  resetView();

  const clock = new THREE.Clock();
  function render() {
    const elapsed = clock.getElapsedTime();
    if (motionEnabled && animateWater) animateWater(elapsed);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  function resetView() {
    const visualHeight = station.type === 'tank'
      ? station.tankHeight
      : station.bankLevel - station.invertLevel;
    const targetY = Math.max(1.8, visualHeight * 0.45);
    const dist = Math.max(8.2, visualHeight * 1.55);
    camera.position.set(dist * 0.82, targetY + dist * 0.42, dist);
    controls.target.set(0, targetY, 0);
    controls.update();
  }

  const ro = new ResizeObserver(() => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });
  ro.observe(host);

  return { resetView };
}

function buildChannelScene(world, station) {
  const maxDepth = station.bankLevel - station.invertLevel;
  const waterDepth = station.currentLevel - station.invertLevel;
  const warningDepth = station.warningLevel - station.invertLevel;
  const criticalDepth = station.criticalLevel - station.invertLevel;

  // Horizontal dimensions are deliberately stylized. Only the Y-axis is data-driven.
  const bottomWidth = 2.6;
  const topWidth = 6.2;
  const extrudeDepth = 4.8;
  const halfZ = extrudeDepth / 2;

  const troughMaterial = new THREE.MeshStandardMaterial({
    color: 0x55615b,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Open 3D trough: bottom + two sloped banks.
  const trough = new THREE.BufferGeometry();
  const verts = new Float32Array([
    -bottomWidth/2, 0, -halfZ,
     bottomWidth/2, 0, -halfZ,
     bottomWidth/2, 0,  halfZ,
    -bottomWidth/2, 0,  halfZ,

    -topWidth/2, maxDepth, -halfZ,
    -bottomWidth/2, 0, -halfZ,
    -bottomWidth/2, 0,  halfZ,
    -topWidth/2, maxDepth,  halfZ,

     bottomWidth/2, 0, -halfZ,
     topWidth/2, maxDepth, -halfZ,
     topWidth/2, maxDepth,  halfZ,
     bottomWidth/2, 0,  halfZ,
  ]);
  const idx = [
    0,1,2, 0,2,3,
    4,5,6, 4,6,7,
    8,9,10, 8,10,11,
  ];
  trough.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  trough.setIndex(idx);
  trough.computeVertexNormals();

  const troughMesh = new THREE.Mesh(trough, troughMaterial);
  troughMesh.castShadow = true;
  troughMesh.receiveShadow = true;
  world.add(troughMesh);

  const sectionPts = [
    new THREE.Vector3(-topWidth/2, maxDepth, halfZ),
    new THREE.Vector3(-bottomWidth/2, 0, halfZ),
    new THREE.Vector3(bottomWidth/2, 0, halfZ),
    new THREE.Vector3(topWidth/2, maxDepth, halfZ),
  ];
  const sectionEdge = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(sectionPts),
    new THREE.LineBasicMaterial({ color: 0xc2d5d8, transparent: true, opacity: 0.72 })
  );
  world.add(sectionEdge);

  const waterShape = getWaterChannelShape(bottomWidth, topWidth, maxDepth, waterDepth);
  const waterGeo = new THREE.ExtrudeGeometry(waterShape, {
    depth: extrudeDepth - 0.34,
    bevelEnabled: false,
    curveSegments: 16,
  });
  waterGeo.translate(0, 0, -(extrudeDepth - 0.34) / 2);

  const waterBody = new THREE.Mesh(
    waterGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x1daed2,
      transmission: 0.18,
      transparent: true,
      opacity: 0.78,
      roughness: 0.13,
      metalness: 0,
      thickness: 0.55,
      ior: 1.33,
      side: THREE.DoubleSide,
    })
  );
  waterBody.position.y = 0.04;
  world.add(waterBody);

  const waterTopWidth = bottomWidth + (topWidth - bottomWidth) * THREE.MathUtils.clamp(waterDepth / maxDepth, 0, 1);
  const topPlaneGeo = new THREE.PlaneGeometry(waterTopWidth, extrudeDepth - 0.42, 34, 20);
  const topPlaneMat = new THREE.MeshStandardMaterial({
    color: 0x58e5ff,
    emissive: 0x0e5166,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.88,
    roughness: 0.1,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const topSurface = new THREE.Mesh(topPlaneGeo, topPlaneMat);
  topSurface.rotation.x = -Math.PI / 2;
  topSurface.position.set(0, waterDepth + 0.045, 0);
  world.add(topSurface);

  addLevelPlane(world, topWidth + 0.8, extrudeDepth + 0.25, warningDepth, 0xf1c96d, 0.23);
  addLevelPlane(world, topWidth + 0.8, extrudeDepth + 0.25, criticalDepth, 0xff6d7e, 0.28);
  addDepthAxis(world, maxDepth, station);
  addCurrentLevelMarker(world, waterDepth, waterTopWidth / 2 + 0.25, station.currentLevel, station.status);

  world.position.y = 0.12;

  const surfacePositions = topPlaneGeo.attributes.position;
  const baseZ = Array.from({ length: surfacePositions.count }, (_, i) => surfacePositions.getZ(i));
  return (t) => {
    for (let i = 0; i < surfacePositions.count; i++) {
      const x = surfacePositions.getX(i);
      const y = surfacePositions.getY(i);
      const wave = Math.sin(x * 1.7 + t * 2.05) * 0.055 + Math.cos(y * 1.9 - t * 1.55) * 0.045;
      surfacePositions.setZ(i, baseZ[i] + wave);
    }
    surfacePositions.needsUpdate = true;
    topPlaneGeo.computeVertexNormals();
    waterBody.position.y = 0.04 + Math.sin(t * 1.9) * 0.006;
  };
}
function getWaterChannelShape(bottomWidth, topWidth, maxDepth, waterDepth) {
  const widthAtSurface = bottomWidth + (topWidth - bottomWidth) * THREE.MathUtils.clamp(waterDepth / maxDepth, 0, 1);
  const shape = new THREE.Shape();
  shape.moveTo(-bottomWidth / 2, 0);
  shape.lineTo(bottomWidth / 2, 0);
  shape.lineTo(widthAtSurface / 2, waterDepth);
  shape.lineTo(-widthAtSurface / 2, waterDepth);
  shape.closePath();
  return shape;
}

function buildTankScene(world, station) {
  const maxHeight = station.tankHeight;
  const waterHeight = station.currentLevel;
  const radius = 2.2;

  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, maxHeight, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x7d8e97, roughness: 0.52, metalness: 0.34, side: THREE.DoubleSide })
  );
  shell.position.y = maxHeight / 2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  world.add(shell);

  const bottom = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.18, 48),
    new THREE.MeshStandardMaterial({ color: 0x67747b, roughness: 0.7, metalness: 0.25 })
  );
  bottom.position.y = 0.09;
  bottom.receiveShadow = true;
  world.add(bottom);

  const roofRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.08, 16, 48),
    new THREE.MeshStandardMaterial({ color: 0xa8b5bc, roughness: 0.4, metalness: 0.45 })
  );
  roofRing.rotation.x = Math.PI / 2;
  roofRing.position.y = maxHeight;
  world.add(roofRing);

  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x20b6da,
    transmission: 0.28,
    transparent: true,
    opacity: 0.9,
    roughness: 0.12,
    metalness: 0.0,
    ior: 1.33,
    thickness: 0.8,
  });

  const waterCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, waterHeight, 48),
    waterMaterial
  );
  waterCylinder.position.y = waterHeight / 2;
  waterCylinder.castShadow = true;
  waterCylinder.receiveShadow = true;
  world.add(waterCylinder);

  const topGeo = new THREE.CircleGeometry(radius * 0.92, 40);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x61e6ff,
    emissive: 0x0f4b61,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = waterHeight;
  world.add(top);

  addLevelRing(world, radius * 1.03, station.warningLevel, 0xf1c96d);
  addLevelRing(world, radius * 1.06, station.criticalLevel, 0xff6d7e);
  addDepthAxis(world, maxHeight, station);

  world.position.y = 0.15;

  const positions = topGeo.attributes.position;
  return (t) => {
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const wave = Math.sin(x * 2.2 + t * 2.0) * 0.05 + Math.cos(y * 2.6 - t * 1.6) * 0.05;
      positions.setZ(i, wave);
    }
    positions.needsUpdate = true;
    topGeo.computeVertexNormals();
    waterCylinder.position.y = waterHeight / 2 + Math.sin(t * 1.9) * 0.008;
  };
}

function addLevelPlane(world, width, depth, y, color, opacity) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(0, y, 0);
  world.add(plane);
}

function addLevelRing(world, radius, y, color) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.045, 10, 60),
    new THREE.MeshBasicMaterial({ color })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y;
  world.add(ring);
}


function addCurrentLevelMarker(world, y, x, value, status) {
  const color = status === 'critical' ? 0xff6d7e : status === 'warning' ? 0xf1c96d : 0x58e5ff;
  const pts = [
    new THREE.Vector3(x, y, 2.55),
    new THREE.Vector3(x + 0.8, y, 2.55),
  ];
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color })
  );
  world.add(line);

  const sprite = makeTextSprite(`${value.toFixed(2)} m`, color);
  sprite.position.set(x + 1.55, y, 2.55);
  sprite.scale.set(1.75, 0.5, 1);
  world.add(sprite);
}

function addDepthAxis(world, maxY, station) {
  const axisHeight = maxY + 0.3;
  const points = [
    new THREE.Vector3(-4.6, 0, 0),
    new THREE.Vector3(-4.6, axisHeight, 0),
  ];
  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0x9dc4d0 })
  );
  world.add(axis);

  const tickCount = 4;
  const valueBottom = station.type === 'tank' ? 0 : station.invertLevel;
  const valueTop = station.type === 'tank' ? station.tankHeight : station.bankLevel;
  for (let i = 0; i <= tickCount; i++) {
    const ratio = i / tickCount;
    const y = ratio * maxY;
    const tick = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-4.8, y, 0),
        new THREE.Vector3(-4.35, y, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x9dc4d0 })
    );
    world.add(tick);

    const actualValue = valueBottom + (valueTop - valueBottom) * ratio;
    const sprite = makeTextSprite(actualValue.toFixed(2));
    sprite.position.set(-5.55, y, 0);
    sprite.scale.set(1.2, 0.34, 1);
    world.add(sprite);
  }
}

function makeTextSprite(text, color = 0xd6edf4) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(7, 16, 20, 0.0)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillStyle = `#${new THREE.Color(color).getHexString()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  return new THREE.Sprite(material);
}
