import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface ChampyAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, delta: number) => void;
  triggerTap: () => void;
}

export function createChampy(isSoftwareGl: boolean): ChampyAsset {
  const group = new THREE.Group();
  group.position.set(2.02, 0, -0.78);
  group.rotation.y = -0.58;

  group.add(createContactShadow(0.36, 0.34, 0.48));

  // Soft cream tufted cushion
  const cushionMat = new THREE.MeshStandardMaterial({
    color: '#F3E9DC',
    roughness: 0.92,
    metalness: 0.0,
  });
  const cushionGeo = new THREE.CylinderGeometry(0.31, 0.33, 0.085, 28);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.scale.set(1.06, 1.0, 0.94);
  cushion.position.y = 0.042;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  group.add(cushion);

  // Subtle piping ring around cushion edge
  const piping = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.012, 8, 28),
    new THREE.MeshStandardMaterial({ color: '#E2D4C3', roughness: 0.88 }),
  );
  piping.rotation.x = Math.PI / 2;
  piping.scale.set(1.06, 0.94, 1);
  piping.position.y = 0.072;
  group.add(piping);

  // Champy root seated on cushion
  const catRoot = new THREE.Group();
  catRoot.position.y = 0.08;
  group.add(catRoot);

  // Soft charcoal fur (#23232A) so warm rim light defines Champy's ears and silhouette clearly in Twilight
  const furMat = new THREE.MeshStandardMaterial({
    color: '#23232A',
    roughness: 0.68,
    metalness: 0.04,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: '#3B2F34',
    roughness: 0.8,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: '#E698A7',
    roughness: 0.45,
  });

  // Seated torso (breathes gently)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.145, -0.02);
  catRoot.add(chestGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), furMat);
  torso.scale.set(0.95, 1.18, 1.02);
  torso.castShadow = true;
  torso.receiveShadow = true;
  chestGroup.add(torso);

  // Curled haunches
  const haunchL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), furMat);
  haunchL.scale.set(0.85, 0.95, 1.15);
  haunchL.position.set(-0.105, -0.06, -0.03);
  haunchL.castShadow = true;
  const haunchR = haunchL.clone();
  haunchR.position.x = 0.105;
  chestGroup.add(haunchL, haunchR);

  // Tucked front paws
  const pawGeo = new THREE.SphereGeometry(0.044, 14, 12);
  const pawL = new THREE.Mesh(pawGeo, furMat);
  pawL.scale.set(0.95, 0.62, 1.35);
  pawL.position.set(-0.062, 0.028, 0.145);
  pawL.castShadow = true;
  const pawR = pawL.clone();
  pawR.position.x = 0.062;
  catRoot.add(pawL, pawR);

  // Glossy translucent JELLY BLUE COLLAR (#4BB8F0) + tiny silver bell
  const collarMat = new THREE.MeshPhysicalMaterial({
    color: '#4BB8F0',
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.45,
    thickness: 0.25,
    ior: 1.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.84 : 1.0,
  });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.021, 14, 28), collarMat);
  collar.rotation.x = Math.PI / 2 + 0.16;
  collar.position.set(0, 0.285, 0.02);
  collar.castShadow = true;
  catRoot.add(collar);

  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#E3E9EE', roughness: 0.16, metalness: 0.94 }),
  );
  bell.position.set(0, 0.255, 0.138);
  bell.castShadow = true;
  catRoot.add(bell);

  // Expressive head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.39, 0.045);
  catRoot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.128, 22, 18), furMat);
  head.scale.set(1.06, 0.95, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Soft cheeks / muzzle puff
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), furMat);
  muzzle.scale.set(1.3, 0.78, 0.85);
  muzzle.position.set(0, -0.026, 0.102);
  headGroup.add(muzzle);

  // Pointed ears (pivoted so they perk on tap)
  const buildEar = (side: -1 | 1) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.082, 0.092, -0.008);
    earPivot.rotation.z = -side * 0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.105, 4), furMat);
    outer.position.y = 0.042;
    outer.rotation.y = Math.PI / 4;
    outer.castShadow = true;

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.027, 0.068, 4), innerEarMat);
    inner.position.set(0, 0.036, 0.015);
    inner.rotation.y = Math.PI / 4;

    earPivot.add(outer, inner);
    headGroup.add(earPivot);
    return earPivot;
  };
  const earL = buildEar(-1);
  const earR = buildEar(1);

  // Bright emerald green eyes (#48D158) with vertical slit pupils + catchlights
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#48D158',
    emissive: '#226E2D',
    emissiveIntensity: 0.45,
    roughness: 0.18,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0E0E12' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  const buildEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.052, 0.014, 0.108);
    eyeGroup.rotation.y = side * 0.24;

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), eyeMat);
    iris.scale.set(1.0, 1.08, 0.52);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), pupilMat);
    pupil.scale.set(0.42, 1.15, 0.45);
    pupil.position.z = 0.009;

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), glintMat);
    glint.position.set(-0.007, 0.009, 0.015);

    eyeGroup.add(iris, pupil, glint);
    headGroup.add(eyeGroup);

    // Happy squint arc (visible during tap joy!)
    const squintArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0045, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#48D158', emissive: '#349E42', emissiveIntensity: 0.4 }),
    );
    squintArc.position.set(side * 0.052, 0.008, 0.116);
    squintArc.rotation.y = side * 0.24;
    squintArc.visible = false;
    headGroup.add(squintArc);

    return { eyeGroup, squintArc };
  };

  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);

  // Cute tiny pink nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), noseMat);
  nose.scale.set(1.15, 0.82, 0.85);
  nose.position.set(0, -0.016, 0.132);
  headGroup.add(nose);

  // Curled tail with lazy tip wag
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.04, 0.055, -0.14);
  catRoot.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.14, 0.02, -0.02),
    new THREE.Vector3(0.22, 0.075, 0.09),
    new THREE.Vector3(0.18, 0.16, 0.16),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.025, 10, false), furMat);
  tail.castShadow = true;
  tailPivot.add(tail);

  // Hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.66, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.33;
  group.add(hitProxy);

  // Randomized blinking & tap happiness state
  let nextBlinkAt = 2.6;
  let blinkElapsed = 0;
  let happyTimer = 0;

  return {
    group,
    hitProxy,
    triggerTap() {
      happyTimer = 1.65;
    },
    update(elapsed: number, delta: number) {
      // Gentle breathing chest expansion
      const breath = Math.sin(elapsed * 2.15) * 0.028;
      chestGroup.scale.set(1 + breath, 1 + breath * 0.6, 1 + breath);

      // Lazy tail wag
      const tailRate = happyTimer > 0 ? 5.2 : 1.5;
      const tailAmp = happyTimer > 0 ? 0.18 : 0.08;
      tailPivot.rotation.y = Math.sin(elapsed * tailRate) * tailAmp;
      tailPivot.rotation.z = Math.cos(elapsed * tailRate * 0.7) * (tailAmp * 0.5);

      // Tap happy reaction: perked ears + joyful squint arcs + slight head tilt
      if (happyTimer > 0) {
        happyTimer = Math.max(0, happyTimer - delta);
        const joy = Math.min(1, happyTimer * 2.5);
        eyeL.eyeGroup.visible = false;
        eyeR.eyeGroup.visible = false;
        eyeL.squintArc.visible = true;
        eyeR.squintArc.visible = true;

        earL.rotation.z = THREE.MathUtils.damp(earL.rotation.z, 0.06, 12, delta);
        earR.rotation.z = THREE.MathUtils.damp(earR.rotation.z, -0.06, 12, delta);
        headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, 0.11 * joy, 9, delta);
        headGroup.position.y = THREE.MathUtils.damp(headGroup.position.y, 0.405, 10, delta);
      } else {
        eyeL.eyeGroup.visible = true;
        eyeR.eyeGroup.visible = true;
        eyeL.squintArc.visible = false;
        eyeR.squintArc.visible = false;

        earL.rotation.z = THREE.MathUtils.damp(earL.rotation.z, 0.22, 8, delta);
        earR.rotation.z = THREE.MathUtils.damp(earR.rotation.z, -0.22, 8, delta);
        headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, Math.sin(elapsed * 0.7) * 0.04, 4, delta);
        headGroup.position.y = THREE.MathUtils.damp(headGroup.position.y, 0.39, 8, delta);

        // Randomized natural blink every 3 to 5 seconds
        if (elapsed >= nextBlinkAt) {
          blinkElapsed += delta;
          const blinkDur = 0.18;
          if (blinkElapsed < blinkDur) {
            const closeAmt = Math.sin((blinkElapsed / blinkDur) * Math.PI);
            const sy = Math.max(0.08, 1 - closeAmt * 0.92);
            eyeL.eyeGroup.scale.y = sy;
            eyeR.eyeGroup.scale.y = sy;
          } else {
            eyeL.eyeGroup.scale.y = 1;
            eyeR.eyeGroup.scale.y = 1;
            blinkElapsed = 0;
            nextBlinkAt = elapsed + 3.0 + Math.random() * 2.2;
          }
        }
      }
    },
  };
}
