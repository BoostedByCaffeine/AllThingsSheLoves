import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';
import { createPlaceholderCanvas } from '../utils/placeholderGen';

export interface PhotoFrameAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, delta: number) => void;
  triggerTap: () => void;
}

export function createPhotoFrame(maxAnisotropy: number): PhotoFrameAsset {
  const group = new THREE.Group();
  group.position.set(0.0, 0, -1.18);

  group.add(createContactShadow(0.36, 0.22, 0.44));

  // Tilt pivot anchored cleanly at bottom edge
  const tiltPivot = new THREE.Group();
  const BASE_TILT = -0.175; // ~10 degrees tilted back
  tiltPivot.rotation.x = BASE_TILT;
  group.add(tiltPivot);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#6E4B35',
    roughness: 0.54,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#CAA66B',
    roughness: 0.26,
    metalness: 0.88,
  });
  const matBoardMat = new THREE.MeshStandardMaterial({
    color: '#FBF7F1',
    roughness: 0.9,
    metalness: 0.0,
  });

  const frameW = 0.58;
  const frameH = 0.72;
  const border = 0.044;
  const depth = 0.038;

  // Center frame vertically above bottom pivot (y = 0)
  const frameCenterY = frameH / 2 + 0.012;

  // Four mitered walnut rails
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(frameW, border, depth), walnutMat);
  topRail.position.set(0, frameCenterY + frameH / 2 - border / 2, 0);
  topRail.castShadow = true;
  topRail.receiveShadow = true;

  const bottomRail = topRail.clone();
  bottomRail.position.y = frameCenterY - frameH / 2 + border / 2;

  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(border, frameH - border * 2, depth), walnutMat);
  leftRail.position.set(-frameW / 2 + border / 2, frameCenterY, 0);
  leftRail.castShadow = true;

  const rightRail = leftRail.clone();
  rightRail.position.x = frameW / 2 - border / 2;

  tiltPivot.add(topRail, bottomRail, leftRail, rightRail);

  // Subtle brushed-brass inner accent fillet
  const innerW = frameW - border * 2;
  const innerH = frameH - border * 2;
  const brassT = 0.01;
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(innerW, brassT, 0.022), brassMat);
  bTop.position.set(0, frameCenterY + innerH / 2 - brassT / 2, 0.008);
  const bBot = bTop.clone();
  bBot.position.y = frameCenterY - innerH / 2 + brassT / 2;
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(brassT, innerH, 0.022), brassMat);
  bLeft.position.set(-innerW / 2 + brassT / 2, frameCenterY, 0.008);
  const bRight = bLeft.clone();
  bRight.position.x = innerW / 2 - brassT / 2;
  tiltPivot.add(bTop, bBot, bLeft, bRight);

  // Recessed archival mat board + solid backing
  const backing = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.01, innerH + 0.01, 0.016), walnutMat);
  backing.position.set(0, frameCenterY, -0.012);
  backing.castShadow = true;
  tiltPivot.add(backing);

  const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(innerW - 0.015, innerH - 0.015), matBoardMat);
  matBoard.position.set(0, frameCenterY, 0.001);
  tiltPivot.add(matBoard);

  // Photo plane initialized immediately with custom-drawn "Us" canvas artwork
  const placeholderCanvas = createPlaceholderCanvas('photo', false);
  const placeholderTex = new THREE.CanvasTexture(placeholderCanvas);
  placeholderTex.colorSpace = THREE.SRGBColorSpace;
  placeholderTex.anisotropy = maxAnisotropy;

  const photoMat = new THREE.MeshStandardMaterial({
    map: placeholderTex,
    roughness: 0.35,
    metalness: 0.02,
  });

  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(innerW - 0.085, innerH - 0.105), photoMat);
  photoPlane.position.set(0, frameCenterY + 0.008, 0.005);
  tiltPivot.add(photoPlane);

  // Upgrade to the real attached "Us" photo cropped cleanly inside its scanned Polaroid border
  const imgProbe = new Image();
  imgProbe.onload = () => {
    if (imgProbe.naturalWidth > 0) {
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = 512;
      cropCanvas.height = 640;
      const cctx = cropCanvas.getContext('2d');
      if (cctx) {
        const sx = imgProbe.naturalWidth * 0.135;
        const sy = imgProbe.naturalHeight * 0.125;
        const sw = imgProbe.naturalWidth * 0.74;
        const sh = imgProbe.naturalHeight * 0.66;
        cctx.drawImage(imgProbe, sx, sy, sw, sh, 0, 0, cropCanvas.width, cropCanvas.height);
        const realTex = new THREE.CanvasTexture(cropCanvas);
        realTex.colorSpace = THREE.SRGBColorSpace;
        realTex.anisotropy = maxAnisotropy;
        realTex.needsUpdate = true;
        photoMat.map = realTex;
        photoMat.needsUpdate = true;
      }
    }
  };
  imgProbe.onerror = () => {
    // Gracefully retain the warm custom-drawn canvas texture
  };
  imgProbe.src = '/assets/aistudio/image_ea3be78b.png';

  // Subtle low-glare protective glass pane
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW - 0.012, innerH - 0.012),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.14,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  );
  glassPane.position.set(0, frameCenterY, 0.014);
  glassPane.renderOrder = 2;
  tiltPivot.add(glassPane);

  // Hinged walnut easel kickstand mounted cleanly BEHIND the solid backing (zero clipping through photo plane)
  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.016), walnutMat);
  easel.position.set(0, 0.175, -0.115);
  easel.rotation.x = 0.45;
  easel.castShadow = true;
  tiltPivot.add(easel);

  // Hit proxy
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.82, 0.36),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0, 0.4, -0.02);
  group.add(hitProxy);

  let tapTimer = 0;

  return {
    group,
    hitProxy,
    triggerTap() {
      tapTimer = 0.9;
    },
    update(_elapsed: number, delta: number) {
      if (tapTimer > 0) {
        tapTimer = Math.max(0, tapTimer - delta);
        const t = 1 - tapTimer / 0.9;
        // Gentle appreciative forward tilt toward camera
        const tiltBoost = Math.sin(t * Math.PI) * 0.14;
        tiltPivot.rotation.x = BASE_TILT + tiltBoost;
      } else {
        tiltPivot.rotation.x = THREE.MathUtils.damp(tiltPivot.rotation.x, BASE_TILT, 8, delta);
      }
    },
  };
}
