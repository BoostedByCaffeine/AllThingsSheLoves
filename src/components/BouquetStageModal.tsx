import { ArrowLeft, BookOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { LightingMode } from '../data/memories';
import { detectSoftwareWebGL, scheduleAfterSoftwareDraw } from '../scene/setupScene';

interface BouquetStageModalProps {
  open: boolean;
  lightingMode: LightingMode;
  onClose: () => void;
  onOpenLetter: () => void;
  onRevealSound: () => void;
}

interface BurstStar {
  id: number;
  sx: string;
  sy: string;
  size: number;
  delay: string;
  color: string;
}

// 16 twinkling 4-point star sparkles bursting outward on the shine-shine reveal
const BURST_STARS: BurstStar[] = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.11);
  const radius = 86 + (i % 4) * 34 + (i % 3) * 18;
  const sx = `${Math.round(Math.cos(angle) * radius)}px`;
  const sy = `${Math.round(Math.sin(angle) * radius * 0.92)}px`;
  const size = 14 + (i % 4) * 5;
  const delay = `${(i % 5) * 34}ms`;
  const color = i % 3 === 0 ? '#FFE7A3' : i % 3 === 1 ? '#FFFDF7' : '#F8C9B8';
  return { id: i, sx, sy, size, delay, color };
});

const AMBIENT_STARS = [
  { top: '24%', left: '26%', size: 14, dur: '2.9s', delay: '0.4s' },
  { top: '21%', left: '72%', size: 17, dur: '3.4s', delay: '0.8s' },
  { top: '36%', left: '19%', size: 11, dur: '2.5s', delay: '1.1s' },
  { top: '34%', left: '80%', size: 13, dur: '3.1s', delay: '0.2s' },
  { top: '54%', left: '23%', size: 12, dur: '2.7s', delay: '1.5s' },
  { top: '52%', left: '76%', size: 15, dur: '3.2s', delay: '0.6s' },
];

function FourPointStar({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 0.8L14.4 9.6L23.2 12L14.4 14.4L12 23.2L9.6 14.4L0.8 12L9.6 9.6L12 0.8Z"
        fill={color}
      />
    </svg>
  );
}

function createKraftPaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#D2AD82');
  grad.addColorStop(0.5, '#C79F73');
  grad.addColorStop(1, '#BC9164');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic kraft fiber flecks
  for (let i = 0; i < 1200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197 + Math.floor(i / 7) * 19) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 245, 230, 0.08)' : 'rgba(96, 65, 38, 0.08)';
    ctx.fillRect(x, y, 2 + (i % 4), 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEnvelopeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FCF6EB';
  ctx.fillRect(0, 0, 256, 180);

  ctx.strokeStyle = 'rgba(138, 114, 92, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 172);

  ctx.strokeStyle = 'rgba(126, 102, 82, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, 174);
  ctx.lineTo(128, 92);
  ctx.lineTo(250, 174);
  ctx.stroke();

  ctx.fillStyle = '#F3E8D6';
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(128, 104);
  ctx.lineTo(252, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkleSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const glow = ctx.createRadialGradient(64, 64, 2, 64, 64, 52);
  glow.addColorStop(0, 'rgba(255, 252, 238, 1)');
  glow.addColorStop(0.32, 'rgba(255, 234, 178, 0.62)');
  glow.addColorStop(1, 'rgba(255, 234, 178, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.moveTo(64, 14);
  ctx.quadraticCurveTo(66, 60, 114, 64);
  ctx.quadraticCurveTo(66, 68, 64, 114);
  ctx.quadraticCurveTo(62, 68, 14, 64);
  ctx.quadraticCurveTo(62, 60, 64, 14);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  center.scale.set(1, 0.56, 1);
  head.add(center);

  const petalCount = 13;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(angle) * 0.092, -0.008, Math.sin(angle) * 0.092);
    petal.rotation.y = -angle;
    petal.rotation.z = -0.17 + (i % 2) * 0.035;
    head.add(petal);
  }

  head.scale.setScalar(scale);
  return head;
}

/**
 * Builds a sleek, curved, non-intersecting florist fan sheet (slightly cupped around the bouquet)
 * with tapered bottom and soft rounded floral-paper corners at top.
 */
function createCurvedFanSheet(
  widthTop: number,
  widthBot: number,
  height: number,
  cupDepth: number,
): THREE.BufferGeometry {
  const segX = 12;
  const segY = 8;
  const safeHeight = Math.max(height, 1e-4);
  const geo = new THREE.PlaneGeometry(1, safeHeight, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i); // -0.5..+0.5
    const ny = pos.getY(i); // -safeHeight/2..+safeHeight/2
    // Clamp strictly to [0, 1] so Float32 rounding never yields a tiny negative base for Math.pow
    const v = THREE.MathUtils.clamp((ny + safeHeight / 2) / safeHeight, 0, 1);

    // Gently flare width from narrow stem base to broad florist fan top
    const flare = THREE.MathUtils.lerp(widthBot, widthTop, Math.pow(v, 0.78));
    // Softly round the top silhouette arch
    const archY = Math.cos(nx * Math.PI) * 0.14 * v;
    // Gentle concave cup cradling the daisies behind them (curving toward +Z at edges, staying behind flowers)
    const cupZ = (nx * nx * 4 - 0.5) * cupDepth * (0.35 + 0.65 * v);

    pos.setXYZ(i, nx * flare, ny + archY, cupZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a slim, graceful, flat-strip satin ribbon bow loop (zero chunky torus bulk).
 */
function createSleekRibbonLoopGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segU = 26;
  const ribbonHalfW = 0.029;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.11, 0.085, 0.032),
      new THREE.Vector3(side * 0.225, 0.025, 0.018),
      new THREE.Vector3(side * 0.145, -0.058, 0.004),
      new THREE.Vector3(0, -0.008, 0),
    ],
    false,
  );

  for (let i = 0; i <= segU; i++) {
    const t = i / segU;
    const pt = curve.getPoint(t);
    // Pinch ribbon cleanly at the center knot (t=0 & t=1), fuller graceful flare along loop belly
    const widthProfile = Math.sin(t * Math.PI) * 0.85 + 0.15;
    const hw = ribbonHalfW * widthProfile;

    // Slight graceful twist along the satin ribbon face
    const twist = Math.sin(t * Math.PI) * 0.35;
    const dx = 0;
    const dy = Math.cos(twist) * hw;
    const dz = Math.sin(twist) * hw * 0.7;

    positions.push(pt.x + dx, pt.y + dy, pt.z + dz);
    positions.push(pt.x - dx, pt.y - dy, pt.z - dz);
    uvs.push(t, 1, t, 0);

    if (i < segU) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a slim flowing ribbon tail with a subtle V-notched tip.
 */
function createSleekRibbonTailGeometry(side: -1 | 1, length: number): THREE.BufferGeometry {
  const segU = 18;
  const ribbonHalfW = 0.024;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.015, -0.01, 0.008),
    new THREE.Vector3(side * 0.068, -length * 0.32, 0.048),
    new THREE.Vector3(side * 0.098, -length * 0.68, 0.032),
    new THREE.Vector3(side * 0.132, -length, 0.056),
  ]);

  for (let i = 0; i <= segU; i++) {
    const t = i / segU;
    const pt = curve.getPoint(t);
    const widthProfile = 0.55 + 0.55 * Math.pow(t, 0.6);
    const hw = ribbonHalfW * widthProfile;
    const waveZ = Math.sin(t * Math.PI * 2.2) * 0.009;

    positions.push(pt.x - hw, pt.y, pt.z + waveZ);
    positions.push(pt.x + hw, pt.y, pt.z - waveZ);
    uvs.push(0, t, 1, t);

    if (i < segU) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildWrappedBouquet(): {
  bouquetRoot: THREE.Group;
  envelopePivot: THREE.Group;
  envelopeHitProxy: THREE.Mesh;
  envelopeMaterials: THREE.MeshStandardMaterial[];
  sparkles: Array<{ sprite: THREE.Sprite; radius: number; yBase: number; speed: number; phase: number }>;
  stemGroups: Array<{ group: THREE.Group; phase: number }>;
} {
  const bouquetRoot = new THREE.Group();

  // Materials
  const kraftTex = createKraftPaperTexture();
  const kraftMat = new THREE.MeshStandardMaterial({
    map: kraftTex,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const creamTissueMat = new THREE.MeshStandardMaterial({
    color: '#FAF3E6',
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  // Sleek soft terracotta blush satin ribbon
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: '#D88576',
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.48,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });
  const woodPickMat = new THREE.MeshStandardMaterial({
    color: '#CEA675',
    roughness: 0.65,
    metalness: 0.0,
  });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#567A44', roughness: 0.74 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#688D51', roughness: 0.68, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.44 });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#F0B434', roughness: 0.6 });
  const babyBreathMat = new THREE.MeshStandardMaterial({ color: '#FFFBF2', roughness: 0.48 });

  // ============================================================================
  // 1) CLEAN NON-INTERSECTING FLORIST WRAP LAYERS (Zero Z-Clipping!)
  // ============================================================================
  const wrapGroup = new THREE.Group();
  bouquetRoot.add(wrapGroup);

  // 1a. Outer Warm Kraft Back Fan Sheets (strictly behind flowers: z <= -0.22)
  const outerKraftGeo = createCurvedFanSheet(0.86, 0.24, 1.32, 0.14);
  const sideKraftGeo = createCurvedFanSheet(0.72, 0.2, 1.24, 0.12);

  const backCenterKraft = new THREE.Mesh(outerKraftGeo, kraftMat);
  backCenterKraft.position.set(0, 0.34, -0.36);
  backCenterKraft.rotation.set(-0.2, 0, 0);
  wrapGroup.add(backCenterKraft);

  const backLeftKraft = new THREE.Mesh(sideKraftGeo, kraftMat);
  backLeftKraft.position.set(-0.34, 0.28, -0.3);
  backLeftKraft.rotation.set(-0.18, 0.44, 0.24);
  wrapGroup.add(backLeftKraft);

  const backRightKraft = new THREE.Mesh(sideKraftGeo, kraftMat);
  backRightKraft.position.set(0.34, 0.28, -0.3);
  backRightKraft.rotation.set(-0.18, -0.44, -0.24);
  wrapGroup.add(backRightKraft);

  // 1b. Inner Cream Tissue Lining Sheets (cleanly separated in front of kraft, still strictly behind flowers: z in [-0.20, -0.13])
  const innerCreamGeo = createCurvedFanSheet(0.74, 0.2, 1.16, 0.1);
  const sideCreamGeo = createCurvedFanSheet(0.58, 0.17, 1.08, 0.08);

  const creamCenter = new THREE.Mesh(innerCreamGeo, creamTissueMat);
  creamCenter.position.set(0, 0.34, -0.23);
  creamCenter.rotation.set(-0.15, 0, 0);
  wrapGroup.add(creamCenter);

  const creamLeft = new THREE.Mesh(sideCreamGeo, creamTissueMat);
  creamLeft.position.set(-0.26, 0.28, -0.18);
  creamLeft.rotation.set(-0.14, 0.36, 0.18);
  wrapGroup.add(creamLeft);

  const creamRight = new THREE.Mesh(sideCreamGeo, creamTissueMat);
  creamRight.position.set(0.26, 0.28, -0.18);
  creamRight.rotation.set(-0.14, -0.36, -0.18);
  wrapGroup.add(creamRight);

  // 1c. Clean Lower Tapered Kraft Stem Wrap (strictly below the floral dome, y: -0.62 to +0.02)
  const upperHandleCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.125, 0.64, 28, 1, true),
    kraftMat,
  );
  upperHandleCone.position.set(0, -0.3, -0.04);
  upperHandleCone.scale.set(1.06, 1.0, 0.88);
  wrapGroup.add(upperHandleCone);

  // Shorter Front Cream Cuff Fold spaced cleanly outside the upper handle cone (zero intersection)
  const frontCuffGeo = createCurvedFanSheet(0.54, 0.24, 0.44, -0.09);
  const frontCuff = new THREE.Mesh(frontCuffGeo, creamTissueMat);
  frontCuff.position.set(0, -0.24, 0.24);
  frontCuff.rotation.set(0.26, 0, 0);
  wrapGroup.add(frontCuff);

  // Lower flared kraft skirt strictly below the tied ribbon waist (y: -1.10 to -0.62)
  const lowerSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.265, 0.48, 26, 1, true),
    kraftMat,
  );
  lowerSkirt.position.set(0, -0.86, -0.04);
  wrapGroup.add(lowerSkirt);

  // Neat green stem ends peeking cleanly out of the bottom of the kraft skirt
  const stemStubGeo = new THREE.CylinderGeometry(0.014, 0.013, 0.28, 8);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.048;
    const stub = new THREE.Mesh(stemStubGeo, stemMat);
    stub.position.set(Math.cos(a) * r, -1.08, Math.sin(a) * r - 0.04);
    stub.rotation.set(Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09);
    wrapGroup.add(stub);
  }

  // ============================================================================
  // 2) SLEEK SOFT-BLUSH SATIN RIBBON WRAP, PETITE KNOT & GRACEFUL LOOPS
  // ============================================================================
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, -0.61, -0.04);
  bouquetRoot.add(ribbonGroup);

  // Slim satin waist wrap collar
  const waistBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.136, 0.134, 0.072, 28),
    ribbonMat,
  );
  ribbonGroup.add(waistBand);

  // Neat petite center knot sitting snugly on front of band
  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.036), ribbonMat);
  knot.position.set(0, 0, 0.138);
  knot.rotation.z = 0.04;
  ribbonGroup.add(knot);

  // Slim sculpted flat-strip satin bow loops
  const loopL = new THREE.Mesh(createSleekRibbonLoopGeometry(-1), ribbonMat);
  loopL.position.set(-0.01, 0.004, 0.144);
  const loopR = new THREE.Mesh(createSleekRibbonLoopGeometry(1), ribbonMat);
  loopR.position.set(0.01, 0.004, 0.144);
  ribbonGroup.add(loopL, loopR);

  // Two delicate flowing satin ribbon tails hanging downward
  const tailL = new THREE.Mesh(createSleekRibbonTailGeometry(-1, 0.48), ribbonMat);
  tailL.position.set(0, -0.01, 0.142);
  const tailR = new THREE.Mesh(createSleekRibbonTailGeometry(1, 0.41), ribbonMat);
  tailR.position.set(0, -0.01, 0.142);
  ribbonGroup.add(tailL, tailR);

  // ============================================================================
  // 3) LUSH FORWARD-FACING DOME OF 14 FULL 3D DAISIES + FOLIAGE + BABY'S BREATH
  // ============================================================================
  const petalGeo = new THREE.SphereGeometry(0.054, 10, 8);
  petalGeo.scale(1.62, 0.22, 0.56);
  const centerGeo = new THREE.SphereGeometry(0.062, 14, 12);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.072, 0.095, 0, 0.23);
  leafShape.quadraticCurveTo(-0.072, 0.095, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  // 14 daisies arranged in a lush rounded dome, angled gently outward & forward toward the viewer
  const daisyConfigs: Array<{
    x: number;
    y: number;
    z: number;
    scale: number;
    phase: number;
    tiltX: number;
    tiltZ: number;
  }> = [
    // Lush upper crown facing cleanly toward viewer
    { x: 0.0, y: 0.72, z: 0.05, scale: 1.14, phase: 0.0, tiltX: 0.34, tiltZ: 0.0 },
    { x: -0.22, y: 0.68, z: 0.11, scale: 1.06, phase: 0.5, tiltX: 0.44, tiltZ: 0.28 },
    { x: 0.22, y: 0.67, z: 0.1, scale: 1.05, phase: 1.0, tiltX: 0.44, tiltZ: -0.28 },
    { x: 0.0, y: 0.74, z: -0.14, scale: 0.98, phase: 1.5, tiltX: 0.08, tiltZ: 0.0 },
    // Mid dome ring
    { x: -0.4, y: 0.54, z: 0.05, scale: 0.98, phase: 2.0, tiltX: 0.36, tiltZ: 0.54 },
    { x: 0.4, y: 0.54, z: 0.06, scale: 0.98, phase: 2.5, tiltX: 0.36, tiltZ: -0.54 },
    { x: -0.26, y: 0.6, z: -0.11, scale: 0.94, phase: 3.0, tiltX: 0.14, tiltZ: 0.38 },
    { x: 0.26, y: 0.59, z: -0.11, scale: 0.94, phase: 3.5, tiltX: 0.14, tiltZ: -0.38 },
    // Hero forward-facing daisies
    { x: -0.15, y: 0.46, z: 0.27, scale: 1.04, phase: 4.0, tiltX: 0.68, tiltZ: 0.22 },
    { x: 0.16, y: 0.45, z: 0.27, scale: 1.03, phase: 4.5, tiltX: 0.68, tiltZ: -0.22 },
    { x: -0.37, y: 0.36, z: 0.21, scale: 0.94, phase: 5.0, tiltX: 0.62, tiltZ: 0.56 },
    { x: 0.37, y: 0.37, z: 0.21, scale: 0.94, phase: 5.5, tiltX: 0.62, tiltZ: -0.56 },
    // Lower front shoulder blooms framing the florist-pick envelope
    { x: -0.22, y: 0.24, z: 0.33, scale: 0.9, phase: 2.2, tiltX: 0.84, tiltZ: 0.32 },
    { x: 0.24, y: 0.25, z: 0.32, scale: 0.9, phase: 3.8, tiltX: 0.82, tiltZ: -0.32 },
  ];

  const stemGroups: Array<{ group: THREE.Group; phase: number }> = [];

  for (const cfg of daisyConfigs) {
    const stemGroup = new THREE.Group();

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.45, -0.04),
      new THREE.Vector3(cfg.x * 0.45, cfg.y * 0.36, cfg.z * 0.42),
      new THREE.Vector3(cfg.x, cfg.y, cfg.z),
    ]);
    const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 7, false), stemMat);
    stemGroup.add(stemMesh);

    const leafPt = curve.getPoint(0.66);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(leafPt);
    leaf.rotation.set(0.45, Math.atan2(cfg.x, cfg.z + 0.1), 0.34);
    stemGroup.add(leaf);

    const head = createDaisyHead(petalGeo, petalMat, centerGeo, centerMat, cfg.scale);
    head.position.set(cfg.x, cfg.y, cfg.z);
    head.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    stemGroup.add(head);

    bouquetRoot.add(stemGroup);
    stemGroups.push({ group: stemGroup, phase: cfg.phase });
  }

  // Additional fresh green foliage leaves tucked around the outer bouquet collar
  const collarLeafCoords: Array<[number, number, number, number, number, number]> = [
    [-0.46, 0.36, 0.08, 0.3, 0.5, 0.72],
    [0.46, 0.36, 0.08, 0.3, -0.5, -0.72],
    [-0.32, 0.16, 0.25, 0.75, 0.3, 0.48],
    [0.32, 0.16, 0.25, 0.75, -0.3, -0.48],
    [-0.16, 0.68, -0.12, -0.1, 0.2, 0.35],
    [0.18, 0.68, -0.12, -0.1, -0.2, -0.35],
  ];
  for (const [lx, ly, lz, rx, ry, rz] of collarLeafCoords) {
    const fLeaf = new THREE.Mesh(leafGeo, leafMat);
    fLeaf.position.set(lx, ly, lz);
    fLeaf.rotation.set(rx, ry, rz);
    fLeaf.scale.setScalar(1.12);
    bouquetRoot.add(fLeaf);
  }

  // 18 delicate white baby's-breath accent buds tucked among the daisies
  const budGeo = new THREE.SphereGeometry(0.02, 8, 6);
  const budCoords: Array<[number, number, number]> = [
    [-0.11, 0.59, 0.22],
    [0.12, 0.58, 0.22],
    [-0.31, 0.48, 0.18],
    [0.32, 0.49, 0.18],
    [-0.14, 0.74, -0.02],
    [0.14, 0.73, -0.03],
    [-0.34, 0.63, -0.02],
    [0.35, 0.62, -0.02],
    [0.0, 0.54, 0.31],
    [-0.27, 0.35, 0.29],
    [0.28, 0.34, 0.29],
    [-0.44, 0.45, 0.14],
    [0.44, 0.46, 0.14],
    [-0.08, 0.36, 0.34],
    [0.09, 0.35, 0.34],
    [-0.18, 0.64, -0.13],
    [0.19, 0.65, -0.13],
    [0.01, 0.66, 0.18],
  ];
  for (const [bx, by, bz] of budCoords) {
    const bud = new THREE.Mesh(budGeo, babyBreathMat);
    bud.position.set(bx, by, bz);
    bouquetRoot.add(bud);
  }

  // ============================================================================
  // 4) CREAM WAX-SEALED ENVELOPE MOUNTED ON A SHORT WOODEN FLORIST PICK
  //    Rising cleanly in front of the lower daisies with generous forward Z-clearance
  // ============================================================================
  const floristPickGroup = new THREE.Group();
  // Anchored into the front of the bouquet collar, angled forward clear of every paper layer
  floristPickGroup.position.set(0.02, -0.18, 0.31);
  floristPickGroup.rotation.set(0.32, -0.06, -0.08);
  bouquetRoot.add(floristPickGroup);

  // Slender wooden florist stick
  const pickStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0075, 0.0085, 0.42, 10),
    woodPickMat,
  );
  pickStick.position.set(0, 0.16, 0);
  floristPickGroup.add(pickStick);

  // Tiny cleft wooden card holder clip cradling the bottom edge of the envelope
  const clipHolder = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.028), woodPickMat);
  clipHolder.position.set(0, 0.355, 0.008);
  floristPickGroup.add(clipHolder);

  // Envelope pivot perched neatly atop the wooden florist pick (+Z completely clear of flowers & wrap)
  const envelopePivot = new THREE.Group();
  envelopePivot.position.set(0, 0.455, 0.036);
  envelopePivot.rotation.set(-0.22, 0.04, -0.05);
  floristPickGroup.add(envelopePivot);

  const envTex = createEnvelopeTexture();
  const envPaperMat = new THREE.MeshStandardMaterial({
    color: '#FCF6EB',
    roughness: 0.76,
    metalness: 0.0,
    emissive: '#F2C99A',
    emissiveIntensity: 0.14,
  });
  const envFrontMat = new THREE.MeshStandardMaterial({
    map: envTex,
    roughness: 0.74,
    metalness: 0.0,
    emissive: '#F2C99A',
    emissiveIntensity: 0.14,
  });

  const envMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.31, 0.215, 0.02),
    [envPaperMat, envPaperMat, envPaperMat, envPaperMat, envFrontMat, envPaperMat],
  );
  envelopePivot.add(envMesh);

  // Embossed terracotta blush wax seal on front flap
  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.031, 0.034, 0.011, 18),
    new THREE.MeshStandardMaterial({
      color: '#C25A4A',
      roughness: 0.32,
      metalness: 0.08,
      emissive: '#D66B5A',
      emissiveIntensity: 0.16,
    }),
  );
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, -0.008, 0.014);
  envelopePivot.add(waxSeal);

  // Generous invisible raycast hit proxy around the florist-pick envelope
  const envelopeHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.36, 0.24),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  envelopePivot.add(envelopeHitProxy);

  // ============================================================================
  // 5) SUBTLE FLOATING 3D SPARKLES LINGERING AROUND THE DAISY PETALS
  // ============================================================================
  const sparkleTex = createSparkleSpriteTexture();
  const sparkles: Array<{ sprite: THREE.Sprite; radius: number; yBase: number; speed: number; phase: number }> = [];
  for (let i = 0; i < 9; i++) {
    const mat = new THREE.SpriteMaterial({
      map: sparkleTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    const radius = 0.64 + (i % 3) * 0.18;
    const yBase = 0.08 + (i % 4) * 0.24;
    const phase = (i / 9) * Math.PI * 2;
    sprite.position.set(Math.cos(phase) * radius, yBase, Math.sin(phase) * radius);
    const sz = 0.11 + (i % 3) * 0.04;
    sprite.scale.set(sz, sz, 1);
    bouquetRoot.add(sprite);
    sparkles.push({ sprite, radius, yBase, speed: 0.35 + (i % 3) * 0.14, phase });
  }

  return {
    bouquetRoot,
    envelopePivot,
    envelopeHitProxy,
    envelopeMaterials: [envPaperMat, envFrontMat],
    sparkles,
    stemGroups,
  };
}

export function BouquetStageModal({
  open,
  lightingMode,
  onClose,
  onOpenLetter,
  onRevealSound,
}: BouquetStageModalProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onOpenLetterRef = useRef(onOpenLetter);
  onOpenLetterRef.current = onOpenLetter;

  const [hoveringEnvelope, setHoveringEnvelope] = useState(false);

  // Trigger magical shine-shine chime immediately on open
  useEffect(() => {
    if (!open) return;
    onRevealSound();
  }, [open, onRevealSound]);

  // Escape key dismissal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Isolated transparent-background Three.js WebGL stage with full cleanup on unmount
  useEffect(() => {
    if (!open) return;
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 24);
    const updateCameraForViewport = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      camera.fov = aspect < 0.85 ? 42 : 35;
      camera.position.set(0, 0.24, aspect < 0.85 ? 4.35 : 3.85);
      camera.lookAt(0, 0.02, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraForViewport(width, height);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.58;
    roomEnv.dispose();
    pmrem.dispose();

    // Soft studio florist lighting angled to brighten the forward-facing daisy dome
    const hemi = new THREE.HemisphereLight('#FFFDF8', '#D8C2AE', 1.18);
    const key = new THREE.DirectionalLight('#FFF6E8', 2.0);
    key.position.set(2.2, 3.6, 3.6);
    const fill = new THREE.DirectionalLight('#F9E4D8', 0.72);
    fill.position.set(-2.6, 1.5, 2.5);
    const rim = new THREE.DirectionalLight('#FFF1D8', 0.82);
    rim.position.set(0.4, 2.6, -3.2);
    scene.add(hemi, key, fill, rim);

    const { bouquetRoot, envelopePivot, envelopeHitProxy, envelopeMaterials, sparkles, stemGroups } =
      buildWrappedBouquet();
    bouquetRoot.scale.setScalar(0.15);
    scene.add(bouquetRoot);

    // 360-degree drag rotation + click-vs-drag envelope raycast
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    // Tilt bouquet ~25 deg forward (0.45 rad) toward the viewer by default so the lush daisy dome is the hero
    let yaw = 0;
    let pitch = 0.45;
    let yawVel = 0;
    let pitchVel = 0;
    let dragging = false;
    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;
    let envelopePulse = 0;

    const hitTestEnvelope = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObject(envelopeHitProxy, false).length > 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      yawVel = 0;
      pitchVel = 0;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragging && e.pointerId === activePointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        movedDist = Math.hypot(e.clientX - startX, e.clientY - startY);

        const nextYawDelta = dx * 0.0088;
        const nextPitchDelta = dy * 0.0062;
        yaw += nextYawDelta;
        pitch = THREE.MathUtils.clamp(pitch + nextPitchDelta, -0.35, 0.92);
        yawVel = nextYawDelta * 22;
        pitchVel = nextPitchDelta * 18;
      } else if (e.pointerType === 'mouse') {
        setHoveringEnvelope(hitTestEnvelope(e.clientX, e.clientY));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      renderer.domElement.releasePointerCapture?.(e.pointerId);

      if (movedDist < 9 && hitTestEnvelope(e.clientX, e.clientY)) {
        envelopePulse = 1.0;
        onOpenLetterRef.current();
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      updateCameraForViewport(w, h);
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', onResize);

    // Animation loop: 0.22s–0.88s spring scale 0.15 -> 1.0 with graceful spin + gentle idle sway
    const clock = new THREE.Clock();
    let elapsed = 0;
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.06);
      elapsed += delta;

      const revealStart = 0.22;
      const revealDur = 0.66;
      const rawT = THREE.MathUtils.clamp((elapsed - revealStart) / revealDur, 0, 1);

      let revealScale = 0.15;
      let revealSpin = -Math.PI * 1.15;
      if (rawT > 0) {
        if (rawT < 1) {
          const easeOutBack = 1 + 1.45 * Math.pow(rawT - 1, 3) + 0.45 * Math.pow(rawT - 1, 2);
          revealScale = 0.15 + 0.85 * easeOutBack;
          const easeOutCubic = 1 - Math.pow(1 - rawT, 3);
          revealSpin = THREE.MathUtils.lerp(-Math.PI * 1.15, 0, easeOutCubic);
        } else {
          revealScale = 1.0;
          revealSpin = 0;
        }
      }

      if (!dragging) {
        yaw += yawVel * delta;
        pitch = THREE.MathUtils.clamp(pitch + pitchVel * delta, -0.35, 0.92);
        yawVel = THREE.MathUtils.damp(yawVel, 0, 5.2, delta);
        pitchVel = THREE.MathUtils.damp(pitchVel, 0, 5.8, delta);
      }

      bouquetRoot.scale.setScalar(Math.max(0.01, revealScale));
      bouquetRoot.rotation.y = revealSpin + yaw + Math.sin(elapsed * 0.65) * 0.05;
      bouquetRoot.rotation.x = pitch + Math.cos(elapsed * 0.85) * 0.025;
      bouquetRoot.position.y = Math.sin(elapsed * 1.45) * 0.03;

      for (let i = 0; i < stemGroups.length; i++) {
        const sg = stemGroups[i];
        sg.group.rotation.z = Math.sin(elapsed * 1.6 + sg.phase) * 0.016;
      }

      if (envelopePulse > 0.001) {
        envelopePulse = THREE.MathUtils.damp(envelopePulse, 0, 5, delta);
      }
      const envGlow = 0.14 + Math.sin(elapsed * 3.1) * 0.07;
      for (const m of envelopeMaterials) {
        m.emissiveIntensity = envGlow;
      }
      envelopePivot.position.y = 0.455 + Math.sin(elapsed * 2.6) * 0.01 + envelopePulse * 0.055;
      envelopePivot.scale.setScalar(1 + envelopePulse * 0.12);

      const sparkleFadeIn = THREE.MathUtils.clamp((elapsed - 0.35) / 0.6, 0, 1);
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const a = sp.phase + elapsed * sp.speed;
        sp.sprite.position.set(
          Math.cos(a) * sp.radius,
          sp.yBase + Math.sin(elapsed * 1.5 + sp.phase) * 0.08,
          Math.sin(a) * sp.radius,
        );
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 2.1 + sp.phase * 1.7));
        (sp.sprite.material as THREE.SpriteMaterial).opacity = twinkle * sparkleFadeIn * 0.85;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterSoftwareDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!mat) continue;
            const std = mat as THREE.MeshStandardMaterial;
            std.map?.dispose();
            mat.dispose();
          }
        }
      });

      envRT.dispose();
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
    };
  }, [open]);

  if (!open) return null;

  const isTwilight = lightingMode === 'twilight';
  const surfaceClass = isTwilight
    ? 'border-[#3E3C5C] bg-[#26253A]/92 text-[#F6EFEA]'
    : 'border-[#E2D6C8] bg-[#FAF4E8]/94 text-[#2B2523]';

  return (
    <div
      className="fixed inset-0 z-25 bg-black/30 backdrop-blur-md transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-label="Wrapped 3D Daisy Bouquet"
    >
      {/* Shine-Shine Center Light Flare & 16 Twinkling 4-Point Star Sparkles */}
      <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <div
          className="animate-shine-flare h-[280px] w-[280px] rounded-full sm:h-[360px] sm:w-[360px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255,253,244,0.96) 0%, rgba(255,232,175,0.62) 34%, rgba(255,220,156,0.14) 64%, rgba(255,220,156,0) 76%)',
          }}
        />
        {BURST_STARS.map((star) => (
          <div
            key={star.id}
            className="animate-shine-star-burst absolute"
            style={
              {
                '--sx': star.sx,
                '--sy': star.sy,
                animationDelay: star.delay,
                filter: 'drop-shadow(0 0 6px rgba(255, 240, 194, 0.85))',
              } as React.CSSProperties
            }
          >
            <FourPointStar size={star.size} color={star.color} />
          </div>
        ))}

        {/* Lingering soft ambient twinkle stars around the bouquet silhouette */}
        {AMBIENT_STARS.map((st, idx) => (
          <div
            key={idx}
            className="animate-shine-star-ambient absolute"
            style={
              {
                top: st.top,
                left: st.left,
                '--twinkle-dur': st.dur,
                '--twinkle-delay': st.delay,
                filter: 'drop-shadow(0 0 5px rgba(255, 240, 198, 0.72))',
              } as React.CSSProperties
            }
          >
            <FourPointStar size={st.size} color="#FFF8E2" />
          </div>
        ))}
      </div>

      {/* Transparent 3D Wrapped Bouquet Canvas */}
      <div
        ref={hostRef}
        className={`ios-no-callout fixed inset-0 z-10 h-full w-full touch-none ${
          hoveringEnvelope ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Minimal Top/Bottom Stage Controls */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-4 pt-safe pb-safe sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceClass} ${
              isTwilight ? 'hover:bg-[#33314D]' : 'hover:bg-[#F1E8DA]'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to desk</span>
          </button>

          <button
            type="button"
            onClick={onOpenLetter}
            className={`pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceClass} ${
              isTwilight ? 'hover:bg-[#33314D]' : 'hover:bg-[#F1E8DA]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Read letter</span>
          </button>
        </div>

        <div className="flex justify-center">
          <div className={`pointer-events-auto rounded-xl border px-4 py-2.5 text-center shadow-sm ${surfaceClass}`}>
            <p className="text-xs font-medium sm:text-[13px]">
              Drag to spin · Tap the envelope in the bouquet
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
