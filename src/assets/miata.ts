import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface MiataAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, delta: number, twilightFactor: number) => void;
  triggerTap: () => void;
}

export function createMiata(isSoftwareGl: boolean): MiataAsset {
  const group = new THREE.Group();
  group.position.set(1.88, 0, 0.78);
  // Nose points along -X; positive Y rotation aims the front grille & winking headlights toward front-left
  group.rotation.y = 0.52;

  // Soft contact shadow directly on desk
  group.add(createContactShadow(0.56, 0.36, 0.45));

  // Thin bevelled acrylic display plinth with walnut trim base
  const plinthBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.022, 0.54),
    new THREE.MeshStandardMaterial({ color: '#5A3E2C', roughness: 0.55, metalness: 0.08 }),
  );
  plinthBase.position.y = 0.011;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  group.add(plinthBase);

  const plinthAcrylic = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.016, 0.5),
    new THREE.MeshPhysicalMaterial({
      color: '#F6F2EC',
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    }),
  );
  plinthAcrylic.position.y = 0.03;
  plinthAcrylic.receiveShadow = true;
  group.add(plinthAcrylic);

  // Suspension body pivot so tap triggers a playful miniature bounce
  const carPivot = new THREE.Group();
  carPivot.position.y = 0.038;
  group.add(carPivot);

  // Signature 1990 Classic Red lacquer
  const redPaint = new THREE.MeshPhysicalMaterial({
    color: '#C81D25',
    roughness: 0.2,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: '#1E1D20',
    roughness: 0.72,
    metalness: 0.1,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E5E7EB',
    roughness: 0.16,
    metalness: 0.92,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#2B2422',
    roughness: 0.78,
    metalness: 0.04,
  });

  // Sculpted extruded NA Miata side profile (primary silhouette)
  const profile = new THREE.Shape();
  profile.moveTo(-0.37, 0.035);
  profile.quadraticCurveTo(-0.39, 0.095, -0.32, 0.122); // Rounded front bumper + nose
  profile.lineTo(-0.14, 0.135); // Hood line
  profile.lineTo(-0.08, 0.145); // Cowl
  profile.lineTo(-0.06, 0.11); // Open cockpit dip
  profile.lineTo(0.14, 0.11);
  profile.lineTo(0.18, 0.148); // Rear deck behind seats
  profile.lineTo(0.34, 0.14); // Trunk
  profile.quadraticCurveTo(0.39, 0.12, 0.37, 0.04); // Rounded rear bumper
  profile.lineTo(-0.37, 0.035);

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -0.15);
  const bodyMesh = new THREE.Mesh(bodyGeo, redPaint);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  carPivot.add(bodyMesh);

  // Lower black chin lip & side rocker sill
  const sillMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.026, 0.33), darkTrim);
  sillMesh.position.set(0, 0.042, 0);
  carPivot.add(sillMesh);

  // Smiling front grille intake (classic NA Miata expression)
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.17), darkTrim);
  grille.position.set(-0.382, 0.068, 0);
  carPivot.add(grille);

  // Open cockpit interior floor & two bucket seats
  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.26), darkTrim);
  cabinFloor.position.set(0.04, 0.095, 0);
  carPivot.add(cabinFloor);

  for (const sz of [-0.072, 0.072]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.095, 0.095), leatherMat);
    seatBack.position.set(0.105, 0.15, sz);
    seatBack.rotation.z = -0.22;
    carPivot.add(seatBack);

    const headrest = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 12), leatherMat);
    headrest.rotation.x = Math.PI / 2;
    headrest.position.set(0.12, 0.205, sz);
    carPivot.add(headrest);
  }

  // Dashboard + steering wheel
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.26), leatherMat);
  dash.position.set(-0.07, 0.132, 0);
  carPivot.add(dash);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 18), darkTrim);
  steeringWheel.position.set(-0.02, 0.155, -0.068);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.25;
  carPivot.add(steeringWheel);

  // Raked windshield frame & glass
  const windshieldGroup = new THREE.Group();
  windshieldGroup.position.set(-0.088, 0.155, 0);
  windshieldGroup.rotation.z = -0.52;
  carPivot.add(windshieldGroup);

  const glassPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.11, 0.29),
    new THREE.MeshPhysicalMaterial({
      color: '#DDF0FA',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.48,
      clearcoat: 1.0,
    }),
  );
  glassPane.position.y = 0.055;
  windshieldGroup.add(glassPane);

  const pillarGeo = new THREE.BoxGeometry(0.016, 0.122, 0.016);
  const leftPillar = new THREE.Mesh(pillarGeo, darkTrim);
  leftPillar.position.set(0, 0.058, 0.15);
  const rightPillar = new THREE.Mesh(pillarGeo, darkTrim);
  rightPillar.position.set(0, 0.058, -0.15);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.316), darkTrim);
  topBar.position.set(0, 0.116, 0);
  windshieldGroup.add(leftPillar, rightPillar, topBar);

  // Side mirrors
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), redPaint);
    mirror.scale.set(0.85, 0.72, 1.25);
    mirror.position.set(-0.09, 0.165, side * 0.182);
    carPivot.add(mirror);
  }

  // Rear taillights + tiny exhaust tip
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#9F1118',
    emissive: '#FF2A2A',
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  for (const tz of [-0.105, 0.105]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.028, 0.075), tailLightMat);
    tail.position.set(0.386, 0.11, tz);
    carPivot.add(tail);
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 10), chromeMat);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(0.38, 0.042, 0.1);
  carPivot.add(exhaust);

  // Four wheels with rubber tires + metallic silver alloy rims
  const tireGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.052, 22);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.056, 16);
  rimGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.062, 10);
  hubGeo.rotateX(Math.PI / 2);

  const tireMat = new THREE.MeshStandardMaterial({ color: '#222124', roughness: 0.86, metalness: 0.05 });

  const wheelCoords: Array<[number, number]> = [
    [-0.225, 0.162],
    [-0.225, -0.162],
    [0.215, 0.162],
    [0.215, -0.162],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, 0.068, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, darkTrim);
    wheel.add(tire, rim, hub);
    carPivot.add(wheel);
  }

  // Two hinged pop-up headlight housings (completely OFF in Daylight; soft downward desktop SpotLight pools in Twilight)
  const lampLensMatL = new THREE.MeshStandardMaterial({
    color: '#F4F1EA',
    emissive: '#FFE4A8',
    emissiveIntensity: 0,
    roughness: 0.16,
  });
  const lampLensMatR = lampLensMatL.clone();

  const buildHeadlight = (zPos: number, lensMat: THREE.MeshStandardMaterial) => {
    const hinge = new THREE.Group();
    hinge.position.set(-0.245, 0.132, zPos);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.082), redPaint);
    pod.position.set(-0.032, 0.012, 0);
    pod.castShadow = true;
    hinge.add(pod);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.044, 0.072), darkTrim);
    bezel.position.set(-0.074, 0.01, 0);
    hinge.add(bezel);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16), lensMat);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(-0.077, 0.01, 0);
    hinge.add(lens);

    // Soft downward SpotLight illuminating a cozy warm pool on the oak tabletop ahead of the bumper
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(-0.78, -0.02, zPos * 1.15);
    carPivot.add(spotTarget);

    const spot = new THREE.SpotLight('#FFE3AE', 0, 1.65, Math.PI / 4.2, 0.9, 1.8);
    spot.position.set(-0.34, 0.19, zPos);
    spot.target = spotTarget;
    carPivot.add(spot);

    carPivot.add(hinge);
    return { hinge, lensMat, spot };
  };

  const leftLamp = buildHeadlight(0.098, lampLensMatL);
  const rightLamp = buildHeadlight(-0.098, lampLensMatR);

  // Invisible raycast proxy for snappy clicking
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.42, 0.64),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.21;
  group.add(hitProxy);

  // Animation state
  let winkTimer = 0;
  let bounceTimer = 0;
  let leftPop = 0;
  let rightPop = 0;

  // Closed angle rotates pod down flush into hood; open pops up!
  const CLOSED_ANGLE = 0.04;
  const OPEN_ANGLE = -0.68;

  return {
    group,
    hitProxy,
    triggerTap() {
      winkTimer = 1.25;
      bounceTimer = 0.55;
    },
    update(_elapsed: number, delta: number, twilightFactor: number) {
      const baseOpen = twilightFactor > 0.25 ? 1 : 0;
      let targetLeft = baseOpen;
      let targetRight = baseOpen;

      if (winkTimer > 0) {
        winkTimer = Math.max(0, winkTimer - delta);
        // Playful single-eye Miata wink!
        if (baseOpen === 0) {
          targetLeft = winkTimer > 0.22 ? 1 : 0;
          targetRight = 0;
        } else {
          targetLeft = winkTimer > 0.35 && winkTimer < 1.05 ? 0 : 1;
          targetRight = 1;
        }
      }

      const popSpeed = isSoftwareGl ? 14 : 11;
      leftPop = THREE.MathUtils.damp(leftPop, targetLeft, popSpeed, delta);
      rightPop = THREE.MathUtils.damp(rightPop, targetRight, popSpeed, delta);

      leftLamp.hinge.rotation.z = THREE.MathUtils.lerp(CLOSED_ANGLE, OPEN_ANGLE, leftPop);
      rightLamp.hinge.rotation.z = THREE.MathUtils.lerp(CLOSED_ANGLE, OPEN_ANGLE, rightPop);

      // Suspension bounce on tap
      if (bounceTimer > 0) {
        bounceTimer = Math.max(0, bounceTimer - delta);
        const phase = (0.55 - bounceTimer) / 0.55;
        const bounce = Math.sin(phase * Math.PI * 3) * Math.exp(-phase * 4.5) * 0.018;
        carPivot.position.y = 0.038 + Math.max(0, bounce);
        carPivot.rotation.z = Math.sin(phase * Math.PI * 2) * Math.exp(-phase * 4.0) * 0.035;
      } else {
        carPivot.position.y = THREE.MathUtils.damp(carPivot.position.y, 0.038, 10, delta);
        carPivot.rotation.z = THREE.MathUtils.damp(carPivot.rotation.z, 0, 10, delta);
      }

      // Completely OFF in Daylight (unless actively winking); warm downward tabletop SpotLight pools in Twilight
      const winkActive = winkTimer > 0.15 ? 1 : 0;
      const lightEnable = Math.max(twilightFactor, winkActive * 0.65);

      lampLensMatL.emissiveIntensity = leftPop * lightEnable * 1.65;
      lampLensMatR.emissiveIntensity = rightPop * lightEnable * 1.65;
      tailLightMat.emissiveIntensity = twilightFactor * 1.25;

      leftLamp.spot.intensity = leftPop * lightEnable * 1.45;
      rightLamp.spot.intensity = rightPop * lightEnable * 1.45;
    },
  };
}
