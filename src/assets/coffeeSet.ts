import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface CoffeeSetAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  cupHitProxy: THREE.Mesh;
  getCupWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  setMixProgress: (progress: number) => void;
  addMixImpulse: (strength: number) => void;
  resetMix: () => void;
  update: (elapsed: number, delta: number) => void;
  triggerTap: () => void;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  return `rgb(${lerpChannel(c1[0], c2[0], t)}, ${lerpChannel(c1[1], c2[1], t)}, ${lerpChannel(c1[2], c2[2], t)})`;
}

function paintCaramelCoffeeCanvas(ctx: CanvasRenderingContext2D, mix: number) {
  const m = THREE.MathUtils.clamp(mix, 0, 1);
  // Target creamy blended caramel shade (#C99567 -> #D7A87D)
  const targetTop: [number, number, number] = [194, 141, 95];
  const targetMid: [number, number, number] = [207, 156, 108];
  const targetBot: [number, number, number] = [217, 171, 126];

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, lerpRgb([78, 42, 22], targetTop, m));
  grad.addColorStop(0.28, lerpRgb([122, 70, 36], targetMid, m));
  grad.addColorStop(0.56, lerpRgb([200, 155, 113], targetMid, m));
  grad.addColorStop(0.78, lerpRgb([232, 211, 186], targetBot, m));
  grad.addColorStop(1.0, lerpRgb([246, 236, 224], targetBot, m));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft swirling espresso clouds that diffuse as the drink mixes
  const cloudAlpha = THREE.MathUtils.lerp(0.26, 0.08, m);
  ctx.fillStyle = `rgba(92, 52, 26, ${cloudAlpha.toFixed(3)})`;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const cy = 185 + m * 85 + Math.sin(i * 1.6 + m * 4.5) * 32;
    ctx.ellipse(i * 95 + 24, cy, 68 + m * 24, 22 + m * 10, 0.18 + m * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden salted caramel drizzle ribbons running along cup interior
  const drizzleAlpha = THREE.MathUtils.lerp(0.85, 0.36, m);
  ctx.strokeStyle = `rgba(181, 102, 34, ${drizzleAlpha.toFixed(3)})`;
  ctx.lineWidth = THREE.MathUtils.lerp(10, 7, m);
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x0 = 40 + i * 102;
    const sway = Math.sin(m * Math.PI * 2 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x0, 24);
    ctx.bezierCurveTo(x0 + 38 + sway, 160, x0 - 34 - sway, 280, x0 + 22, 468);
    ctx.stroke();
  }
}

function createPressureGaugeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FBF7F0';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3B332F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 48, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();
  ctx.strokeStyle = '#C86D5C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(94, 40);
  ctx.stroke();
  ctx.fillStyle = '#2B2523';
  ctx.beginPath();
  ctx.arc(64, 64, 6, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCoffeeSet(maxAnisotropy: number, isSoftwareGl: boolean): CoffeeSetAsset {
  const group = new THREE.Group();
  group.position.set(-2.28, 0, -0.58);
  group.rotation.y = 0.42;

  // Soft contact shadows
  const machineShadow = createContactShadow(0.36, 0.34, 0.46);
  machineShadow.position.set(-0.18, 0.003, -0.02);
  group.add(machineShadow);

  const cupShadow = createContactShadow(0.18, 0.18, 0.42);
  cupShadow.position.set(0.34, 0.003, 0.3);
  group.add(cupShadow);

  // Materials
  const creamEnamel = new THREE.MeshStandardMaterial({
    color: '#F2E8D9',
    roughness: 0.36,
    metalness: 0.06,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E6E4DF',
    roughness: 0.18,
    metalness: 0.92,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#6C4730',
    roughness: 0.58,
    metalness: 0.04,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: '#2B2725',
    roughness: 0.55,
    metalness: 0.5,
  });

  // 1) Compact Retro Cream Espresso Machine
  const machine = new THREE.Group();
  machine.position.set(-0.18, 0, -0.02);
  group.add(machine);

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.46), creamEnamel);
  baseBox.position.y = 0.0375;
  baseBox.castShadow = true;
  baseBox.receiveShadow = true;
  machine.add(baseBox);

  const dripGrate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.014, 0.18), chromeMat);
  dripGrate.position.set(0, 0.078, 0.13);
  machine.add(dripGrate);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.28), creamEnamel);
  tower.position.set(0, 0.3, -0.08);
  tower.castShadow = true;
  tower.receiveShadow = true;
  machine.add(tower);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.44), creamEnamel);
  hood.position.set(0, 0.54, 0.0);
  hood.castShadow = true;
  machine.add(hood);

  const railGeo = new THREE.TorusGeometry(0.14, 0.009, 8, 22, Math.PI);
  const rail = new THREE.Mesh(railGeo, chromeMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.set(0, 0.632, -0.02);
  machine.add(rail);

  const gaugeBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 20), chromeMat);
  gaugeBezel.rotation.x = Math.PI / 2;
  gaugeBezel.position.set(0, 0.545, 0.222);
  machine.add(gaugeBezel);

  const gaugeFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 20),
    new THREE.MeshBasicMaterial({ map: createPressureGaugeTexture() }),
  );
  gaugeFace.position.set(0, 0.545, 0.232);
  machine.add(gaugeFace);

  for (const bx of [-0.11, 0.11]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 14), chromeMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, 0.545, 0.222);
    machine.add(btn);
  }

  const groupHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.06, 20), chromeMat);
  groupHead.position.set(0, 0.435, 0.12);
  machine.add(groupHead);

  const filterBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.042, 18), darkMetal);
  filterBasket.position.set(0, 0.39, 0.12);
  machine.add(filterBasket);

  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, 0.392, 0.12);
  handleGroup.rotation.y = 0.34;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 10), chromeMat);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = 0.07;
  const woodGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.12, 12), walnutMat);
  woodGrip.rotation.x = Math.PI / 2;
  woodGrip.position.z = 0.155;
  handleGroup.add(stem, woodGrip);
  machine.add(handleGroup);

  const wandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.15, 0.46, 0.1),
    new THREE.Vector3(0.19, 0.36, 0.13),
    new THREE.Vector3(0.17, 0.24, 0.16),
  ]);
  const wand = new THREE.Mesh(new THREE.TubeGeometry(wandCurve, 14, 0.008, 8, false), chromeMat);
  machine.add(wand);

  // 2) Cork Coaster & Layered Iced Caramel Coffee Cup
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.16, 0.018, 24),
    new THREE.MeshStandardMaterial({ color: '#B0855B', roughness: 0.92, metalness: 0.0 }),
  );
  coaster.position.set(0.34, 0.009, 0.3);
  coaster.receiveShadow = true;
  coaster.castShadow = true;
  group.add(coaster);

  const cupPivot = new THREE.Group();
  cupPivot.position.set(0.34, 0.018, 0.3);
  group.add(cupPivot);

  const liquidCanvas = document.createElement('canvas');
  liquidCanvas.width = 512;
  liquidCanvas.height = 512;
  const liquidCtx = liquidCanvas.getContext('2d')!;
  paintCaramelCoffeeCanvas(liquidCtx, 0);

  const coffeeTex = new THREE.CanvasTexture(liquidCanvas);
  coffeeTex.colorSpace = THREE.SRGBColorSpace;
  coffeeTex.wrapS = THREE.RepeatWrapping;
  coffeeTex.anisotropy = maxAnisotropy;

  const liquidGeo = new THREE.CylinderGeometry(0.106, 0.076, 0.295, 24);
  const liquidMat = new THREE.MeshStandardMaterial({
    map: coffeeTex,
    roughness: 0.22,
    metalness: 0.02,
  });
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.position.y = 0.155;
  liquid.castShadow = true;
  cupPivot.add(liquid);

  // Clear plastic cup outer shell
  const cupShellMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.32,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const cupShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.114, 0.082, 0.33, 24, 1, true),
    cupShellMat,
  );
  cupShell.position.y = 0.168;
  cupShell.renderOrder = 3;
  cupPivot.add(cupShell);

  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.009, 10, 24), cupShellMat);
  lidRim.rotation.x = Math.PI / 2;
  lidRim.position.y = 0.332;
  lidRim.renderOrder = 4;
  cupPivot.add(lidRim);

  const domeGeo = new THREE.SphereGeometry(0.112, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const domeLid = new THREE.Mesh(domeGeo, cupShellMat);
  domeLid.position.y = 0.332;
  domeLid.renderOrder = 4;
  cupPivot.add(domeLid);

  // Floating translucent ice cubes inside a dedicated swirl group
  const iceSwirlGroup = new THREE.Group();
  cupPivot.add(iceSwirlGroup);

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: '#F4FAFF',
    roughness: 0.12,
    metalness: 0.02,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.9,
  });
  const iceGeo = new THREE.BoxGeometry(0.046, 0.042, 0.046);
  const iceCubes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; baseRotX: number; baseRotZ: number }> = [];
  const iceSpecs: Array<[number, number, number, number]> = [
    [-0.032, 0.282, 0.02, 0.0],
    [0.034, 0.275, -0.022, 1.8],
    [0.004, 0.295, 0.032, 3.2],
    [-0.012, 0.268, -0.035, 4.7],
  ];
  for (const [ix, iy, iz, phase] of iceSpecs) {
    const cube = new THREE.Mesh(iceGeo, iceMat);
    cube.position.set(ix, iy, iz);
    const rx = (phase % 0.6) - 0.3;
    const rz = ((phase * 1.7) % 0.6) - 0.3;
    cube.rotation.set(rx, phase, rz);
    iceSwirlGroup.add(cube);
    iceCubes.push({ mesh: cube, baseY: iy, phase, baseRotX: rx, baseRotZ: rz });
  }

  // Espresso straw
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: '#372B25', roughness: 0.42 }),
  );
  straw.position.set(0.024, 0.32, 0);
  straw.rotation.z = -0.14;
  straw.castShadow = true;
  cupPivot.add(straw);

  // Dedicated hit proxy for tapping the iced coffee cup directly in 3D Inspect Mode
  const cupHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 0.56, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  cupHitProxy.position.set(0, 0.26, 0);
  cupPivot.add(cupHitProxy);

  // Desk-level raycast hit proxy covering both espresso machine and forward iced cup
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.72, 0.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0.06, 0.36, 0.12);
  group.add(hitProxy);

  let tapTimer = 0;
  let mixProgress = 0;
  let renderedMix = 0;
  let swirlVelocity = 0;
  let shakeEnergy = 0;

  return {
    group,
    hitProxy,
    cupHitProxy,
    getCupWorldPosition(out: THREE.Vector3) {
      cupPivot.getWorldPosition(out);
      out.y += 0.21;
      return out;
    },
    setMixProgress(progress: number) {
      mixProgress = THREE.MathUtils.clamp(progress, 0, 1);
    },
    addMixImpulse(strength: number) {
      swirlVelocity = Math.min(12, swirlVelocity + 5.5 * strength);
      shakeEnergy = Math.min(1.0, shakeEnergy + 0.85 * strength);
      tapTimer = Math.max(tapTimer, 0.55);
    },
    resetMix() {
      mixProgress = 0;
      renderedMix = 0;
      swirlVelocity = 0;
      shakeEnergy = 0;
      paintCaramelCoffeeCanvas(liquidCtx, 0);
      coffeeTex.needsUpdate = true;
      coffeeTex.offset.x = 0;
    },
    triggerTap() {
      tapTimer = 0.85;
    },
    update(elapsed: number, delta: number) {
      let jiggle = 0;
      if (tapTimer > 0) {
        tapTimer = Math.max(0, tapTimer - delta);
        const t = 1 - tapTimer / 0.85;
        cupPivot.position.y = 0.018 + Math.sin(t * Math.PI) * 0.075;
        cupPivot.rotation.z = Math.sin(t * Math.PI * 2.5) * (1 - t) * (0.09 + shakeEnergy * 0.09);
        jiggle = Math.sin(t * Math.PI * 7) * (1 - t);
      } else {
        cupPivot.position.y = THREE.MathUtils.damp(cupPivot.position.y, 0.018, 10, delta);
        cupPivot.rotation.z = THREE.MathUtils.damp(cupPivot.rotation.z, 0, 10, delta);
      }

      // Smoothly blend layered espresso & milk into creamy caramel as mixProgress rises
      if (Math.abs(renderedMix - mixProgress) > 0.008) {
        renderedMix = THREE.MathUtils.damp(renderedMix, mixProgress, 5.5, delta);
        paintCaramelCoffeeCanvas(liquidCtx, renderedMix);
        coffeeTex.needsUpdate = true;
      }

      // Swirl ice cubes & liquid UV when shaking/tapping
      if (swirlVelocity > 0.02) {
        swirlVelocity = THREE.MathUtils.damp(swirlVelocity, 0, 2.4, delta);
        iceSwirlGroup.rotation.y += swirlVelocity * delta;
        coffeeTex.offset.x = (coffeeTex.offset.x + swirlVelocity * delta * 0.14) % 1;
      }
      if (shakeEnergy > 0.01) {
        shakeEnergy = THREE.MathUtils.damp(shakeEnergy, 0, 3.4, delta);
      }

      const bobSpeed = 1.9 + swirlVelocity * 0.9;
      const bobAmp = 0.009 + shakeEnergy * 0.016;
      for (let i = 0; i < iceCubes.length; i++) {
        const ic = iceCubes[i];
        ic.mesh.position.y = ic.baseY + Math.sin(elapsed * bobSpeed + ic.phase) * bobAmp + jiggle * 0.018;
        ic.mesh.rotation.x = ic.baseRotX + Math.sin(elapsed * (1.4 + swirlVelocity * 0.5) + ic.phase) * (0.08 + shakeEnergy * 0.25) + jiggle * 0.25;
        ic.mesh.rotation.z = ic.baseRotZ + Math.cos(elapsed * (1.5 + swirlVelocity * 0.5) + ic.phase) * (0.08 + shakeEnergy * 0.25) - jiggle * 0.2;
      }
    },
  };
}
