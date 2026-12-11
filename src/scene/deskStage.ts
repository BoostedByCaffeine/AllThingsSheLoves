import * as THREE from 'three';

function createOakTexture(maxAnisotropy: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Warm honey-oak base
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#D4B08C');
  grad.addColorStop(0.35, '#DCBA96');
  grad.addColorStop(0.7, '#CEAA84');
  grad.addColorStop(1, '#D7B48F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle wood planks & organic grain fibers running horizontally (along X)
  const plankCount = 6;
  const plankHeight = size / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankHeight;
    const shadeShift = (p % 2 === 0 ? 1 : -1) * 5;
    ctx.fillStyle = `rgba(${170 + shadeShift}, ${126 + shadeShift}, ${88 + shadeShift}, 0.08)`;
    ctx.fillRect(0, y0, size, plankHeight);

    // Subtle plank seam
    ctx.fillStyle = 'rgba(112, 78, 50, 0.14)';
    ctx.fillRect(0, y0, size, 2);
    bctx.fillStyle = '#606060';
    bctx.fillRect(0, y0, size, 2);

    // Fine fibers
    for (let i = 0; i < 95; i++) {
      const fy = y0 + (i / 95) * plankHeight + Math.sin(i * 1.9 + p) * 2;
      const alpha = 0.03 + ((i * 17 + p * 31) % 10) * 0.008;
      ctx.strokeStyle = i % 3 === 0 ? `rgba(255, 240, 220, ${alpha})` : `rgba(118, 82, 52, ${alpha})`;
      ctx.lineWidth = 1 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let x = 0; x <= size; x += 64) {
        const wave = Math.sin(x * 0.006 + p * 2.1 + i * 0.3) * 3.5;
        ctx.lineTo(x, fy + wave);
      }
      ctx.stroke();

      bctx.strokeStyle = i % 2 === 0 ? 'rgba(150,150,150,0.18)' : 'rgba(108,108,108,0.18)';
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(0, fy);
      bctx.lineTo(size, fy);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.3, 1.3);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.3, 1.3);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

let cachedContactShadowTex: THREE.CanvasTexture | null = null;

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(35, 24, 18, 0.58)');
  grad.addColorStop(0.45, 'rgba(35, 24, 18, 0.24)');
  grad.addColorStop(0.8, 'rgba(35, 24, 18, 0.05)');
  grad.addColorStop(1, 'rgba(35, 24, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  cachedContactShadowTex = tex;
  return tex;
}

export function createContactShadow(radiusX: number, radiusZ: number, opacity = 0.48): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.003;
  return mesh;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export const DESK_DIMS = {
  width: 6.68,
  depth: 3.75,
  radius: 0.38,
  topY: 0,
} as const;

/**
 * Exact signed-distance check for whether an (x, z) point lies inside the rounded tabletop
 * with an optional inward margin so settled confetti never overhangs rounded corners.
 */
export function isInsideDeskBounds(x: number, z: number, margin = 0.06): boolean {
  const halfW = DESK_DIMS.width / 2 - margin;
  const halfD = DESK_DIMS.depth / 2 - margin;
  const r = Math.max(0.02, DESK_DIMS.radius - margin);
  const qx = Math.abs(x) - (halfW - r);
  const qz = Math.abs(z) - (halfD - r);
  const outX = Math.max(qx, 0);
  const outZ = Math.max(qz, 0);
  const dist = Math.hypot(outX, outZ) + Math.min(Math.max(qx, qz), 0) - r;
  return dist <= 0;
}

export function createDeskStage(scene: THREE.Scene, maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  const { map, bumpMap } = createOakTexture(maxAnisotropy);

  const width = DESK_DIMS.width;
  const depth = DESK_DIMS.depth;
  const radius = DESK_DIMS.radius;
  const thickness = 0.16;
  const bevel = 0.03;

  const shape = createRoundedRectShape(width - bevel * 2, depth - bevel * 2, radius);
  const topGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 18,
  });
  // Rotate so extrusion lies horizontally with top surface right at y = 0
  topGeo.rotateX(Math.PI / 2);
  topGeo.computeBoundingBox();
  if (topGeo.boundingBox) {
    const maxY = topGeo.boundingBox.max.y;
    topGeo.translate(0, -maxY, 0);
  }

  // Normalize top UVs for crisp wood grain
  const pos = topGeo.attributes.position;
  const uv = topGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + width / 2) / width, (pos.getZ(i) + depth / 2) / depth);
  }
  uv.needsUpdate = true;

  const oakMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.008,
    roughness: 0.72,
    metalness: 0.02,
  });

  const tabletop = new THREE.Mesh(topGeo, oakMat);
  tabletop.receiveShadow = true;
  tabletop.castShadow = true;
  group.add(tabletop);

  // Recessed darker walnut under-apron
  const apronShape = createRoundedRectShape(width - 0.64, depth - 0.56, 0.25);
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  apronGeo.rotateX(Math.PI / 2);
  apronGeo.translate(0, -thickness + 0.01, 0);
  const underWoodMat = new THREE.MeshStandardMaterial({
    color: '#8C6849',
    roughness: 0.82,
    metalness: 0.02,
  });
  const apron = new THREE.Mesh(apronGeo, underWoodMat);
  apron.castShadow = true;
  group.add(apron);

  // Four gently splayed mid-century oak legs with brushed brass ferrules
  const legGeo = new THREE.CylinderGeometry(0.068, 0.044, 1.85, 18);
  const ferruleGeo = new THREE.CylinderGeometry(0.048, 0.042, 0.18, 18);
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#C8A56B',
    roughness: 0.28,
    metalness: 0.86,
  });

  const legOffsets: Array<[number, number, number, number]> = [
    [-2.74, -1.32, -0.09, 0.07],
    [2.74, -1.32, 0.09, 0.07],
    [-2.74, 1.32, -0.09, -0.07],
    [2.74, 1.32, 0.09, -0.07],
  ];

  for (const [lx, lz, rz, rx] of legOffsets) {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, -thickness - 0.04, lz);
    legGroup.rotation.set(rx, 0, rz);

    const leg = new THREE.Mesh(legGeo, underWoodMat);
    leg.position.y = -0.9;
    legGroup.add(leg);

    const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
    ferrule.position.y = -1.75;
    legGroup.add(ferrule);

    group.add(legGroup);
  }

  // Warm textured linen beige runner (#D6C5B3) so the ivory cake & white stand stand out cleanly
  const linenCanvas = document.createElement('canvas');
  linenCanvas.width = 256;
  linenCanvas.height = 256;
  const lctx = linenCanvas.getContext('2d')!;
  lctx.fillStyle = '#D6C5B3';
  lctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    lctx.fillStyle = i % 8 === 0 ? 'rgba(255, 248, 238, 0.14)' : 'rgba(138, 114, 92, 0.1)';
    lctx.fillRect(0, i, 256, 1.5);
    lctx.fillRect(i, 0, 1.5, 256);
  }
  const linenTex = new THREE.CanvasTexture(linenCanvas);
  linenTex.colorSpace = THREE.SRGBColorSpace;
  linenTex.wrapS = THREE.RepeatWrapping;
  linenTex.wrapT = THREE.RepeatWrapping;
  linenTex.repeat.set(3, 7);
  linenTex.anisotropy = maxAnisotropy;

  const runnerGeo = new THREE.BoxGeometry(1.18, 0.008, 2.98);
  const runnerMat = new THREE.MeshStandardMaterial({
    map: linenTex,
    color: '#FFFFFF',
    roughness: 0.94,
    metalness: 0.0,
  });
  const runner = new THREE.Mesh(runnerGeo, runnerMat);
  runner.position.set(0, 0.004, -0.14);
  runner.receiveShadow = true;
  group.add(runner);

  // Subtle woven stitch border lines along the linen runner
  const trimGeo = new THREE.BoxGeometry(0.016, 0.009, 2.98);
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#BFA992',
    roughness: 0.9,
  });
  const trimL = new THREE.Mesh(trimGeo, trimMat);
  trimL.position.set(-0.54, 0.0045, -0.14);
  const trimR = trimL.clone();
  trimR.position.x = 0.54;
  group.add(trimL, trimR);

  // Subtle floor plane below table for horizon grounding
  const floorShadow = createContactShadow(4.2, 2.6, 0.24);
  floorShadow.position.y = -1.96;
  group.add(floorShadow);

  scene.add(group);
  return group;
}
