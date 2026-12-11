import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface VinylPlayerAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  setPlaying: (playing: boolean) => void;
  setLabelColor: (hex: string) => void;
  triggerTap: () => void;
  update: (elapsed: number, delta: number, onSpawnNote?: (origin: THREE.Vector3) => void) => void;
}

const _noteOrigin = new THREE.Vector3();

function createVinylGrooveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Concentric micro-grooves
  for (let r = 82; r < 248; r += 3) {
    ctx.strokeStyle = r % 9 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle anisotropic vinyl sheen arcs
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.46, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.54, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createVinylPlayer(maxAnisotropy: number): VinylPlayerAsset {
  const group = new THREE.Group();
  group.position.set(-1.18, 0, -1.04);
  group.rotation.y = 0.14;
  group.scale.setScalar(1.15);

  group.add(createContactShadow(0.46, 0.36, 0.46));

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#734E36',
    roughness: 0.52,
    metalness: 0.05,
  });
  const topPlateMat = new THREE.MeshStandardMaterial({
    color: '#2B282A',
    roughness: 0.48,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#CCA86B',
    roughness: 0.24,
    metalness: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E2E4E8',
    roughness: 0.18,
    metalness: 0.92,
  });

  // Four brass isolation feet
  const footGeo = new THREE.CylinderGeometry(0.026, 0.022, 0.024, 14);
  for (const [fx, fz] of [
    [-0.31, -0.22],
    [0.31, -0.22],
    [-0.31, 0.22],
    [0.31, 0.22],
  ]) {
    const foot = new THREE.Mesh(footGeo, brassMat);
    foot.position.set(fx, 0.012, fz);
    group.add(foot);
  }

  // Retro warm walnut plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.105, 0.58), walnutMat);
  plinth.position.y = 0.075;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Subtle recessed dark slate top deck
  const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.014, 0.52), topPlateMat);
  deckPlate.position.y = 0.132;
  deckPlate.receiveShadow = true;
  group.add(deckPlate);

  // Spinning platter + grooved vinyl record + colored center label
  const platterGroup = new THREE.Group();
  platterGroup.position.set(-0.075, 0.145, 0.0);
  group.add(platterGroup);

  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.232, 0.02, 36),
    new THREE.MeshStandardMaterial({ color: '#C8C5BE', roughness: 0.34, metalness: 0.72 }),
  );
  platter.castShadow = true;
  platter.receiveShadow = true;
  platterGroup.add(platter);

  const vinylTex = createVinylGrooveTexture(maxAnisotropy);
  const vinylDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.214, 0.008, 36),
    new THREE.MeshPhysicalMaterial({
      map: vinylTex,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    }),
  );
  vinylDisc.position.y = 0.014;
  vinylDisc.castShadow = true;
  platterGroup.add(vinylDisc);

  // Colored center label (updates dynamically per selected song!)
  const labelMat = new THREE.MeshStandardMaterial({
    color: '#C86D5C',
    roughness: 0.62,
    metalness: 0.02,
  });
  const centerLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.01, 24), labelMat);
  centerLabel.position.y = 0.0155;
  platterGroup.add(centerLabel);

  // Tiny white label ring & stainless spindle
  const labelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.003, 6, 20),
    new THREE.MeshBasicMaterial({ color: '#FCF9F5' }),
  );
  labelRing.rotation.x = Math.PI / 2;
  labelRing.position.y = 0.021;
  platterGroup.add(labelRing);

  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.036, 10), chromeMat);
  spindle.position.y = 0.026;
  platterGroup.add(spindle);

  // Metallic tonearm assembly on gimbal pivot
  const gimbalBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.036, 18), chromeMat);
  gimbalBase.position.set(0.245, 0.156, -0.155);
  group.add(gimbalBase);

  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(0.245, 0.185, -0.155);
  group.add(tonearmPivot);

  const REST_ANGLE = -0.08;
  const PLAY_ANGLE = 0.44;
  tonearmPivot.rotation.y = REST_ANGLE;

  const counterweight = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.042, 14), chromeMat);
  counterweight.rotation.x = Math.PI / 2;
  counterweight.position.set(0, 0, -0.042);
  tonearmPivot.add(counterweight);

  // Gently S-curved tonearm tube
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.02),
    new THREE.Vector3(0, 0.006, 0.12),
    new THREE.Vector3(-0.018, 0.004, 0.24),
    new THREE.Vector3(-0.048, -0.008, 0.32),
  ]);
  const armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.0065, 8, false), chromeMat);
  armTube.castShadow = true;
  tonearmPivot.add(armTube);

  const headshell = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.018, 0.052),
    new THREE.MeshStandardMaterial({ color: '#222126', roughness: 0.4, metalness: 0.3 }),
  );
  headshell.position.set(-0.052, -0.012, 0.34);
  headshell.rotation.y = 0.32;
  tonearmPivot.add(headshell);

  // Tonearm rest cradle
  const restPost = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.042, 8), topPlateMat);
  restPost.position.set(0.228, 0.156, 0.05);
  group.add(restPost);

  // Brass volume knob + amber power LED on front right
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.028, 18), brassMat);
  knob.position.set(0.248, 0.152, 0.19);
  group.add(knob);

  const ledMat = new THREE.MeshStandardMaterial({
    color: '#4F3A26',
    emissive: '#FFAE42',
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), ledMat);
  powerLed.position.set(0.175, 0.143, 0.205);
  group.add(powerLed);

  // Hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.34, 0.66),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.17;
  group.add(hitProxy);

  let isPlaying = false;
  let spinSpeed = 0;
  let noteCooldown = 0.6;
  let tapBounce = 0;

  return {
    group,
    hitProxy,
    setPlaying(playing: boolean) {
      isPlaying = playing;
    },
    setLabelColor(hex: string) {
      labelMat.color.set(hex);
    },
    triggerTap() {
      tapBounce = 0.4;
    },
    update(_elapsed: number, delta: number, onSpawnNote?: (origin: THREE.Vector3) => void) {
      const targetArm = isPlaying ? PLAY_ANGLE : REST_ANGLE;
      tonearmPivot.rotation.y = THREE.MathUtils.damp(tonearmPivot.rotation.y, targetArm, 5.5, delta);

      const targetSpeed = isPlaying ? 2.15 : 0;
      spinSpeed = THREE.MathUtils.damp(spinSpeed, targetSpeed, 3.8, delta);
      platterGroup.rotation.y -= spinSpeed * delta;

      const targetLed = isPlaying ? 1.85 : 0.08;
      ledMat.emissiveIntensity = THREE.MathUtils.damp(ledMat.emissiveIntensity, targetLed, 6, delta);

      if (tapBounce > 0) {
        tapBounce = Math.max(0, tapBounce - delta);
        const t = 1 - tapBounce / 0.4;
        group.position.y = Math.sin(t * Math.PI) * 0.02;
      } else {
        group.position.y = THREE.MathUtils.damp(group.position.y, 0, 12, delta);
      }

      if (isPlaying && onSpawnNote) {
        noteCooldown -= delta;
        if (noteCooldown <= 0) {
          noteCooldown = 1.25 + Math.random() * 0.55;
          group.getWorldPosition(_noteOrigin);
          _noteOrigin.x -= 0.06;
          onSpawnNote(_noteOrigin);
        }
      }
    },
  };
}
