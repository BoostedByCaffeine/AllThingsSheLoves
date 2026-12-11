import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface BirthdayCakeAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  setUnlocked: (unlocked: boolean) => void;
  setBreath: (intensity: number) => void;
  extinguish: () => void;
  relight: () => void;
  getWickWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  triggerTap: () => void;
  update: (elapsed: number, delta: number) => void;
}

function createDigitTwoGeometry(): THREE.ExtrudeGeometry {
  // Sculpted stylized "2" numeral candle silhouette
  const s = new THREE.Shape();
  s.moveTo(-0.044, 0.0);
  s.lineTo(0.046, 0.0);
  s.lineTo(0.046, 0.025);
  s.lineTo(-0.008, 0.025);
  s.quadraticCurveTo(0.044, 0.068, 0.044, 0.104);
  s.quadraticCurveTo(0.044, 0.145, 0.002, 0.145);
  s.quadraticCurveTo(-0.042, 0.145, -0.044, 0.102);
  s.lineTo(-0.018, 0.102);
  s.quadraticCurveTo(-0.016, 0.121, 0.002, 0.121);
  s.quadraticCurveTo(0.018, 0.121, 0.018, 0.102);
  s.quadraticCurveTo(0.018, 0.078, -0.044, 0.024);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.008);
  return geo;
}

function createFlameMeshGroup(): {
  pivot: THREE.Group;
  outer: THREE.Mesh;
  inner: THREE.Mesh;
} {
  const pivot = new THREE.Group();

  // Sculpted teardrop lathed flame silhouette (clearly visible dual-layer orange outer + bright yellow-white core)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.02, 0.016),
    new THREE.Vector2(0.024, 0.038),
    new THREE.Vector2(0.014, 0.068),
    new THREE.Vector2(0.0, 0.098),
  ];
  const flameGeo = new THREE.LatheGeometry(pts, 16);

  const outerMat = new THREE.MeshBasicMaterial({
    color: '#FF922B',
    transparent: true,
    opacity: 0.94,
    toneMapped: false,
  });
  const outer = new THREE.Mesh(flameGeo, outerMat);

  const innerMat = new THREE.MeshBasicMaterial({
    color: '#FFFBE0',
    transparent: true,
    opacity: 1.0,
    toneMapped: false,
  });
  const inner = new THREE.Mesh(flameGeo, innerMat);
  inner.scale.set(0.56, 0.64, 0.56);
  inner.position.y = 0.009;

  pivot.add(outer, inner);
  return { pivot, outer, inner };
}

function createMarbleMochaTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich warm mocha buttercream base (strong contrast against light cream table runner in Daylight)
  ctx.fillStyle = '#9A6949';
  ctx.fillRect(0, 0, w, h);

  // Seamless periodic marble mocha & espresso cream swirls wrapping smoothly around the cylinder
  const bands: Array<{ color: string; yBase: number; amp: number; freq: number; phase: number; width: number; alpha: number }> = [
    { color: '#4B2B1C', yBase: 46, amp: 24, freq: 2, phase: 0.4, width: 26, alpha: 0.88 },
    { color: '#D8B794', yBase: 86, amp: 20, freq: 3, phase: 1.5, width: 18, alpha: 0.82 },
    { color: '#5E3824', yBase: 126, amp: 28, freq: 2, phase: 2.7, width: 32, alpha: 0.86 },
    { color: '#DFC3A3', yBase: 164, amp: 22, freq: 3, phase: 0.9, width: 16, alpha: 0.78 },
    { color: '#3F2316', yBase: 202, amp: 24, freq: 2, phase: 4.1, width: 24, alpha: 0.9 },
    { color: '#C59A73', yBase: 230, amp: 16, freq: 4, phase: 2.0, width: 14, alpha: 0.72 },
    { color: '#6E442B', yBase: 72, amp: 18, freq: 4, phase: 3.3, width: 12, alpha: 0.65 },
    { color: '#E8D2B5', yBase: 144, amp: 15, freq: 4, phase: 5.1, width: 10, alpha: 0.62 },
  ];

  for (const b of bands) {
    ctx.save();
    ctx.globalAlpha = b.alpha;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let x = -16; x <= w + 16; x += 8) {
      const t = (x / w) * Math.PI * 2;
      const y =
        b.yBase +
        Math.sin(t * b.freq + b.phase) * b.amp +
        Math.cos(t * (b.freq + 1) - b.phase * 0.7) * (b.amp * 0.42);
      if (x === -16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Subtle cocoa-crumb buttercream grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 89) % w;
    const y = (i * 53 + Math.floor(i / 9) * 17) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 30, 18, 0.14)' : 'rgba(246, 230, 208, 0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCaramelTopTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#CA7A32');
  grad.addColorStop(0.55, '#B46221');
  grad.addColorStop(1, '#8E4715');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate spiral caramel glaze sheen rings
  ctx.strokeStyle = 'rgba(244, 198, 128, 0.22)';
  ctx.lineWidth = 4;
  for (let r = 24; r < 116; r += 22) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStrawberryTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#D92E38');
  grad.addColorStop(0.55, '#C41D28');
  grad.addColorStop(1, '#98121C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Tiny golden strawberry achenes (seeds)
  ctx.fillStyle = '#F5CF7B';
  for (let row = 0; row < 7; row++) {
    const y = 14 + row * 16;
    const cols = 8;
    for (let col = 0; col < cols; col++) {
      const x = ((col + (row % 2) * 0.5) / cols) * w;
      ctx.beginPath();
      ctx.ellipse(x, y, 1.5, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createStrawberryMesh(
  berryGeo: THREE.BufferGeometry,
  berryMat: THREE.Material,
  leafGeo: THREE.BufferGeometry,
  leafMat: THREE.Material,
): THREE.Group {
  const berryGroup = new THREE.Group();

  const berry = new THREE.Mesh(berryGeo, berryMat);
  berry.castShadow = true;
  berryGroup.add(berry);

  // 5-petal leafy green strawberry calyx nestled cleanly at the bottom collar
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(a) * 0.015, 0.008, Math.sin(a) * 0.015);
    leaf.rotation.set(0.38, -a, 0);
    berryGroup.add(leaf);
  }

  return berryGroup;
}

export function createBirthdayCake(isSoftwareGl: boolean): BirthdayCakeAsset {
  const group = new THREE.Group();
  group.position.set(0.0, 0, 0.55);

  group.add(createContactShadow(0.4, 0.4, 0.48));

  // Warm stoneware ceramic cake pedestal stand with subtle rim contrast in Daylight
  const standPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.15, 0.022),
    new THREE.Vector2(0.064, 0.046),
    new THREE.Vector2(0.056, 0.115),
    new THREE.Vector2(0.285, 0.135),
    new THREE.Vector2(0.324, 0.158),
    new THREE.Vector2(0.308, 0.168),
    new THREE.Vector2(0.0, 0.162),
  ];
  const standMat = new THREE.MeshStandardMaterial({
    color: '#E5D8C7',
    roughness: 0.42,
    metalness: 0.06,
  });
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standPts, 32), standMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  group.add(stand);

  // Thin warm bronze accent band around pedestal rim for crisp edge separation on light runner
  const standRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.314, 0.0055, 8, 40),
    new THREE.MeshStandardMaterial({ color: '#B58D63', roughness: 0.36, metalness: 0.35 }),
  );
  standRim.rotation.x = Math.PI / 2;
  standRim.position.y = 0.162;
  group.add(standRim);

  // Crisp parchment doily under cake
  const doily = new THREE.Mesh(
    new THREE.CylinderGeometry(0.258, 0.258, 0.004, 28),
    new THREE.MeshStandardMaterial({ color: '#FBF5EC', roughness: 0.9 }),
  );
  doily.position.y = 0.165;
  group.add(doily);

  // Marble Mocha Cake Body (swirled espresso, mocha & latte cream texture)
  const marbleTex = createMarbleMochaTexture();
  const marbleSideMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    roughness: 0.64,
    metalness: 0.02,
  });
  const cakeBottomMat = new THREE.MeshStandardMaterial({
    color: '#6E452C',
    roughness: 0.72,
  });
  const caramelTopTex = createCaramelTopTexture();
  const caramelMat = new THREE.MeshPhysicalMaterial({
    map: caramelTopTex,
    color: '#D48038',
    roughness: 0.16,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const caramelDripMat = new THREE.MeshPhysicalMaterial({
    color: '#B56120',
    roughness: 0.15,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const cakeGeo = new THREE.CylinderGeometry(0.226, 0.232, 0.194, 36);
  const cakeBody = new THREE.Mesh(cakeGeo, [marbleSideMat, caramelMat, cakeBottomMat]);
  cakeBody.position.y = 0.264;
  cakeBody.castShadow = true;
  cakeBody.receiveShadow = true;
  group.add(cakeBody);

  // Sculpted glossy caramel glaze cap slightly overlapping the cake top edge
  const caramelCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.23, 0.014, 36),
    caramelMat,
  );
  caramelCap.position.y = 0.362;
  caramelCap.receiveShadow = true;
  group.add(caramelCap);

  // Rounded caramel glaze lip & cascading drips around the marble mocha sides
  const glazeLip = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.011, 10, 36), caramelDripMat);
  glazeLip.rotation.x = Math.PI / 2;
  glazeLip.position.y = 0.36;
  group.add(glazeLip);

  const dripCount = 16;
  const dripTipGeo = new THREE.SphereGeometry(0.0115, 10, 8);
  for (let i = 0; i < dripCount; i++) {
    const a = (i / dripCount) * Math.PI * 2 + 0.12;
    const dripLen = 0.032 + ((i * 37) % 5) * 0.014;
    const radius = 0.227;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;

    const dripStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.0085, dripLen, 8),
      caramelDripMat,
    );
    dripStem.position.set(x, 0.356 - dripLen / 2, z);
    group.add(dripStem);

    const dripDrop = new THREE.Mesh(dripTipGeo, caramelDripMat);
    dripDrop.position.set(x, 0.356 - dripLen, z);
    dripDrop.scale.set(0.92, 1.15, 0.92);
    group.add(dripDrop);
  }

  // Piped mocha buttercream rosettes grounding the bottom perimeter
  const mochaPipingMat = new THREE.MeshStandardMaterial({ color: '#7D4E33', roughness: 0.6 });
  const pearlGeo = new THREE.SphereGeometry(0.02, 10, 8);
  const basePearlCount = 22;
  for (let i = 0; i < basePearlCount; i++) {
    const a = (i / basePearlCount) * Math.PI * 2;
    const botPearl = new THREE.Mesh(pearlGeo, mochaPipingMat);
    botPearl.position.set(Math.cos(a) * 0.232, 0.178, Math.sin(a) * 0.232);
    botPearl.scale.set(1.0, 0.78, 1.0);
    group.add(botPearl);
  }

  // Lush "Strawberry Fence" standing neatly around the top rim of the caramel cake
  const berryPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022, 0.004),
    new THREE.Vector2(0.03, 0.018),
    new THREE.Vector2(0.027, 0.038),
    new THREE.Vector2(0.016, 0.056),
    new THREE.Vector2(0.005, 0.066),
    new THREE.Vector2(0.0, 0.068),
  ];
  const berryGeo = new THREE.LatheGeometry(berryPts, 14);
  const berryTex = createStrawberryTexture();
  const berryMat = new THREE.MeshPhysicalMaterial({
    map: berryTex,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });

  const calyxLeafGeo = new THREE.ConeGeometry(0.009, 0.022, 5);
  calyxLeafGeo.rotateX(Math.PI / 2);
  const calyxLeafMat = new THREE.MeshStandardMaterial({ color: '#3E7232', roughness: 0.68 });

  const strawberryCount = 15;
  const fenceRadius = 0.186;
  for (let i = 0; i < strawberryCount; i++) {
    const a = (i / strawberryCount) * Math.PI * 2;
    const berry = createStrawberryMesh(berryGeo, berryMat, calyxLeafGeo, calyxLeafMat);
    berry.position.set(Math.cos(a) * fenceRadius, 0.364, Math.sin(a) * fenceRadius);
    // Stand upright like a neat patisserie fence with subtle natural organic tilt outward
    berry.rotation.y = -a;
    berry.rotation.z = -0.14 - (i % 2) * 0.04;
    const s = 0.96 + (i % 3) * 0.05;
    berry.scale.setScalar(s);
    group.add(berry);
  }

  // Sculpted "22" wax candles in bright warm cream/gold (#FFF3DA) rising cleanly from the caramel center
  const candleWaxMat = new THREE.MeshStandardMaterial({
    color: '#FFF3DA',
    emissive: '#E6B26B',
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.16,
  });
  const wickMat = new THREE.MeshStandardMaterial({ color: '#2B2422', roughness: 0.95 });
  const twoGeo = createDigitTwoGeometry();

  const candleGroup = new THREE.Group();
  candleGroup.position.set(0, 0.368, 0);
  group.add(candleGroup);

  const digitLeft = new THREE.Mesh(twoGeo, candleWaxMat);
  digitLeft.position.set(-0.054, 0.018, 0);
  digitLeft.castShadow = true;

  const digitRight = new THREE.Mesh(twoGeo, candleWaxMat);
  digitRight.position.set(0.054, 0.018, 0);
  digitRight.castShadow = true;

  const pickGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.026, 8);
  const pickMat = new THREE.MeshStandardMaterial({ color: '#E8D8BE', roughness: 0.8 });
  const pickL = new THREE.Mesh(pickGeo, pickMat);
  pickL.position.set(-0.054, 0.01, 0);
  const pickR = new THREE.Mesh(pickGeo, pickMat);
  pickR.position.set(0.054, 0.01, 0);

  const wickGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.022, 6);
  const wickL = new THREE.Mesh(wickGeo, wickMat);
  wickL.position.set(-0.052, 0.172, 0);
  const wickR = new THREE.Mesh(wickGeo, wickMat);
  wickR.position.set(0.056, 0.172, 0);

  candleGroup.add(digitLeft, digitRight, pickL, pickR, wickL, wickR);

  // Dual breath-reactive flames mounted directly atop the "22" wicks
  const flameL = createFlameMeshGroup();
  flameL.pivot.position.set(-0.052, 0.18, 0);
  const flameR = createFlameMeshGroup();
  flameR.pivot.position.set(0.056, 0.18, 0);
  flameL.pivot.visible = false;
  flameR.pivot.visible = false;
  candleGroup.add(flameL.pivot, flameR.pivot);

  // Warm wide-radius golden PointLight radiating cozy candlelight across the entire tabletop
  const candleLight = new THREE.PointLight('#FFC06B', 0, 7.2, 1.35);
  candleLight.position.set(0, 0.66, 0.04);
  group.add(candleLight);

  // Translucent glass cloche dome (visible while 0..4 memories visited)
  const clocheGroup = new THREE.Group();
  clocheGroup.position.y = 0.155;
  group.add(clocheGroup);

  const clochePts = [
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.285, 0.34),
    new THREE.Vector2(0.265, 0.43),
    new THREE.Vector2(0.2, 0.51),
    new THREE.Vector2(0.11, 0.56),
    new THREE.Vector2(0.0, 0.578),
  ];
  const clocheMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.24 : 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const clocheDome = new THREE.Mesh(new THREE.LatheGeometry(clochePts, 32), clocheMat);
  clocheDome.renderOrder = 5;
  clocheGroup.add(clocheDome);

  const clocheKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), clocheMat);
  clocheKnob.position.y = 0.605;
  clocheKnob.renderOrder = 6;
  clocheGroup.add(clocheKnob);

  // Hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.78, 14),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.39;
  group.add(hitProxy);

  // State
  let unlocked = false;
  let lit = false;
  let breathIntensity = 0;
  let smoothBreath = 0;
  let clocheProgress = 0; // 0 = seated, 1 = lifted & vanished
  let lightIntensity = 0;
  let tapShake = 0;

  return {
    group,
    hitProxy,
    setUnlocked(nextUnlocked: boolean) {
      if (nextUnlocked && !unlocked) {
        unlocked = true;
        lit = true;
      } else if (!nextUnlocked) {
        unlocked = false;
        lit = false;
      }
    },
    setBreath(intensity: number) {
      breathIntensity = THREE.MathUtils.clamp(intensity, 0, 1);
    },
    extinguish() {
      lit = false;
      breathIntensity = 0;
    },
    relight() {
      if (!unlocked) return;
      lit = true;
      breathIntensity = 0;
      smoothBreath = 0;
    },
    getWickWorldPosition(out: THREE.Vector3) {
      candleGroup.getWorldPosition(out);
      out.y += 0.19;
      return out;
    },
    triggerTap() {
      tapShake = 0.45;
    },
    update(elapsed: number, delta: number) {
      // Gentle locked rattle when tapped before 5/5
      if (tapShake > 0) {
        tapShake = Math.max(0, tapShake - delta);
        const phase = 1 - tapShake / 0.45;
        clocheGroup.rotation.z = Math.sin(phase * Math.PI * 4) * (1 - phase) * 0.06;
      } else {
        clocheGroup.rotation.z = THREE.MathUtils.damp(clocheGroup.rotation.z, 0, 10, delta);
      }

      // Cloche lift and fade upon 5/5 unlock
      const targetCloche = unlocked ? 1 : 0;
      clocheProgress = THREE.MathUtils.damp(clocheProgress, targetCloche, 2.8, delta);
      clocheGroup.position.y = 0.155 + clocheProgress * 0.85;
      const baseClocheOpacity = isSoftwareGl ? 0.24 : 0.26;
      clocheMat.opacity = baseClocheOpacity * (1 - clocheProgress);
      clocheGroup.visible = clocheProgress < 0.99;

      // Smooth breath input
      smoothBreath = THREE.MathUtils.damp(smoothBreath, breathIntensity, 14, delta);

      const flamesVisible = unlocked && lit;
      flameL.pivot.visible = flamesVisible;
      flameR.pivot.visible = flamesVisible;

      if (flamesVisible) {
        const flickerBase =
          Math.sin(elapsed * 16.5) * 0.06 +
          Math.sin(elapsed * 29.3) * 0.04 +
          Math.cos(elapsed * 11.2) * 0.03;
        const breathFlutter = smoothBreath * (Math.sin(elapsed * 52) * 0.24 + Math.cos(elapsed * 37) * 0.16);

        // Bend flame backward (-Z away from camera) & stretch tip dynamically with breath!
        const bendX = -smoothBreath * 0.95 + breathFlutter * 0.35;
        const swayZ = flickerBase * 1.1 + smoothBreath * Math.sin(elapsed * 41) * 0.38;
        const scaleY = 1.0 + flickerBase + smoothBreath * 0.45 - Math.abs(breathFlutter) * 0.22;
        const scaleXZ = Math.max(0.45, 1.0 - smoothBreath * 0.35);

        flameL.pivot.rotation.x = bendX;
        flameL.pivot.rotation.z = swayZ;
        flameL.pivot.scale.set(scaleXZ, Math.max(0.55, scaleY), scaleXZ);

        flameR.pivot.rotation.x = bendX * 1.05;
        flameR.pivot.rotation.z = -swayZ * 0.85;
        flameR.pivot.scale.set(scaleXZ, Math.max(0.55, scaleY * 0.98), scaleXZ);

        const targetLight = Math.max(0.55, 3.35 * (1 - smoothBreath * 0.56) + flickerBase * 1.6);
        lightIntensity = THREE.MathUtils.damp(lightIntensity, targetLight, 14, delta);
        candleWaxMat.emissiveIntensity = 0.24 + flickerBase * 0.4;
      } else {
        // Fade candle light out smoothly over ~0.3s on extinguish
        lightIntensity = THREE.MathUtils.damp(lightIntensity, 0, 11, delta);
        candleWaxMat.emissiveIntensity = THREE.MathUtils.damp(candleWaxMat.emissiveIntensity, 0.04, 10, delta);
      }

      candleLight.intensity = lightIntensity;
    },
  };
}
