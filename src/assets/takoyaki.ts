import * as THREE from 'three';
import { MEMORY_MAP } from '../data/memories';
import { createContactShadow } from '../scene/deskStage';

export interface TakoyakiAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  actionHitProxy: THREE.Mesh;
  resetPieces: () => void;
  eatNextPiece: () => { remaining: number; worldPos: THREE.Vector3 } | null;
  getRemainingCount: () => number;
  triggerTap: () => void;
  update: (elapsed: number, delta: number) => void;
}

function createKraftBoatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#D5B083';
  ctx.fillRect(0, 0, 256, 256);

  // Natural wood-shaving / kraft paper fiber lines
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 88, 48, 0.08)' : 'rgba(255, 244, 224, 0.09)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 360; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = 'rgba(105, 70, 38, 0.07)';
    ctx.fillRect(x, y, 3, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTakoyakiBatterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#D49449');
  grad.addColorStop(0.55, '#C47E37');
  grad.addColorStop(1, '#AE6829');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crispy griddled golden-brown batter speckles
  for (let i = 0; i < 220; i++) {
    const x = (i * 89) % 256;
    const y = (i * 137) % 256;
    const r = 1.5 + (i % 4) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 204, 134, 0.24)' : 'rgba(120, 58, 18, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildJapaneseFuneBoat(kraftMat: THREE.Material, innerMat: THREE.Material): THREE.Group {
  const boat = new THREE.Group();

  // Flat hexagonal/boat-shaped paper floor
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.18, -0.09);
  floorShape.lineTo(0.18, -0.09);
  floorShape.lineTo(0.24, 0);
  floorShape.lineTo(0.18, 0.09);
  floorShape.lineTo(-0.18, 0.09);
  floorShape.lineTo(-0.24, 0);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.01, bevelEnabled: false });
  floorGeo.rotateX(Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, innerMat);
  floorMesh.position.y = 0.014;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  boat.add(floorMesh);

  // Flared side walls (front, back, left prow, right stern) giving the iconic Japanese takoyaki fune silhouette
  const longWallGeo = new THREE.BoxGeometry(0.41, 0.088, 0.01);
  const frontWall = new THREE.Mesh(longWallGeo, kraftMat);
  frontWall.position.set(0, 0.048, 0.118);
  frontWall.rotation.x = 0.42;
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;

  const backWall = new THREE.Mesh(longWallGeo, kraftMat);
  backWall.position.set(0, 0.048, -0.118);
  backWall.rotation.x = -0.42;
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  // Pointed curved prow & stern ends
  const endWallShape = new THREE.Shape();
  endWallShape.moveTo(-0.09, 0);
  endWallShape.lineTo(0.09, 0);
  endWallShape.lineTo(0.142, 0.098);
  endWallShape.lineTo(-0.142, 0.098);
  endWallShape.closePath();
  const endWallGeo = new THREE.ExtrudeGeometry(endWallShape, { depth: 0.009, bevelEnabled: false });
  endWallGeo.center();

  const leftEnd = new THREE.Mesh(endWallGeo, kraftMat);
  leftEnd.position.set(-0.24, 0.056, 0);
  leftEnd.rotation.y = Math.PI / 2;
  leftEnd.rotation.x = -0.52;
  leftEnd.castShadow = true;

  const rightEnd = new THREE.Mesh(endWallGeo, kraftMat);
  rightEnd.position.set(0.24, 0.056, 0);
  rightEnd.rotation.y = -Math.PI / 2;
  rightEnd.rotation.x = -0.52;
  rightEnd.castShadow = true;

  boat.add(frontWall, backWall, leftEnd, rightEnd);
  return boat;
}

interface TakoyakiPiece {
  pivot: THREE.Group;
  basePos: THREE.Vector3;
  bonitoFlakes: Array<{ mesh: THREE.Mesh; phase: number; baseRotZ: number }>;
  eaten: boolean;
  eatAnim: number; // 0 = seated, 0..1 = popping out
}

export function createTakoyaki(): TakoyakiAsset {
  const group = new THREE.Group();
  const [tx, ty, tz] = MEMORY_MAP.takoyaki.position;
  group.position.set(tx, ty, tz);
  group.rotation.y = 0.24;

  group.add(createContactShadow(0.32, 0.22, 0.44));

  const kraftTex = createKraftBoatTexture();
  const kraftMat = new THREE.MeshStandardMaterial({
    map: kraftTex,
    roughness: 0.88,
    metalness: 0.0,
  });
  const innerKraftMat = new THREE.MeshStandardMaterial({
    color: '#C39A6C',
    roughness: 0.9,
  });

  const boat = buildJapaneseFuneBoat(kraftMat, innerKraftMat);
  group.add(boat);

  // Shared takoyaki materials
  const batterTex = createTakoyakiBatterTexture();
  const batterMat = new THREE.MeshStandardMaterial({
    map: batterTex,
    roughness: 0.68,
    metalness: 0.02,
  });
  // Glossy rich dark brown takoyaki sauce cap
  const sauceMat = new THREE.MeshPhysicalMaterial({
    color: '#3B1C0E',
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  });
  // Creamy Japanese kewpie mayo drizzle
  const mayoMat = new THREE.MeshStandardMaterial({
    color: '#FBF1D4',
    roughness: 0.34,
    metalness: 0.0,
  });
  // Bright green aonori seaweed flecks
  const aonoriMat = new THREE.MeshStandardMaterial({
    color: '#3A6B33',
    roughness: 0.82,
  });
  // Wavy light shaved bonito flakes (katsuobushi)
  const bonitoMat = new THREE.MeshStandardMaterial({
    color: '#DFB690',
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const ballGeo = new THREE.SphereGeometry(0.064, 22, 16);
  const sauceCapGeo = new THREE.SphereGeometry(0.0658, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.44);
  const fleckGeo = new THREE.BoxGeometry(0.0085, 0.003, 0.006);

  // Wavy bonito flake shape
  const bonitoShape = new THREE.Shape();
  bonitoShape.moveTo(0, 0);
  bonitoShape.bezierCurveTo(0.016, 0.008, 0.028, 0.024, 0.012, 0.036);
  bonitoShape.bezierCurveTo(0.002, 0.028, -0.006, 0.016, 0, 0);
  const bonitoGeo = new THREE.ShapeGeometry(bonitoShape, 6);

  // 4 plump golden takoyaki balls arranged cleanly inside the kraft boat
  const pieceCoords: Array<[number, number, number, number]> = [
    [-0.125, 0.072, -0.032, 0.2],
    [0.01, 0.074, -0.042, 1.4],
    [-0.035, 0.072, 0.046, 2.7],
    [0.11, 0.073, 0.028, 3.9],
  ];

  const pieces: TakoyakiPiece[] = [];

  for (let idx = 0; idx < pieceCoords.length; idx++) {
    const [bx, by, bz, seed] = pieceCoords[idx];
    const pivot = new THREE.Group();
    pivot.position.set(bx, by, bz);

    // Slightly plump organic sphere
    const ball = new THREE.Mesh(ballGeo, batterMat);
    ball.scale.set(1.04, 0.94, 1.02);
    ball.castShadow = true;
    ball.receiveShadow = true;
    pivot.add(ball);

    // Glossy dark brown sauce cap draped over top
    const sauce = new THREE.Mesh(sauceCapGeo, sauceMat);
    sauce.scale.set(1.04, 0.96, 1.02);
    sauce.rotation.set(Math.sin(seed) * 0.12, seed, Math.cos(seed) * 0.12);
    pivot.add(sauce);

    // Zigzag cream mayo ribbon draped over the sauce cap
    const mayoPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const u = s / 12;
      const lx = (u - 0.5) * 0.09;
      const lz = Math.sin(u * Math.PI * 4.5) * 0.022;
      const rSq = lx * lx + lz * lz;
      const ly = Math.sqrt(Math.max(0.0004, 0.0665 * 0.0665 - rSq)) * 0.96;
      mayoPts.push(new THREE.Vector3(lx, ly, lz));
    }
    const mayoCurve = new THREE.CatmullRomCurve3(mayoPts);
    const mayoMesh = new THREE.Mesh(new THREE.TubeGeometry(mayoCurve, 20, 0.0044, 6, false), mayoMat);
    mayoMesh.rotation.y = seed * 0.7;
    pivot.add(mayoMesh);

    // Scattered green aonori flecks
    for (let f = 0; f < 6; f++) {
      const a = seed + f * 1.1;
      const rad = 0.015 + (f % 3) * 0.013;
      const fx = Math.cos(a) * rad;
      const fz = Math.sin(a) * rad;
      const fy = Math.sqrt(Math.max(0.001, 0.066 * 0.066 - fx * fx - fz * fz)) * 0.97;
      const fleck = new THREE.Mesh(fleckGeo, aonoriMat);
      fleck.position.set(fx, fy, fz);
      fleck.rotation.set(fz * 4, a, -fx * 4);
      pivot.add(fleck);
    }

    // 3 curled wavy bonito flakes dancing softly on top
    const bonitoFlakes: Array<{ mesh: THREE.Mesh; phase: number; baseRotZ: number }> = [];
    for (let k = 0; k < 3; k++) {
      const a = seed + k * 2.1;
      const flake = new THREE.Mesh(bonitoGeo, bonitoMat);
      flake.position.set(Math.cos(a) * 0.016, 0.062, Math.sin(a) * 0.016);
      const baseRotZ = (k - 1) * 0.45;
      flake.rotation.set(0.35 + k * 0.14, a, baseRotZ);
      pivot.add(flake);
      bonitoFlakes.push({ mesh: flake, phase: seed + k * 1.7, baseRotZ });
    }

    group.add(pivot);
    pieces.push({
      pivot,
      basePos: new THREE.Vector3(bx, by, bz),
      bonitoFlakes,
      eaten: false,
      eatAnim: 0,
    });
  }

  // Two miniature bamboo toothpicks resting cleanly against the rim of the boat
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#E3C78F', roughness: 0.62 });
  const pickTipMat = new THREE.MeshStandardMaterial({ color: '#C86D5C', roughness: 0.48 });

  const buildToothpick = (pos: [number, number, number], rot: [number, number, number]) => {
    const pick = new THREE.Group();
    pick.position.set(...pos);
    pick.rotation.set(...rot);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0048, 0.25, 8), bambooMat);
    shaft.castShadow = true;
    pick.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0032, 0.022, 8), bambooMat);
    tip.position.y = 0.136;
    pick.add(tip);

    // Decorative turned end notch on bamboo pick
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0056, 0.0056, 0.018, 8), pickTipMat);
    band.position.y = -0.112;
    pick.add(band);

    return pick;
  };

  group.add(
    buildToothpick([0.19, 0.088, 0.055], [0.42, 0.18, -0.96]),
    buildToothpick([0.16, 0.084, 0.082], [0.34, 0.35, -1.04]),
  );

  // Desk-level raycast hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.3, 0.38),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0, 0.14, 0);
  group.add(hitProxy);

  // Inspect-mode raycast hit proxy
  const actionHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.36, 0.44),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  actionHitProxy.position.set(0, 0.15, 0);
  group.add(actionHitProxy);

  let tapEnergy = 0;

  return {
    group,
    hitProxy,
    actionHitProxy,
    resetPieces() {
      for (const p of pieces) {
        p.eaten = false;
        p.eatAnim = 0;
        p.pivot.visible = true;
        p.pivot.position.copy(p.basePos);
        p.pivot.scale.setScalar(1);
      }
    },
    eatNextPiece() {
      const nextPiece = pieces.find((p) => !p.eaten);
      if (!nextPiece) return null;
      nextPiece.eaten = true;
      nextPiece.eatAnim = 0.001;
      const worldPos = new THREE.Vector3();
      nextPiece.pivot.getWorldPosition(worldPos);
      const remaining = pieces.filter((p) => !p.eaten).length;
      return { remaining, worldPos };
    },
    getRemainingCount() {
      return pieces.filter((p) => !p.eaten).length;
    },
    triggerTap() {
      tapEnergy = 1.0;
    },
    update(elapsed: number, delta: number) {
      if (tapEnergy > 0.001) {
        tapEnergy = THREE.MathUtils.damp(tapEnergy, 0, 5.2, delta);
        group.position.y = ty + Math.sin(tapEnergy * Math.PI) * 0.022;
      } else {
        tapEnergy = 0;
        group.position.y = ty;
      }

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];

        if (p.eaten) {
          if (p.eatAnim < 1) {
            p.eatAnim = Math.min(1, p.eatAnim + delta * 3.8);
            const t = p.eatAnim;
            // Cute quick pop-up + shrink disappearance
            const lift = Math.sin(Math.min(t * 1.4, 1) * Math.PI * 0.5) * 0.14;
            const scale = t < 0.25 ? THREE.MathUtils.lerp(1, 1.18, t / 0.25) : Math.max(0.001, 1 - (t - 0.25) / 0.75);
            p.pivot.position.set(p.basePos.x, p.basePos.y + lift, p.basePos.z);
            p.pivot.scale.setScalar(scale);
            if (p.eatAnim >= 1) {
              p.pivot.visible = false;
            }
          }
        } else {
          // Delicate steam-warmth dance on the shaved bonito flakes
          for (const bf of p.bonitoFlakes) {
            bf.mesh.rotation.z = bf.baseRotZ + Math.sin(elapsed * 2.8 + bf.phase) * 0.16;
          }
        }
      }
    },
  };
}
