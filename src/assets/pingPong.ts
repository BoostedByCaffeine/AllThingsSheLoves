import * as THREE from 'three';
import { MEMORY_MAP } from '../data/memories';
import { createContactShadow } from '../scene/deskStage';

export interface PingPongAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  actionHitProxy: THREE.Mesh;
  setInspecting: (inspecting: boolean) => void;
  resetRally: () => void;
  triggerBounce: () => { count: number; completed: boolean } | null;
  getBallWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  triggerTap: () => void;
  update: (elapsed: number, delta: number) => void;
}

function createPaddleBladeShape(): THREE.Shape {
  // Classic oval table-tennis blade tapering cleanly into a narrow neck
  const s = new THREE.Shape();
  s.moveTo(-0.042, -0.155);
  s.bezierCurveTo(-0.155, -0.135, -0.185, -0.025, -0.176, 0.085);
  s.bezierCurveTo(-0.166, 0.205, -0.085, 0.275, 0.0, 0.275);
  s.bezierCurveTo(0.085, 0.275, 0.166, 0.205, 0.176, 0.085);
  s.bezierCurveTo(0.185, -0.025, 0.155, -0.135, 0.042, -0.155);
  s.lineTo(-0.042, -0.155);
  return s;
}

function createRubberShape(): THREE.Shape {
  // Rubber sheet sits just above the wood neck line
  const s = new THREE.Shape();
  s.moveTo(-0.095, -0.112);
  s.bezierCurveTo(-0.162, -0.072, -0.178, 0.005, -0.169, 0.086);
  s.bezierCurveTo(-0.16, 0.198, -0.082, 0.266, 0.0, 0.266);
  s.bezierCurveTo(0.082, 0.266, 0.16, 0.198, 0.169, 0.086);
  s.bezierCurveTo(0.178, 0.005, 0.162, -0.072, 0.095, -0.112);
  s.lineTo(-0.095, -0.112);
  return s;
}

export function createPingPong(): PingPongAsset {
  const group = new THREE.Group();
  const [px, py, pz] = MEMORY_MAP.pingpong.position;
  group.position.set(px, py, pz);
  group.rotation.y = -0.36;

  // Soft desk contact shadows
  const paddleShadow = createContactShadow(0.32, 0.26, 0.42);
  paddleShadow.position.set(-0.03, 0.003, 0.01);
  group.add(paddleShadow);

  const ballShadow = createContactShadow(0.085, 0.085, 0.36);
  ballShadow.position.set(0.24, 0.003, 0.1);
  group.add(ballShadow);

  // Materials
  const woodCoreMat = new THREE.MeshStandardMaterial({
    color: '#D8B486',
    roughness: 0.62,
    metalness: 0.02,
  });
  const handleWoodMat = new THREE.MeshStandardMaterial({
    color: '#BD8B58',
    roughness: 0.56,
    metalness: 0.02,
  });
  const handleStripeMat = new THREE.MeshStandardMaterial({
    color: '#5B3A26',
    roughness: 0.58,
  });
  const redRubberMat = new THREE.MeshStandardMaterial({
    color: '#C82C2A',
    roughness: 0.56,
    metalness: 0.02,
  });
  const blackRubberMat = new THREE.MeshStandardMaterial({
    color: '#222227',
    roughness: 0.58,
    metalness: 0.03,
  });
  // Confirmed crisp matte white ping pong ball
  const ballMat = new THREE.MeshStandardMaterial({
    color: '#FCFBF8',
    roughness: 0.34,
    metalness: 0.0,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: '#E6E1D8',
    roughness: 0.5,
  });

  // Paddle root pivot (transitions smoothly between casual desk rest and horizontal inspect hold)
  const paddlePivot = new THREE.Group();
  group.add(paddlePivot);

  // Build paddle lying flat in XZ with blade center at local (0, 0, 0) and handle pointing toward +Z
  const bladeModel = new THREE.Group();
  paddlePivot.add(bladeModel);

  const bladeShape = createPaddleBladeShape();
  const woodBladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 20,
  });
  woodBladeGeo.rotateX(-Math.PI / 2);
  woodBladeGeo.translate(0, -0.007, 0.055);
  const woodBlade = new THREE.Mesh(woodBladeGeo, woodCoreMat);
  woodBlade.castShadow = true;
  woodBlade.receiveShadow = true;
  bladeModel.add(woodBlade);

  const rubberShape = createRubberShape();
  const rubberGeo = new THREE.ExtrudeGeometry(rubberShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 1,
    curveSegments: 20,
  });
  rubberGeo.rotateX(-Math.PI / 2);

  // Top red rubber face (+Y)
  const redRubber = new THREE.Mesh(rubberGeo, redRubberMat);
  redRubber.position.set(0, 0.009, 0.055);
  redRubber.castShadow = true;
  redRubber.receiveShadow = true;
  bladeModel.add(redRubber);

  // Bottom black rubber face (-Y)
  const blackRubber = new THREE.Mesh(rubberGeo, blackRubberMat);
  blackRubber.position.set(0, -0.015, 0.055);
  blackRubber.castShadow = true;
  bladeModel.add(blackRubber);

  // Flared ergonomic wooden handle pointing toward +Z (local z from +0.18 to +0.39)
  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, 0, 0.275);
  bladeModel.add(handleGroup);

  const handleMain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.033, 0.21, 18), handleWoodMat);
  handleMain.rotation.x = Math.PI / 2;
  handleMain.scale.set(1.22, 1.0, 0.72);
  handleMain.castShadow = true;
  handleMain.receiveShadow = true;
  handleGroup.add(handleMain);

  // Twin inlaid dark walnut grip stripes along handle
  for (const sx of [-0.014, 0.014]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.036, 0.195), handleStripeMat);
    stripe.position.set(sx, 0, 0.002);
    handleGroup.add(stripe);
  }

  // Handle end cap
  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 18), handleStripeMat);
  endCap.rotation.x = Math.PI / 2;
  endCap.scale.set(1.22, 1.0, 0.72);
  endCap.position.z = 0.106;
  handleGroup.add(endCap);

  // Crisp White Ping Pong Ball
  const ballRadius = 0.044;
  const ballPivot = new THREE.Group();
  group.add(ballPivot);

  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(ballRadius, 24, 18), ballMat);
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  ballPivot.add(ballMesh);

  // Subtle equator seam band on the ping pong ball
  const seam = new THREE.Mesh(new THREE.TorusGeometry(ballRadius * 0.996, 0.0014, 6, 28), seamMat);
  seam.rotation.x = Math.PI / 2;
  ballPivot.add(seam);

  // Desk-level hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.36, 0.76),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0.04, 0.18, 0.06);
  group.add(hitProxy);

  // Generous inspect-mode hit proxy covering horizontal paddle + vertical bounce zone
  const actionHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.75, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  actionHitProxy.position.set(0, 0.38, 0);
  group.add(actionHitProxy);

  // Desk rest poses vs Inspect Mode poses
  const DESK_PADDLE_POS = new THREE.Vector3(-0.04, 0.032, 0.02);
  const DESK_PADDLE_ROT = new THREE.Euler(0.03, 0.25, -0.05);
  const DESK_BALL_POS = new THREE.Vector3(0.24, ballRadius, 0.1);

  const INSPECT_PADDLE_Y = 0.18;
  const POISED_BALL_Y = INSPECT_PADDLE_Y + 0.018 + ballRadius + 0.095;
  const SURFACE_BALL_Y = INSPECT_PADDLE_Y + 0.018 + ballRadius;

  paddlePivot.position.copy(DESK_PADDLE_POS);
  paddlePivot.rotation.copy(DESK_PADDLE_ROT);
  ballPivot.position.copy(DESK_BALL_POS);

  // Interactive rally state
  let inspecting = false;
  let bounceCount = 0;
  let ballInFlight = false;
  let ballY = DESK_BALL_POS.y;
  let ballVy = 0;
  let paddleFlick = 0;
  let squashEnergy = 0;
  let tapEnergy = 0;
  let spinX = 0;
  let spinZ = 0;

  return {
    group,
    hitProxy,
    actionHitProxy,
    setInspecting(next: boolean) {
      inspecting = next;
      if (!next) {
        ballInFlight = false;
        ballVy = 0;
        paddleFlick = 0;
        squashEnergy = 0;
      } else {
        ballInFlight = false;
        ballVy = 0;
        ballY = POISED_BALL_Y;
      }
    },
    resetRally() {
      bounceCount = 0;
      ballInFlight = false;
      ballVy = 0;
      paddleFlick = 0;
      squashEnergy = 0;
      ballY = inspecting ? POISED_BALL_Y : DESK_BALL_POS.y;
    },
    triggerBounce() {
      if (!inspecting || bounceCount >= 5) return null;
      bounceCount += 1;
      paddleFlick = 1.0;
      squashEnergy = 1.0;
      ballInFlight = true;
      // Launch crisp springy gravity arc above the red rubber face
      ballY = Math.max(SURFACE_BALL_Y + 0.01, Math.min(ballY, SURFACE_BALL_Y + 0.14));
      ballVy = 1.98 + (bounceCount === 5 ? 0.26 : Math.random() * 0.12);
      spinX = 8.5 + Math.random() * 4;
      spinZ = (Math.random() - 0.5) * 6;
      return { count: bounceCount, completed: bounceCount >= 5 };
    },
    getBallWorldPosition(out: THREE.Vector3) {
      ballPivot.getWorldPosition(out);
      return out;
    },
    triggerTap() {
      tapEnergy = 1.0;
    },
    update(elapsed: number, delta: number) {
      if (tapEnergy > 0.001) {
        tapEnergy = THREE.MathUtils.damp(tapEnergy, 0, 4.5, delta);
      } else {
        tapEnergy = 0;
      }

      if (paddleFlick > 0.001) {
        paddleFlick = THREE.MathUtils.damp(paddleFlick, 0, 11.5, delta);
      } else {
        paddleFlick = 0;
      }

      if (squashEnergy > 0.001) {
        squashEnergy = THREE.MathUtils.damp(squashEnergy, 0, 14, delta);
      } else {
        squashEnergy = 0;
      }

      if (inspecting) {
        // Horizontal paddle lifted cleanly with red rubber upward + crisp flick on tap
        const flickY = Math.sin(paddleFlick * Math.PI) * 0.052;
        const flickPitch = -Math.sin(paddleFlick * Math.PI) * 0.11;
        paddlePivot.position.x = THREE.MathUtils.damp(paddlePivot.position.x, 0, 8, delta);
        paddlePivot.position.y = THREE.MathUtils.damp(paddlePivot.position.y, INSPECT_PADDLE_Y + flickY, 14, delta);
        paddlePivot.position.z = THREE.MathUtils.damp(paddlePivot.position.z, 0.02, 8, delta);

        paddlePivot.rotation.x = THREE.MathUtils.damp(paddlePivot.rotation.x, flickPitch, 14, delta);
        paddlePivot.rotation.y = THREE.MathUtils.damp(paddlePivot.rotation.y, 0.18, 8, delta);
        paddlePivot.rotation.z = THREE.MathUtils.damp(paddlePivot.rotation.z, 0, 8, delta);

        // Ball centered over the red rubber face
        ballPivot.position.x = THREE.MathUtils.damp(ballPivot.position.x, 0, 10, delta);
        ballPivot.position.z = THREE.MathUtils.damp(ballPivot.position.z, -0.02, 10, delta);

        if (ballInFlight) {
          ballVy -= 7.6 * delta;
          ballY += ballVy * delta;

          ballMesh.rotation.x += spinX * delta;
          ballMesh.rotation.z += spinZ * delta;

          // Land back gently onto the red rubber surface with soft micro-rebound
          if (ballY <= SURFACE_BALL_Y) {
            ballY = SURFACE_BALL_Y;
            if (Math.abs(ballVy) > 0.42) {
              ballVy = -ballVy * 0.36;
              squashEnergy = 0.65;
            } else {
              ballInFlight = false;
              ballVy = 0;
            }
          }
          ballPivot.position.y = ballY;
        } else {
          // Poised floating gently above red rubber awaiting next tap
          const hoverY = bounceCount === 0 ? POISED_BALL_Y + Math.sin(elapsed * 3.1) * 0.012 : SURFACE_BALL_Y + 0.008;
          ballY = THREE.MathUtils.damp(ballY, hoverY, 9, delta);
          ballPivot.position.y = ballY;
          ballMesh.rotation.y += delta * 0.6;
        }

        // Tactile micro-squash on paddle impact
        const sq = squashEnergy * 0.14;
        ballMesh.scale.set(1 + sq, 1 - sq * 1.2, 1 + sq);

        // Softly dim desk shadows while lifted
        (ballShadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
          (ballShadow.material as THREE.MeshBasicMaterial).opacity,
          0.16,
          8,
          delta,
        );
      } else {
        // Desk rest pose
        const hop = Math.sin(tapEnergy * Math.PI) * 0.04;
        paddlePivot.position.x = THREE.MathUtils.damp(paddlePivot.position.x, DESK_PADDLE_POS.x, 7, delta);
        paddlePivot.position.y = THREE.MathUtils.damp(paddlePivot.position.y, DESK_PADDLE_POS.y + hop * 0.4, 7, delta);
        paddlePivot.position.z = THREE.MathUtils.damp(paddlePivot.position.z, DESK_PADDLE_POS.z, 7, delta);

        paddlePivot.rotation.x = THREE.MathUtils.damp(paddlePivot.rotation.x, DESK_PADDLE_ROT.x, 7, delta);
        paddlePivot.rotation.y = THREE.MathUtils.damp(paddlePivot.rotation.y, DESK_PADDLE_ROT.y, 7, delta);
        paddlePivot.rotation.z = THREE.MathUtils.damp(paddlePivot.rotation.z, DESK_PADDLE_ROT.z, 7, delta);

        ballPivot.position.x = THREE.MathUtils.damp(ballPivot.position.x, DESK_BALL_POS.x, 7, delta);
        ballPivot.position.y = THREE.MathUtils.damp(ballPivot.position.y, DESK_BALL_POS.y + hop, 9, delta);
        ballPivot.position.z = THREE.MathUtils.damp(ballPivot.position.z, DESK_BALL_POS.z, 7, delta);
        ballMesh.scale.set(1, 1, 1);

        (ballShadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
          (ballShadow.material as THREE.MeshBasicMaterial).opacity,
          0.36,
          8,
          delta,
        );
      }
    },
  };
}
