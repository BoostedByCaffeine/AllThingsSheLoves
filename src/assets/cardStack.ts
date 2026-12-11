import * as THREE from 'three';
import { createContactShadow } from '../scene/deskStage';

export interface CardStackAsset {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  setInspecting: (inspecting: boolean) => void;
  isDealt: () => boolean;
  triggerDeal: (onComplete?: () => void) => void;
  resetDeal: () => void;
  triggerTap: () => void;
  update: (elapsed: number, delta: number) => void;
}

interface CropRegion {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function createProceduralBoxCanvas(kind: 'uno' | 'monopoly' | 'pusoy'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'uno') {
    ctx.fillStyle = '#D71F26';
    ctx.fillRect(0, 0, 512, 720);
    ctx.fillStyle = '#19191C';
    ctx.beginPath();
    ctx.ellipse(256, 340, 215, 130, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7C927';
    ctx.font = 'bold 148px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(256, 340);
    ctx.rotate(-0.24);
    ctx.fillText('UNO', 0, 0);
    ctx.restore();
  } else if (kind === 'monopoly') {
    ctx.fillStyle = '#CFEFD9';
    ctx.fillRect(0, 0, 512, 720);
    ctx.fillStyle = '#D92626';
    ctx.fillRect(46, 56, 420, 86);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MONOPOLY', 256, 100);
    ctx.fillStyle = '#1D2228';
    ctx.font = 'bold 124px sans-serif';
    ctx.fillText('DEAL', 256, 280);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('CARD GAME', 256, 372);
  } else {
    // Classic green & ivory Elkridge Club geometric playing card back
    ctx.fillStyle = '#FBF8F0';
    ctx.fillRect(0, 0, 512, 720);
    ctx.fillStyle = '#2B6E4B';
    ctx.fillRect(28, 28, 456, 664);
    ctx.fillStyle = '#F5EFE3';
    for (let y = 44; y < 676; y += 26) {
      for (let x = 44; x < 468; x += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#FBF8F0';
    ctx.strokeStyle = '#2B6E4B';
    ctx.lineWidth = 8;
    for (const cy of [210, 510]) {
      ctx.beginPath();
      ctx.arc(256, cy, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  return canvas;
}

function createBoxFaceTexture(
  kind: 'uno' | 'monopoly' | 'pusoy',
  attachedSrc: string,
  overrideSrc: string,
  crop: CropRegion,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = createProceduralBoxCanvas(kind);
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const paintFromImage = (img: HTMLImageElement, useCrop: boolean) => {
    if (img.naturalWidth <= 0) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (useCrop) {
      ctx.drawImage(
        img,
        img.naturalWidth * crop.sx,
        img.naturalHeight * crop.sy,
        img.naturalWidth * crop.sw,
        img.naturalHeight * crop.sh,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    } else {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    tex.needsUpdate = true;
  };

  // Load attached real game box art first, and still allow drop-in public/images/box-*.jpg override
  const attachedImg = new Image();
  attachedImg.onload = () => paintFromImage(attachedImg, true);
  attachedImg.src = attachedSrc;

  const overrideImg = new Image();
  overrideImg.onload = () => paintFromImage(overrideImg, false);
  overrideImg.onerror = () => {
    // Keep attached artwork cleanly
  };
  overrideImg.src = overrideSrc;

  return tex;
}

function createLooseCardTexture(
  rank: string,
  suit: 'spade' | 'diamond' | 'heart' | 'uno',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  if (suit === 'uno') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = '#D72323';
    ctx.fillRect(14, 14, 228, 332);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(128, 180, 92, 134, 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D72323';
    ctx.font = 'bold 112px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rank, 128, 182);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(rank, 40, 48);
  } else {
    ctx.fillStyle = '#FCF9F2';
    ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = '#DDD2C2';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 352);

    const isRed = suit === 'diamond' || suit === 'heart';
    const ink = isRed ? '#C62828' : '#1E1D22';
    const symbol = suit === 'spade' ? '♠' : suit === 'diamond' ? '♦' : '♥';

    ctx.fillStyle = ink;
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(rank, 22, 54);
    ctx.font = '40px Georgia, serif';
    ctx.fillText(symbol, 22, 94);

    ctx.font = '120px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 128, 184);

    ctx.save();
    ctx.translate(256, 360);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(rank, 22, 54);
    ctx.font = '40px Georgia, serif';
    ctx.fillText(symbol, 22, 94);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCardStack(maxAnisotropy: number, isSoftwareGl: boolean): CardStackAsset {
  const group = new THREE.Group();
  group.position.set(1.08, 0, -0.92);
  group.rotation.y = -0.32;

  group.add(createContactShadow(0.36, 0.34, 0.44));

  const stackRoot = new THREE.Group();
  group.add(stackRoot);

  // 1) Four loose playing cards tucked beneath the stack (fan out gracefully when dealt!)
  const cardW = 0.21;
  const cardH = 0.005;
  const cardD = 0.3;
  const cardGeo = new THREE.BoxGeometry(cardW, cardH, cardD);
  const cardEdgeMat = new THREE.MeshStandardMaterial({ color: '#F3ECE0', roughness: 0.72 });

  const looseCardSpecs: Array<{
    rank: string;
    suit: 'spade' | 'diamond' | 'heart' | 'uno';
    restPos: [number, number, number];
    restRotY: number;
    fanPos: [number, number, number];
    fanRotY: number;
  }> = [
    {
      rank: '2',
      suit: 'spade', // Pusoy Dos trump 2♠
      restPos: [-0.04, 0.004, 0.04],
      restRotY: 0.16,
      fanPos: [-0.27, 0.006, 0.24],
      fanRotY: 0.62,
    },
    {
      rank: 'K',
      suit: 'diamond', // King of Diamonds (matching attached Pusoy Dos deck!)
      restPos: [0.02, 0.009, 0.05],
      restRotY: -0.08,
      fanPos: [-0.09, 0.011, 0.3],
      fanRotY: 0.22,
    },
    {
      rank: 'A',
      suit: 'heart',
      restPos: [0.05, 0.014, 0.03],
      restRotY: -0.22,
      fanPos: [0.1, 0.016, 0.29],
      fanRotY: -0.18,
    },
    {
      rank: '+4',
      suit: 'uno',
      restPos: [0.06, 0.019, -0.01],
      restRotY: -0.34,
      fanPos: [0.28, 0.021, 0.21],
      fanRotY: -0.54,
    },
  ];

  const looseCards: Array<{
    mesh: THREE.Mesh;
    spec: (typeof looseCardSpecs)[number];
  }> = [];

  for (const spec of looseCardSpecs) {
    const faceTex = createLooseCardTexture(spec.rank, spec.suit, maxAnisotropy);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.36,
      metalness: 0.02,
    });
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      faceMat,
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
    ]);
    cardMesh.position.set(...spec.restPos);
    cardMesh.rotation.y = spec.restRotY;
    cardMesh.castShadow = true;
    cardMesh.receiveShadow = true;
    stackRoot.add(cardMesh);
    looseCards.push({ mesh: cardMesh, spec });
  }

  // 2) Deck 1 (Bottom of stack): Classic Pusoy Dos Elkridge Club Playing Cards in clear plastic case
  const deckW = 0.27;
  const deckD = 0.37;
  const pusoyH = 0.068;

  const pusoyTopTex = createBoxFaceTexture(
    'pusoy',
    '/assets/aistudio/image_ff0594fb.png',
    '/images/box-pusoy.jpg',
    { sx: 0.34, sy: 0.11, sw: 0.45, sh: 0.52 },
    maxAnisotropy,
  );
  const pusoyTopMat = new THREE.MeshStandardMaterial({
    map: pusoyTopTex,
    roughness: 0.32,
    metalness: 0.04,
  });
  const pusoySideMat = new THREE.MeshStandardMaterial({
    color: '#EDE7DB',
    roughness: 0.42,
    metalness: 0.02,
  });
  const pusoyDeck = new THREE.Mesh(new THREE.BoxGeometry(deckW, pusoyH, deckD), [
    pusoySideMat,
    pusoySideMat,
    pusoyTopMat,
    pusoySideMat,
    pusoySideMat,
    pusoySideMat,
  ]);
  pusoyDeck.position.set(-0.01, 0.022 + pusoyH / 2, -0.01);
  pusoyDeck.rotation.y = 0.08;
  pusoyDeck.castShadow = true;
  pusoyDeck.receiveShadow = true;
  stackRoot.add(pusoyDeck);

  // Subtle clear plastic acrylic lid around the Pusoy Dos deck (matching attached photo)
  const plasticCaseMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: isSoftwareGl ? 0.22 : 0.28,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const pusoyCase = new THREE.Mesh(
    new THREE.BoxGeometry(deckW + 0.014, pusoyH + 0.008, deckD + 0.014),
    plasticCaseMat,
  );
  pusoyCase.position.copy(pusoyDeck.position);
  pusoyCase.rotation.copy(pusoyDeck.rotation);
  pusoyCase.renderOrder = 3;
  stackRoot.add(pusoyCase);

  // 3) Deck 2 (Middle, slightly staggered): Monopoly Deal box
  const monoH = 0.068;
  const monoTopTex = createBoxFaceTexture(
    'monopoly',
    '/assets/aistudio/image_81b32861.png',
    '/images/box-monopoly.jpg',
    { sx: 0.18, sy: 0.21, sw: 0.64, sh: 0.77 },
    maxAnisotropy,
  );
  const monoTopMat = new THREE.MeshStandardMaterial({
    map: monoTopTex,
    roughness: 0.38,
    metalness: 0.02,
  });
  const monoSideMat = new THREE.MeshStandardMaterial({
    color: '#259457',
    roughness: 0.45,
    metalness: 0.02,
  });
  const monoTrimMat = new THREE.MeshStandardMaterial({
    color: '#202226',
    roughness: 0.48,
  });
  const monoBox = new THREE.Mesh(new THREE.BoxGeometry(deckW * 0.96, monoH, deckD * 0.96), [
    monoSideMat,
    monoSideMat,
    monoTopMat,
    monoSideMat,
    monoTrimMat,
    monoTrimMat,
  ]);
  monoBox.position.set(0.025, 0.022 + pusoyH + monoH / 2 + 0.002, -0.025);
  monoBox.rotation.y = -0.16;
  monoBox.castShadow = true;
  monoBox.receiveShadow = true;
  stackRoot.add(monoBox);

  // 4) Deck 3 (Top, slightly staggered): UNO box
  const unoH = 0.066;
  const unoTopTex = createBoxFaceTexture(
    'uno',
    '/assets/aistudio/image_f8417487.png',
    '/images/box-uno.jpg',
    { sx: 0.2, sy: 0.275, sw: 0.6, sh: 0.66 },
    maxAnisotropy,
  );
  const unoTopMat = new THREE.MeshStandardMaterial({
    map: unoTopTex,
    roughness: 0.34,
    metalness: 0.02,
  });
  const unoSideMat = new THREE.MeshStandardMaterial({
    color: '#CF1E25',
    roughness: 0.42,
    metalness: 0.02,
  });
  const unoBox = new THREE.Mesh(new THREE.BoxGeometry(deckW * 0.92, unoH, deckD * 0.92), [
    unoSideMat,
    unoSideMat,
    unoTopMat,
    unoSideMat,
    unoSideMat,
    unoSideMat,
  ]);
  unoBox.position.set(-0.018, 0.022 + pusoyH + monoH + unoH / 2 + 0.004, 0.008);
  unoBox.rotation.y = 0.22;
  unoBox.castShadow = true;
  unoBox.receiveShadow = true;
  stackRoot.add(unoBox);

  // Hit proxy covering the full staggered deck stack + fanned cards
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.34, 0.62),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0, 0.16, 0.05);
  group.add(hitProxy);

  let dealTarget = 0; // 0 = tucked under stack, 1 = fanned out
  let dealProgress = 0;
  let dealtFired = false;
  let pendingDealCallback: (() => void) | null = null;
  let tapTimer = 0;
  let inspecting = false;

  return {
    group,
    hitProxy,
    setInspecting(next: boolean) {
      inspecting = next;
    },
    isDealt() {
      return dealTarget >= 1;
    },
    triggerDeal(onComplete?: () => void) {
      dealTarget = 1;
      dealtFired = false;
      pendingDealCallback = onComplete ?? null;
      tapTimer = 0.55;
    },
    resetDeal() {
      dealTarget = 0;
      dealProgress = 0;
      dealtFired = false;
      pendingDealCallback = null;
      for (const { mesh, spec } of looseCards) {
        mesh.position.set(...spec.restPos);
        mesh.rotation.y = spec.restRotY;
      }
    },
    triggerTap() {
      tapTimer = 0.6;
    },
    update(elapsed: number, delta: number) {
      if (tapTimer > 0) {
        tapTimer = Math.max(0, tapTimer - delta);
        const t = 1 - tapTimer / 0.6;
        // Playful subtle lift of the top UNO box
        unoBox.position.y = 0.022 + pusoyH + monoH + unoH / 2 + 0.004 + Math.sin(t * Math.PI) * 0.028;
      } else {
        const baseY = 0.022 + pusoyH + monoH + unoH / 2 + 0.004;
        const gentleHover = inspecting && dealTarget === 0 ? Math.sin(elapsed * 2.6) * 0.005 : 0;
        unoBox.position.y = THREE.MathUtils.damp(unoBox.position.y, baseY + gentleHover, 8, delta);
      }

      // Smoothly fan out the 4 loose playing cards from beneath the stack
      if (Math.abs(dealProgress - dealTarget) > 0.001) {
        dealProgress = THREE.MathUtils.damp(dealProgress, dealTarget, 5.4, delta);
        if (dealTarget === 1 && dealProgress > 0.94 && !dealtFired) {
          dealtFired = true;
          const cb = pendingDealCallback;
          pendingDealCallback = null;
          cb?.();
        }
      }

      for (let i = 0; i < looseCards.length; i++) {
        const { mesh, spec } = looseCards[i];
        // Slight per-card staggered delay for organic dealing motion
        const staggerStart = i * 0.08;
        const localT = THREE.MathUtils.clamp((dealProgress - staggerStart) / (1 - staggerStart), 0, 1);
        const eased = 1 - Math.pow(1 - localT, 3);
        mesh.position.set(
          THREE.MathUtils.lerp(spec.restPos[0], spec.fanPos[0], eased),
          THREE.MathUtils.lerp(spec.restPos[1], spec.fanPos[1], eased) + Math.sin(eased * Math.PI) * 0.015,
          THREE.MathUtils.lerp(spec.restPos[2], spec.fanPos[2], eased),
        );
        mesh.rotation.y = THREE.MathUtils.lerp(spec.restRotY, spec.fanRotY, eased);
      }
    },
  };
}
