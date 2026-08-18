import * as THREEBase from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';

// All three water-surface materials use these colors in app.js.
// Keeping the polish here lets WL01, channel stations and tanks receive
// exactly the same specular/reflection treatment without changing geometry.
const WATER_SURFACE_COLORS = new Set([
  0x4fe3ff, // reservoir surface
  0x58e5ff, // channel surface
  0x69eaff, // tank surface
]);

const originalOnBeforeRender = THREEBase.Mesh.prototype.onBeforeRender;

THREEBase.Mesh.prototype.onBeforeRender = function (...args) {
  const material = args[4];
  const materials = Array.isArray(material) ? material : [material];

  for (const mat of materials) {
    if (!mat?.color || mat.userData?.__uniformWaterReflection) continue;
    if (!WATER_SURFACE_COLORS.has(mat.color.getHex())) continue;

    // Same reflective look on every visible water surface.
    if ('roughness' in mat) mat.roughness = 0.035;
    if ('metalness' in mat) mat.metalness = 0.22;
    if ('envMapIntensity' in mat) mat.envMapIntensity = 1.4;
    if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.34;

    mat.userData.__uniformWaterReflection = true;
    mat.needsUpdate = true;
  }

  if (originalOnBeforeRender) {
    originalOnBeforeRender.apply(this, args);
  }
};

export * from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
