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

export function createBirthdayCake(isSoftwareGl: boolean): BirthdayCakeAsset {
  const group = new THREE.Group();
  group.position.set(0.0, 0, 0.55);

  group.add(createContactShadow(0.38, 0.38, 0.45));

  // Ceramic cake pedestal stand (lathed)
  const standPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.145, 0.022),
    new THREE.Vector2(0.062, 0.045),
    new THREE.Vector2(0.055, 0.115),
    new THREE.Vector2(0.28, 0.135),
    new THREE.Vector2(0.32, 0.158),
    new THREE.Vector2(0.305, 0.168),
    new THREE.Vector2(0.0, 0.162),
  ];
  const standMat = new THREE.MeshStandardMaterial({
    color: '#EFE8DC',
    roughness: 0.46,
    metalness: 0.04,
  });
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standPts, 32), standMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  group.add(stand);

  // Parchment doily sheet under cake
  const doily = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255, 0.255, 0.004, 28),
    new THREE.MeshStandardMaterial({ color: '#FCF9F3', roughness: 0.9 }),
  );
  doily.position.y = 0.165;
  group.add(doily);

  // Ivory frosted bento cake body
  const frostingMat = new THREE.MeshStandardMaterial({
    color: '#FAF3E8',
    roughness: 0.72,
    metalness: 0.0,
  });
  const cakeGeo = new THREE.CylinderGeometry(0.225, 0.23, 0.19, 32);
  const cakeBody = new THREE.Mesh(cakeGeo, frostingMat);
  cakeBody.position.y = 0.262;
  cakeBody.castShadow = true;
  cakeBody.receiveShadow = true;
  group.add(cakeBody);

  // Soft piped buttercream pearls around top and bottom edges
  const pipingMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.65 });
  const pearlGeo = new THREE.SphereGeometry(0.021, 10, 8);
  const pearlCount = 20;
  for (let i = 0; i < pearlCount; i++) {
    const a = (i / pearlCount) * Math.PI * 2;
    const topPearl = new THREE.Mesh(pearlGeo, pipingMat);
    topPearl.position.set(Math.cos(a) * 0.21, 0.358, Math.sin(a) * 0.21);
    topPearl.scale.set(1.05, 0.85, 1.05);
    group.add(topPearl);

    const botPearl = new THREE.Mesh(pearlGeo, pipingMat);
    botPearl.position.set(Math.cos(a) * 0.228, 0.178, Math.sin(a) * 0.228);
    botPearl.scale.set(0.95, 0.75, 0.95);
    group.add(botPearl);
  }

  // Delicate pastel sugar pearls dotted on top of the cake
  const sprinkleColors = ['#EABBB3', '#EAD69B', '#B8D0BE', '#B8CBE0'];
  const sprinkleGeo = new THREE.SphereGeometry(0.0085, 8, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.25;
    const r = 0.125 + (i % 2) * 0.042;
    const sp = new THREE.Mesh(
      sprinkleGeo,
      new THREE.MeshStandardMaterial({ color: sprinkleColors[i % sprinkleColors.length], roughness: 0.4 }),
    );
    sp.position.set(Math.cos(a) * r, 0.36, Math.sin(a) * r);
    group.add(sp);
  }

  // Sculpted "22" wax candles in bright warm cream/gold (#F5E6C8)
  const candleWaxMat = new THREE.MeshStandardMaterial({
    color: '#F5E6C8',
    emissive: '#E6B26B',
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.14,
  });
  const wickMat = new THREE.MeshStandardMaterial({ color: '#2B2422', roughness: 0.95 });
  const twoGeo = createDigitTwoGeometry();

  const candleGroup = new THREE.Group();
  candleGroup.position.set(0, 0.362, 0);
  group.add(candleGroup);

  const digitLeft = new THREE.Mesh(twoGeo, candleWaxMat);
  digitLeft.position.set(-0.056, 0.018, 0);
  digitLeft.castShadow = true;

  const digitRight = new THREE.Mesh(twoGeo, candleWaxMat);
  digitRight.position.set(0.056, 0.018, 0);
  digitRight.castShadow = true;

  const pickGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.025, 8);
  const pickMat = new THREE.MeshStandardMaterial({ color: '#E8D8BE', roughness: 0.8 });
  const pickL = new THREE.Mesh(pickGeo, pickMat);
  pickL.position.set(-0.056, 0.01, 0);
  const pickR = new THREE.Mesh(pickGeo, pickMat);
  pickR.position.set(0.056, 0.01, 0);

  const wickGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.022, 6);
  const wickL = new THREE.Mesh(wickGeo, wickMat);
  wickL.position.set(-0.054, 0.172, 0);
  const wickR = new THREE.Mesh(wickGeo, wickMat);
  wickR.position.set(0.058, 0.172, 0);

  candleGroup.add(digitLeft, digitRight, pickL, pickR, wickL, wickR);

  // Dual breath-reactive flames mounted directly atop the "22" wicks
  const flameL = createFlameMeshGroup();
  flameL.pivot.position.set(-0.054, 0.18, 0);
  const flameR = createFlameMeshGroup();
  flameR.pivot.position.set(0.058, 0.18, 0);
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
