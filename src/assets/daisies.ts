import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface DaisiesAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  envelopeHitProxy: THREE.Mesh;
  setInspecting: (inspecting: boolean) => void;
  triggerEnvelopePulse: () => void;
  update: (elapsed: number, delta: number) => void;
  triggerTap: () => void;
}

function createDaisyHead(
  petalGeo: THREE.BufferGeometry,
  petalMat: THREE.Material,
  centerGeo: THREE.BufferGeometry,
  centerMat: THREE.Material,
  scale: number,
): THREE.Group {
  const head = new THREE.Group();
  const center = new THREE.Mesh(centerGeo, centerMat);
  center.scale.set(1, 0.52, 1);
  center.castShadow = true;
  head.add(center);

  const petalCount = 12;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(angle) * 0.048, -0.004, Math.sin(angle) * 0.048);
    petal.rotation.y = -angle;
    petal.rotation.z = -0.16;
    petal.castShadow = true;
    head.add(petal);
  }

  head.scale.setScalar(scale);
  return head;
}

function createEnvelopeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;

  // Warm cream stationery stock
  ctx.fillStyle = '#FAF3E6';
  ctx.fillRect(0, 0, 256, 180);

  // Subtle paper border
  ctx.strokeStyle = 'rgba(130, 108, 88, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 172);

  // Diagonal fold creases + top triangular flap
  ctx.strokeStyle = 'rgba(120, 98, 78, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, 174);
  ctx.lineTo(128, 92);
  ctx.lineTo(250, 174);
  ctx.stroke();

  ctx.fillStyle = '#F3E8D5';
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(128, 102);
  ctx.lineTo(252, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDaisies(): DaisiesAsset {
  const group = new THREE.Group();
  group.position.set(-2.15, 0, 0.82);

  group.add(createContactShadow(0.24, 0.24, 0.45));

  // Lathed matte off-white ceramic vase
  const vasePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.155, 0.065),
    new THREE.Vector2(0.175, 0.16),
    new THREE.Vector2(0.142, 0.27),
    new THREE.Vector2(0.095, 0.345),
    new THREE.Vector2(0.112, 0.388),
    new THREE.Vector2(0.098, 0.392),
    new THREE.Vector2(0.084, 0.34),
  ];
  const vaseGeo = new THREE.LatheGeometry(vasePoints, 28);
  const vaseMat = new THREE.MeshStandardMaterial({
    color: '#F3EDE3',
    roughness: 0.64,
    metalness: 0.02,
  });
  const vase = new THREE.Mesh(vaseGeo, vaseMat);
  vase.castShadow = true;
  vase.receiveShadow = true;
  group.add(vase);

  // Decorative subtle ceramic flutes around the belly of the vase
  const fluteGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8);
  const fluteMat = new THREE.MeshStandardMaterial({ color: '#EAE1D4', roughness: 0.7 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, fluteMat);
    flute.position.set(Math.cos(a) * 0.164, 0.17, Math.sin(a) * 0.164);
    group.add(flute);
  }

  // Twine ribbon around vase neck
  const twine = new THREE.Mesh(
    new THREE.TorusGeometry(0.099, 0.008, 8, 22),
    new THREE.MeshStandardMaterial({ color: '#BA9B77', roughness: 0.92 }),
  );
  twine.rotation.x = Math.PI / 2;
  twine.position.y = 0.345;
  group.add(twine);

  // Shared flower geometries & materials
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5E804B', roughness: 0.76, metalness: 0.0 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#6E9158', roughness: 0.72, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.52, metalness: 0.0 });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#EAB036', roughness: 0.65, metalness: 0.02 });

  const petalGeo = new THREE.SphereGeometry(0.028, 10, 8);
  petalGeo.scale(1.55, 0.24, 0.62);
  const centerGeo = new THREE.SphereGeometry(0.032, 14, 10);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.028, 0.04, 0, 0.095);
  leafShape.quadraticCurveTo(-0.028, 0.04, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  // 9 gently arched daisy stems pivoting inside the vase neck
  const bouquetRoot = new THREE.Group();
  bouquetRoot.position.y = 0.34;
  group.add(bouquetRoot);

  const flowerConfigs: Array<{ dx: number; dy: number; dz: number; scale: number; phase: number }> = [
    { dx: 0.0, dy: 0.44, dz: 0.0, scale: 1.08, phase: 0.0 },
    { dx: -0.17, dy: 0.37, dz: 0.08, scale: 0.96, phase: 0.9 },
    { dx: 0.16, dy: 0.38, dz: 0.09, scale: 0.98, phase: 1.7 },
    { dx: -0.14, dy: 0.35, dz: -0.13, scale: 0.92, phase: 2.5 },
    { dx: 0.15, dy: 0.34, dz: -0.12, scale: 0.94, phase: 3.3 },
    { dx: 0.01, dy: 0.33, dz: 0.19, scale: 0.9, phase: 4.1 },
    { dx: -0.02, dy: 0.36, dz: -0.18, scale: 0.88, phase: 4.9 },
    { dx: -0.22, dy: 0.25, dz: -0.01, scale: 0.84, phase: 5.5 },
    { dx: 0.21, dy: 0.26, dz: 0.01, scale: 0.86, phase: 2.1 },
  ];

  const stemPivots: Array<{ pivot: THREE.Group; phase: number }> = [];

  for (const cfg of flowerConfigs) {
    const pivot = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0),
      new THREE.Vector3(cfg.dx * 0.38, cfg.dy * 0.55, cfg.dz * 0.38),
      new THREE.Vector3(cfg.dx, cfg.dy, cfg.dz),
    ]);
    const stemGeo = new THREE.TubeGeometry(curve, 12, 0.0085, 7, false);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.castShadow = true;
    pivot.add(stemMesh);

    // Small leaf along stem
    const midPt = curve.getPoint(0.46);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(midPt);
    leaf.rotation.set(0.45, Math.atan2(cfg.dx, cfg.dz), 0.35);
    pivot.add(leaf);

    // Daisy blossom oriented slightly outward/upward
    const head = createDaisyHead(petalGeo, petalMat, centerGeo, centerMat, cfg.scale);
    head.position.set(cfg.dx, cfg.dy, cfg.dz);
    head.rotation.x = cfg.dz * 1.55 + 0.12;
    head.rotation.z = -cfg.dx * 1.55;
    pivot.add(head);

    bouquetRoot.add(pivot);
    stemPivots.push({ pivot, phase: cfg.phase });
  }

  // Small 3D cream paper envelope with tiny terracotta wax seal tucked directly among the daisy stems
  const envelopePivot = new THREE.Group();
  envelopePivot.position.set(0.06, 0.165, 0.095);
  envelopePivot.rotation.set(-0.22, 0.42, -0.18);
  bouquetRoot.add(envelopePivot);

  const envTex = createEnvelopeTexture();
  const envPaperMat = new THREE.MeshStandardMaterial({
    color: '#FAF3E6',
    roughness: 0.78,
    metalness: 0.0,
    emissive: '#F2C99A',
    emissiveIntensity: 0,
  });
  const envFrontMat = new THREE.MeshStandardMaterial({
    map: envTex,
    roughness: 0.76,
    metalness: 0.0,
    emissive: '#F2C99A',
    emissiveIntensity: 0,
  });

  const envBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.102, 0.012),
    [envPaperMat, envPaperMat, envPaperMat, envPaperMat, envFrontMat, envPaperMat],
  );
  envBody.castShadow = true;
  envelopePivot.add(envBody);

  // Tiny embossed wax seal dot on front of envelope flap
  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.0155, 0.006, 16),
    new THREE.MeshStandardMaterial({
      color: '#B85042',
      roughness: 0.32,
      metalness: 0.08,
      emissive: '#C86D5C',
      emissiveIntensity: 0.12,
    }),
  );
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, -0.004, 0.008);
  envelopePivot.add(waxSeal);

  // Generous invisible raycast proxy specifically for tapping the tucked envelope in 3D Inspect Mode
  const envelopeHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.2, 0.14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  envelopePivot.add(envelopeHitProxy);

  // Desk-level hit proxy for the whole bouquet
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.22, 0.88, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.44;
  group.add(hitProxy);

  let tapEnergy = 0;
  let inspecting = false;
  let envelopeLift = 0;

  return {
    group,
    hitProxy,
    envelopeHitProxy,
    setInspecting(next: boolean) {
      inspecting = next;
    },
    triggerEnvelopePulse() {
      envelopeLift = 1.0;
    },
    triggerTap() {
      tapEnergy = 1.0;
    },
    update(elapsed: number, delta: number) {
      if (tapEnergy > 0.001) {
        tapEnergy = THREE.MathUtils.damp(tapEnergy, 0, 3.2, delta);
      } else {
        tapEnergy = 0;
      }

      if (envelopeLift > 0.001) {
        envelopeLift = THREE.MathUtils.damp(envelopeLift, 0, 4.2, delta);
      } else {
        envelopeLift = 0;
      }

      const bounce = Math.sin(elapsed * 11) * tapEnergy * 0.12;
      bouquetRoot.rotation.z = bounce;
      bouquetRoot.rotation.x = Math.cos(elapsed * 9.5) * tapEnergy * 0.08;

      for (let i = 0; i < stemPivots.length; i++) {
        const sp = stemPivots[i];
        sp.pivot.rotation.z = Math.sin(elapsed * 1.65 + sp.phase) * 0.042;
        sp.pivot.rotation.x = Math.cos(elapsed * 1.3 + sp.phase) * 0.034;
      }

      // Subtle warm highlight & gentle float on tucked envelope during 3D Inspect Mode
      const targetEmissive = inspecting ? 0.14 + Math.sin(elapsed * 3.1) * 0.06 : 0;
      envFrontMat.emissiveIntensity = THREE.MathUtils.damp(envFrontMat.emissiveIntensity, targetEmissive, 6, delta);
      envPaperMat.emissiveIntensity = envFrontMat.emissiveIntensity;

      const baseEnvY = 0.165;
      const hoverFloat = inspecting ? Math.sin(elapsed * 2.8) * 0.012 : 0;
      envelopePivot.position.y = baseEnvY + hoverFloat + envelopeLift * 0.055;
      const targetScale = inspecting ? 1.12 + envelopeLift * 0.12 : 1.0;
      const curScale = THREE.MathUtils.damp(envelopePivot.scale.x, targetScale, 8, delta);
      envelopePivot.scale.setScalar(curScale);
    },
  };
}
