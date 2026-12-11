import * as THREE from 'three';
import { DESK_DIMS, isInsideDeskBounds } from '../scene/deskStage';

export interface ConfettiRainAsset {
  mesh: THREE.InstancedMesh;
  startCelebration: (cakeOrigin: THREE.Vector3) => void;
  clearAndFadeOut: () => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

const INSTANCE_COUNT = 400;
const INITIAL_BURST_COUNT = 75;
const RAIN_DURATION = 30.0; // Continuous gentle confetti rain for 30 seconds

// Curated warm editorial palette matching the tabletop aesthetic
const PALETTE = [
  new THREE.Color('#FAF4E8'), // Warm cream
  new THREE.Color('#E6C27A'), // Muted gold
  new THREE.Color('#E8B4B8'), // Soft blush
  new THREE.Color('#A8BCA1'), // Sage
  new THREE.Color('#C81D25'), // Classic Miata red
];

type PieceState = 0 | 1 | 2; // 0 = inactive, 1 = falling, 2 = settled flat on desk

interface ConfettiPiece {
  state: PieceState;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scaleX: number;
  scaleY: number;
  swayPhase: number;
  swayAmp: number;
  terminalVy: number;
}

const _dummy = new THREE.Object3D();

export function createConfettiRain(): ConfettiRainAsset {
  const geo = new THREE.PlaneGeometry(0.056, 0.036);
  const mat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.54,
    metalness: 0.03,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1.0,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, INSTANCE_COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const pieces: ConfettiPiece[] = [];
  for (let i = 0; i < INSTANCE_COUNT; i++) {
    // Weighted warm distribution (rich cream/gold/blush/sage with festive Miata red accents)
    const colorIdx = i % 5;
    mesh.setColorAt(i, PALETTE[colorIdx]);

    pieces.push({
      state: 0,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      scaleX: 0,
      scaleY: 0,
      swayPhase: (i * 1.618) % (Math.PI * 2),
      swayAmp: 0.16 + (i % 5) * 0.045,
      terminalVy: -(0.62 + (i % 7) * 0.06),
    });

    _dummy.position.set(0, -10, 0);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;

  let active = false;
  let rainElapsed = 0;
  let nextRainIdx = INITIAL_BURST_COUNT;
  let emitAccumulator = 0;
  let fadingOut = false;

  const rainPoolSize = INSTANCE_COUNT - INITIAL_BURST_COUNT;
  const rainRatePerSec = rainPoolSize / RAIN_DURATION; // ~10.83 pieces/sec over 30s

  const writeMatrix = (index: number, p: ConfettiPiece) => {
    if (p.state === 0) {
      _dummy.position.set(0, -10, 0);
      _dummy.scale.set(0, 0, 0);
    } else {
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.set(p.scaleX, p.scaleY, 1);
    }
    _dummy.updateMatrix();
    mesh.setMatrixAt(index, _dummy.matrix);
  };

  const spawnRainPiece = (idx: number) => {
    const p = pieces[idx];
    p.state = 1;
    // Spread slightly wider than tabletop so most settle cleanly on desk while edge ones drift off
    p.x = (Math.random() - 0.5) * (DESK_DIMS.width + 0.45);
    p.z = (Math.random() - 0.5) * (DESK_DIMS.depth + 0.42);
    p.y = 3.25 + Math.random() * 1.1;
    p.vx = (Math.random() - 0.5) * 0.16;
    p.vy = -0.35 - Math.random() * 0.25;
    p.vz = (Math.random() - 0.5) * 0.14;
    p.rx = Math.random() * Math.PI * 2;
    p.ry = Math.random() * Math.PI * 2;
    p.rz = Math.random() * Math.PI * 2;
    p.vrx = (Math.random() - 0.5) * 6.5;
    p.vry = (Math.random() - 0.5) * 6.5;
    p.vrz = (Math.random() - 0.5) * 5.2;
    const baseSc = 0.8 + Math.random() * 0.55;
    p.scaleX = baseSc * (0.85 + Math.random() * 0.4);
    p.scaleY = baseSc;
    writeMatrix(idx, p);
  };

  return {
    mesh,
    startCelebration(cakeOrigin: THREE.Vector3) {
      active = true;
      fadingOut = false;
      rainElapsed = 0;
      nextRainIdx = INITIAL_BURST_COUNT;
      emitAccumulator = 0;
      mat.opacity = 1.0;
      mesh.visible = true;

      // Reset all pieces first
      for (let i = 0; i < INSTANCE_COUNT; i++) {
        pieces[i].state = 0;
        writeMatrix(i, pieces[i]);
      }

      // Immediate celebratory pop of 75 pieces bursting above the birthday cake
      for (let i = 0; i < INITIAL_BURST_COUNT; i++) {
        const p = pieces[i];
        p.state = 1;
        const theta = Math.random() * Math.PI * 2;
        const radialSpeed = 0.45 + Math.random() * 1.35;
        p.x = cakeOrigin.x + (Math.random() - 0.5) * 0.24;
        p.y = cakeOrigin.y + 0.48 + Math.random() * 0.18;
        p.z = cakeOrigin.z + (Math.random() - 0.5) * 0.24;
        p.vx = Math.cos(theta) * radialSpeed;
        p.vy = 1.45 + Math.random() * 1.25;
        p.vz = Math.sin(theta) * radialSpeed;
        p.rx = Math.random() * Math.PI * 2;
        p.ry = Math.random() * Math.PI * 2;
        p.rz = Math.random() * Math.PI * 2;
        p.vrx = (Math.random() - 0.5) * 9.5;
        p.vry = (Math.random() - 0.5) * 9.5;
        p.vrz = (Math.random() - 0.5) * 8.0;
        const baseSc = 0.82 + Math.random() * 0.55;
        p.scaleX = baseSc * (0.85 + Math.random() * 0.35);
        p.scaleY = baseSc;
        writeMatrix(i, p);
      }

      mesh.instanceMatrix.needsUpdate = true;
    },

    clearAndFadeOut() {
      if (!active && !mesh.visible) return;
      fadingOut = true;
    },

    update(elapsed: number, delta: number) {
      if (!mesh.visible) return;

      if (fadingOut) {
        mat.opacity = Math.max(0, mat.opacity - delta / 0.5);
        if (mat.opacity <= 0.002) {
          fadingOut = false;
          active = false;
          mesh.visible = false;
          for (let i = 0; i < INSTANCE_COUNT; i++) {
            pieces[i].state = 0;
            writeMatrix(i, pieces[i]);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }
        return;
      }

      if (!active) return;

      let dirty = false;

      // Continuous rain emitter over exactly 30.0 seconds
      if (rainElapsed < RAIN_DURATION && nextRainIdx < INSTANCE_COUNT) {
        rainElapsed += delta;
        emitAccumulator += delta * rainRatePerSec;
        while (emitAccumulator >= 1 && nextRainIdx < INSTANCE_COUNT) {
          emitAccumulator -= 1;
          spawnRainPiece(nextRainIdx);
          nextRainIdx += 1;
          dirty = true;
        }
      }

      // Advance physics only for currently falling pieces (settled pieces remain frozen at zero cost!)
      for (let i = 0; i < INSTANCE_COUNT; i++) {
        const p = pieces[i];
        if (p.state !== 1) continue;

        // Air-dragged gravity + gentle flutter drift
        p.vy = Math.max(p.terminalVy, p.vy - 2.15 * delta);
        p.vx *= 1 - 1.35 * delta;
        p.vz *= 1 - 1.35 * delta;

        const flutterX = Math.sin(elapsed * 3.2 + p.swayPhase) * p.swayAmp;
        const flutterZ = Math.cos(elapsed * 2.7 + p.swayPhase) * p.swayAmp * 0.85;

        p.x += (p.vx + flutterX) * delta;
        p.y += p.vy * delta;
        p.z += (p.vz + flutterZ) * delta;

        p.rx += p.vrx * delta;
        p.ry += p.vry * delta;
        p.rz += p.vrz * delta;

        // Check tabletop landing
        if (p.y <= DESK_DIMS.topY + 0.015 && p.vy < 0) {
          if (isInsideDeskBounds(p.x, p.z, 0.05)) {
            // Settle flat permanently with micro-height stagger to prevent z-fighting
            const onRunner = Math.abs(p.x) < 0.59 && p.z > -1.63 && p.z < 1.35;
            const surfaceY = DESK_DIMS.topY + (onRunner ? 0.012 : 0.004);
            p.state = 2;
            p.y = surfaceY + (i % 24) * 0.00045;
            p.rx = Math.PI / 2;
            p.ry = 0;
            p.rz = (i * 2.39996) % (Math.PI * 2);
          } else if (p.y < -2.25) {
            // Out-of-bounds piece fell cleanly past desk edge -> hide
            p.state = 0;
          }
        }

        writeMatrix(i, p);
        dirty = true;
      }

      if (dirty) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    },

    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
