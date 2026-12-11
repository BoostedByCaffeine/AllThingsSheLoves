import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface RubiksCubeAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  actionHitProxy: THREE.Mesh;
  setInspecting: (inspecting: boolean) => void;
  getMoveIndex: () => number;
  getTotalMoves: () => number;
  isSolved: () => boolean;
  isAnimating: () => boolean;
  triggerNextMove: (onMoveComplete?: (moveIdx: number, solved: boolean) => void) => boolean;
  resetScrambled: () => void;
  triggerTap: () => void;
  update: (elapsed: number, delta: number) => void;
}

type Axis = 'x' | 'y' | 'z';

interface SliceMove {
  axis: Axis;
  layer: -1 | 0 | 1;
  dir: 1 | -1; // +1 or -1 * (PI / 2) around axis
}

// 3 deterministic scramble moves; solving executes the exact reverse with negated dir
const SCRAMBLE_MOVES: SliceMove[] = [
  { axis: 'x', layer: 1, dir: 1 },
  { axis: 'y', layer: 1, dir: -1 },
  { axis: 'z', layer: 1, dir: 1 },
];

const SOLVE_MOVES: SliceMove[] = [...SCRAMBLE_MOVES].reverse().map((m) => ({
  axis: m.axis,
  layer: m.layer,
  dir: (m.dir * -1) as 1 | -1,
}));

interface CubieRecord {
  mesh: THREE.Group;
  gx: number;
  gy: number;
  gz: number;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size / 2;
  s.moveTo(-h + radius, -h);
  s.lineTo(h - radius, -h);
  s.quadraticCurveTo(h, -h, h, -h + radius);
  s.lineTo(h, h - radius);
  s.quadraticCurveTo(h, h, h - radius, h);
  s.lineTo(-h + radius, h);
  s.quadraticCurveTo(-h, h, -h, h - radius);
  s.lineTo(-h, -h + radius);
  s.quadraticCurveTo(-h, -h, -h + radius, -h);
  return s;
}

function createCurvedArrowGuide(): THREE.Group {
  const guide = new THREE.Group();

  const glowMat = new THREE.MeshStandardMaterial({
    color: '#FFF4D4',
    emissive: '#F5B55E',
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    toneMapped: false,
  });

  // Curved arc spanning ~70 degrees
  const pts: THREE.Vector3[] = [];
  const arcRadius = 0.215;
  const startAngle = -0.62;
  const endAngle = 0.56;
  for (let i = 0; i <= 14; i++) {
    const a = startAngle + (i / 14) * (endAngle - startAngle);
    pts.push(new THREE.Vector3(Math.cos(a) * arcRadius, Math.sin(a) * arcRadius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const shaftGeo = new THREE.TubeGeometry(curve, 18, 0.011, 10, false);
  const shaft = new THREE.Mesh(shaftGeo, glowMat);
  guide.add(shaft);

  // Sculpted arrowhead cone aligned with tangent at end of arc
  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const tangent = new THREE.Vector3().subVectors(endPt, prevPt).normalize();

  const headGeo = new THREE.ConeGeometry(0.028, 0.062, 12);
  const head = new THREE.Mesh(headGeo, glowMat);
  head.position.copy(endPt).addScaledVector(tangent, 0.018);
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  guide.add(head);

  // Subtle glowing ring outline marking the active face
  const ringShape = createRoundedSquareShape(0.31, 0.032);
  const holePath = createRoundedSquareShape(0.286, 0.024);
  ringShape.holes.push(holePath);
  const ringGeo = new THREE.ShapeGeometry(ringShape);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FFE6B0',
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const faceRing = new THREE.Mesh(ringGeo, ringMat);
  faceRing.position.z = -0.018;
  guide.add(faceRing);

  return guide;
}

export function createRubiksCube(): RubiksCubeAsset {
  const group = new THREE.Group();
  group.position.set(-1.08, 0, 0.94);
  group.rotation.y = 0.38;

  group.add(createContactShadow(0.24, 0.24, 0.45));

  const step = 0.098; // center-to-center cubie spacing (total cube ~0.295m)
  const cubieSize = 0.092;
  const cubeCenterY = step * 1.5;

  // Root pivot for bounce / celebration spin
  const cubeRoot = new THREE.Group();
  cubeRoot.position.y = cubeCenterY;
  group.add(cubeRoot);

  // Temporary slice pivot group added/removed during slice rotations
  const slicePivot = new THREE.Group();
  cubeRoot.add(slicePivot);

  // Glossy black rounded-edge cubie body geometry
  const bodyShape = createRoundedSquareShape(cubieSize - 0.012, 0.012);
  const cubieGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: cubieSize - 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 6,
  });
  cubieGeo.center();

  const blackPlasticMat = new THREE.MeshPhysicalMaterial({
    color: '#18181C',
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });

  // Vibrant classic sticker materials
  const stickerGeo = new THREE.ShapeGeometry(createRoundedSquareShape(0.072, 0.011), 6);
  const makeStickerMat = (hex: string) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });

  const stickerMats = {
    px: makeStickerMat('#D93434'), // Red (+X)
    nx: makeStickerMat('#F27D24'), // Orange (-X)
    py: makeStickerMat('#FAF8F2'), // White (+Y)
    ny: makeStickerMat('#F5C836'), // Yellow (-Y)
    pz: makeStickerMat('#246BCE'), // Blue (+Z)
    nz: makeStickerMat('#269458'), // Green (-Z)
  };

  const cubies: CubieRecord[] = [];
  const half = cubieSize / 2 + 0.0012;

  for (let gx = -1; gx <= 1; gx++) {
    for (let gy = -1; gy <= 1; gy++) {
      for (let gz = -1; gz <= 1; gz++) {
        const cubie = new THREE.Group();
        cubie.position.set(gx * step, gy * step, gz * step);

        const body = new THREE.Mesh(cubieGeo, blackPlasticMat);
        body.castShadow = true;
        body.receiveShadow = true;
        cubie.add(body);

        // Attach colored stickers only on exterior faces
        if (gx === 1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.px);
          s.position.x = half;
          s.rotation.y = Math.PI / 2;
          cubie.add(s);
        }
        if (gx === -1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.nx);
          s.position.x = -half;
          s.rotation.y = -Math.PI / 2;
          cubie.add(s);
        }
        if (gy === 1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.py);
          s.position.y = half;
          s.rotation.x = -Math.PI / 2;
          cubie.add(s);
        }
        if (gy === -1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.ny);
          s.position.y = -half;
          s.rotation.x = Math.PI / 2;
          cubie.add(s);
        }
        if (gz === 1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.pz);
          s.position.z = half;
          cubie.add(s);
        }
        if (gz === -1) {
          const s = new THREE.Mesh(stickerGeo, stickerMats.nz);
          s.position.z = -half;
          s.rotation.y = Math.PI;
          cubie.add(s);
        }

        cubeRoot.add(cubie);
        cubies.push({ mesh: cubie, gx, gy, gz });
      }
    }
  }

  // Floating glowing 3D directional arrow + face ring guide
  const guideGroup = createCurvedArrowGuide();
  guideGroup.visible = false;
  cubeRoot.add(guideGroup);

  // Generous hit proxy positioned right over the highlighted face & arrow for tapping in 3D Inspect Mode
  const actionHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.42),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  cubeRoot.add(actionHitProxy);

  // Desk-level hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.42),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = cubeCenterY;
  group.add(hitProxy);

  const rotateGridCoord = (rec: CubieRecord, axis: Axis, dir: 1 | -1) => {
    const { gx, gy, gz } = rec;
    // Right-hand rotation by dir * (PI / 2) around axis
    if (axis === 'x') {
      rec.gy = dir > 0 ? -gz : gz;
      rec.gz = dir > 0 ? gy : -gy;
    } else if (axis === 'y') {
      rec.gx = dir > 0 ? gz : -gz;
      rec.gz = dir > 0 ? -gx : gx;
    } else {
      rec.gx = dir > 0 ? -gy : gy;
      rec.gy = dir > 0 ? gx : -gx;
    }
  };

  const snapCubieTransforms = () => {
    for (const c of cubies) {
      c.mesh.position.set(c.gx * step, c.gy * step, c.gz * step);
      // Snap Euler angles to nearest 90 degrees to eliminate floating-point drift
      const snap90 = (rad: number) => Math.round(rad / (Math.PI / 2)) * (Math.PI / 2);
      c.mesh.rotation.set(snap90(c.mesh.rotation.x), snap90(c.mesh.rotation.y), snap90(c.mesh.rotation.z));
    }
  };

  const applyMoveInstant = (move: SliceMove) => {
    slicePivot.rotation.set(0, 0, 0);
    slicePivot.updateMatrixWorld();

    const affected = cubies.filter((c) =>
      move.axis === 'x' ? c.gx === move.layer : move.axis === 'y' ? c.gy === move.layer : c.gz === move.layer,
    );

    for (const c of affected) {
      slicePivot.attach(c.mesh);
    }

    slicePivot.rotation[move.axis] = move.dir * (Math.PI / 2);
    slicePivot.updateMatrixWorld();

    for (const c of affected) {
      cubeRoot.attach(c.mesh);
      rotateGridCoord(c, move.axis, move.dir);
    }

    slicePivot.rotation.set(0, 0, 0);
    snapCubieTransforms();
  };

  let solveStep = 0; // 0, 1, 2 -> 3 means solved
  let inspecting = false;
  let tapTimer = 0;
  let celebrationTimer = 0;

  let activeAnim: {
    move: SliceMove;
    affected: CubieRecord[];
    elapsed: number;
    duration: number;
    onComplete?: (moveIdx: number, solved: boolean) => void;
  } | null = null;

  const positionGuideForMove = (move: SliceMove | null) => {
    if (!move) {
      guideGroup.visible = false;
      return;
    }
    const faceDist = step * 1.5 + 0.025;
    guideGroup.rotation.set(0, 0, 0);
    guideGroup.scale.set(1, 1, 1);

    if (move.axis === 'z') {
      guideGroup.position.set(0, 0, move.layer * faceDist);
      // dir = -1 means clockwise around +Z (flip Y scale so curved arrow points clockwise)
      guideGroup.scale.y = move.dir > 0 ? 1 : -1;
    } else if (move.axis === 'y') {
      guideGroup.position.set(0, move.layer * faceDist, 0);
      guideGroup.rotation.x = -Math.PI / 2;
      guideGroup.scale.y = move.dir > 0 ? 1 : -1;
    } else {
      guideGroup.position.set(move.layer * faceDist, 0, 0);
      guideGroup.rotation.y = Math.PI / 2;
      guideGroup.scale.y = move.dir > 0 ? 1 : -1;
    }
  };

  const resetToSolvedThenScramble = () => {
    // Detach any mid-animation cubies cleanly
    if (activeAnim) {
      for (const c of activeAnim.affected) {
        cubeRoot.attach(c.mesh);
      }
      slicePivot.rotation.set(0, 0, 0);
      activeAnim = null;
    }

    // Reset all 27 cubies to their initial solved state
    let idx = 0;
    for (let gx = -1; gx <= 1; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        for (let gz = -1; gz <= 1; gz++) {
          const rec = cubies[idx++];
          rec.gx = gx;
          rec.gy = gy;
          rec.gz = gz;
          rec.mesh.position.set(gx * step, gy * step, gz * step);
          rec.mesh.rotation.set(0, 0, 0);
        }
      }
    }

    // Apply the 3 deterministic scramble moves
    for (const move of SCRAMBLE_MOVES) {
      applyMoveInstant(move);
    }

    solveStep = 0;
    celebrationTimer = 0;
    cubeRoot.rotation.set(0, 0, 0);
    cubeRoot.position.y = cubeCenterY;
    positionGuideForMove(SOLVE_MOVES[0]);
  };

  // Start scrambled 3 moves away from solved
  resetToSolvedThenScramble();

  return {
    group,
    hitProxy,
    actionHitProxy,
    setInspecting(next: boolean) {
      inspecting = next;
      if (inspecting && solveStep < SOLVE_MOVES.length && !activeAnim) {
        positionGuideForMove(SOLVE_MOVES[solveStep]);
        guideGroup.visible = true;
      } else if (!inspecting) {
        guideGroup.visible = false;
      }
    },
    getMoveIndex() {
      return solveStep;
    },
    getTotalMoves() {
      return SOLVE_MOVES.length;
    },
    isSolved() {
      return solveStep >= SOLVE_MOVES.length;
    },
    isAnimating() {
      return activeAnim !== null;
    },
    resetScrambled() {
      resetToSolvedThenScramble();
      if (inspecting) {
        guideGroup.visible = true;
      }
    },
    triggerNextMove(onMoveComplete?: (moveIdx: number, solved: boolean) => void): boolean {
      if (activeAnim || solveStep >= SOLVE_MOVES.length) return false;

      const move = SOLVE_MOVES[solveStep];
      slicePivot.rotation.set(0, 0, 0);
      slicePivot.updateMatrixWorld();

      const affected = cubies.filter((c) =>
        move.axis === 'x' ? c.gx === move.layer : move.axis === 'y' ? c.gy === move.layer : c.gz === move.layer,
      );
      for (const c of affected) {
        slicePivot.attach(c.mesh);
      }

      guideGroup.visible = false;
      activeAnim = {
        move,
        affected,
        elapsed: 0,
        duration: 0.3,
        onComplete: onMoveComplete,
      };
      return true;
    },
    triggerTap() {
      tapTimer = 0.65;
    },
    update(elapsed: number, delta: number) {
      // 1) Active 90-degree slice rotation over 0.3s
      if (activeAnim) {
        activeAnim.elapsed += delta;
        const rawT = Math.min(1, activeAnim.elapsed / activeAnim.duration);
        // Snappy cubic ease-out for crisp Rubik's mechanical feel
        const eased = 1 - Math.pow(1 - rawT, 3);
        slicePivot.rotation[activeAnim.move.axis] = activeAnim.move.dir * (Math.PI / 2) * eased;

        if (rawT >= 1) {
          slicePivot.rotation[activeAnim.move.axis] = activeAnim.move.dir * (Math.PI / 2);
          slicePivot.updateMatrixWorld();
          for (const c of activeAnim.affected) {
            cubeRoot.attach(c.mesh);
            rotateGridCoord(c, activeAnim.move.axis, activeAnim.move.dir);
          }
          slicePivot.rotation.set(0, 0, 0);
          snapCubieTransforms();

          const doneCb = activeAnim.onComplete;
          activeAnim = null;
          solveStep += 1;
          const solved = solveStep >= SOLVE_MOVES.length;

          if (solved) {
            guideGroup.visible = false;
            celebrationTimer = 0.72;
          } else if (inspecting) {
            positionGuideForMove(SOLVE_MOVES[solveStep]);
            guideGroup.visible = true;
          }

          doneCb?.(solveStep, solved);
        }
      }

      // 2) Brief celebration lift + spin on completing move 3
      if (celebrationTimer > 0) {
        celebrationTimer = Math.max(0, celebrationTimer - delta);
        const t = 1 - celebrationTimer / 0.72;
        const eased = 1 - Math.pow(1 - t, 3);
        cubeRoot.position.y = cubeCenterY + Math.sin(t * Math.PI) * 0.11;
        cubeRoot.rotation.y = eased * Math.PI * 2;
        cubeRoot.rotation.x = Math.sin(t * Math.PI) * 0.24;
      } else if (tapTimer > 0) {
        tapTimer = Math.max(0, tapTimer - delta);
        const t = 1 - tapTimer / 0.65;
        cubeRoot.position.y = cubeCenterY + Math.sin(t * Math.PI) * 0.065;
        cubeRoot.rotation.y = Math.sin(t * Math.PI) * 0.22;
      } else {
        cubeRoot.position.y = THREE.MathUtils.damp(cubeRoot.position.y, cubeCenterY, 9, delta);
        cubeRoot.rotation.x = THREE.MathUtils.damp(cubeRoot.rotation.x, 0, 9, delta);
        cubeRoot.rotation.y = THREE.MathUtils.damp(cubeRoot.rotation.y, 0, 9, delta);
      }

      // 3) Gentle pulse on the floating glowing directional arrow during Inspect Mode
      if (guideGroup.visible) {
        const pulse = 1 + Math.sin(elapsed * 4.2) * 0.065;
        const signY = guideGroup.scale.y < 0 ? -1 : 1;
        guideGroup.scale.set(pulse, signY * pulse, 1);
      }
    },
  };
}
