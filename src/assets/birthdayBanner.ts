import * as THREE from 'three';

export interface BirthdayBannerAsset {
  group: THREE.Group;
  reveal: () => void;
  retract: () => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

/**
 * Draws a crisp warm-ivory triangular pennant flag onto a transparent 384x480 canvas
 * with a warm tan border and thick, high-contrast dark espresso serif lettering (#140E0C).
 */
function createPennantTexture(label: string, isStar: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 384;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Outer triangular pennant silhouette with crisp anti-aliased inset
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(w - 14, 10);
  ctx.lineTo(w / 2, h - 14);
  ctx.closePath();

  // Luminous warm ivory linen fill (#FFF9EE) so flags pop clearly against Twilight sky
  ctx.fillStyle = '#FFF9EE';
  ctx.fill();

  // Subtle linen weave & soft top twine hem clipped inside triangle
  ctx.save();
  ctx.clip();
  for (let y = 0; y < h; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(138, 114, 92, 0.04)' : 'rgba(255, 253, 248, 0.18)';
    ctx.fillRect(0, y, w, 3);
  }
  const hemGrad = ctx.createLinearGradient(0, 10, 0, 44);
  hemGrad.addColorStop(0, 'rgba(155, 130, 102, 0.22)');
  hemGrad.addColorStop(1, 'rgba(155, 130, 102, 0)');
  ctx.fillStyle = hemGrad;
  ctx.fillRect(0, 10, w, 34);
  ctx.restore();

  // Crisp warm tan border (#D2BEA3)
  ctx.strokeStyle = '#D2BEA3';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Delicate inner stitch accent
  ctx.beginPath();
  ctx.moveTo(32, 24);
  ctx.lineTo(w - 32, 24);
  ctx.lineTo(w / 2, h - 40);
  ctx.closePath();
  ctx.strokeStyle = isStar ? 'rgba(198, 146, 56, 0.55)' : 'rgba(166, 142, 116, 0.36)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  if (isStar) {
    // Bold warm gold 5-point accent star centered in upper-middle triangle
    const cx = w / 2;
    const cy = 176;
    const outerR = 76;
    const innerR = 32;
    ctx.fillStyle = '#D89C34';
    ctx.strokeStyle = '#8F6018';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Thick, unmistakable high-contrast dark espresso serif letter (#140E0C) using pre-installed Georgia
    ctx.font = '700 218px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#140E0C';
    ctx.fillStyle = '#140E0C';
    ctx.strokeText(label, w / 2, 182);
    ctx.fillText(label, w / 2, 182);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createBulbGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 242, 200, 0.95)');
  grad.addColorStop(0.28, 'rgba(255, 210, 126, 0.45)');
  grad.addColorStop(0.65, 'rgba(255, 188, 96, 0.1)');
  grad.addColorStop(1, 'rgba(255, 188, 96, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PennantEntry {
  pivot: THREE.Group;
  phase: number;
}

interface FairyBulbEntry {
  mat: THREE.MeshStandardMaterial;
  sprite: THREE.Sprite;
  phase: number;
  baseScale: number;
}

export function createBirthdayBanner(maxAnisotropy: number, isSoftwareGl: boolean): BirthdayBannerAsset {
  const group = new THREE.Group();
  // Positioned clearly behind and above the rear desk edge for strong mobile & desktop readability
  group.position.set(0, 2.95, -1.78);
  group.visible = false;

  const swayRoot = new THREE.Group();
  group.add(swayRoot);

  const twineMat = new THREE.MeshStandardMaterial({
    color: '#C29D72',
    roughness: 0.9,
    metalness: 0.0,
    emissive: '#6E5236',
    emissiveIntensity: 0.25,
  });
  const bulbGlowTex = createBulbGlowTexture();

  const pennants: PennantEntry[] = [];
  const bulbs: FairyBulbEntry[] = [];
  const textures: THREE.Texture[] = [bulbGlowTex];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [twineMat];

  // Helper to construct one draped catenary twine row with luminous PlaneGeometry flags + warm fairy bulbs
  const buildGarlandRow = (opts: {
    spanX: number;
    endY: number;
    sag: number;
    zOffset: number;
    items: Array<{ char: string; isStar?: boolean; t: number }>;
    pennantW: number;
    pennantH: number;
    bulbTs: number[];
    phaseOffset: number;
  }) => {
    const curvePts: THREE.Vector3[] = [];
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = THREE.MathUtils.lerp(-opts.spanX, opts.spanX, u);
      const norm = u * 2 - 1;
      const y = opts.endY - opts.sag * (1 - norm * norm);
      curvePts.push(new THREE.Vector3(x, y, opts.zOffset));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const twineGeo = new THREE.TubeGeometry(curve, 44, 0.012, 8, false);
    geometries.push(twineGeo);
    const twineMesh = new THREE.Mesh(twineGeo, twineMat);
    twineMesh.castShadow = !isSoftwareGl;
    swayRoot.add(twineMesh);

    // Clean PlaneGeometry anchored so top edge sits right on the twine (y = 0 -> -pennantH)
    const flagGeo = new THREE.PlaneGeometry(opts.pennantW, opts.pennantH);
    flagGeo.translate(0, -opts.pennantH / 2, 0);
    geometries.push(flagGeo);

    for (let idx = 0; idx < opts.items.length; idx++) {
      const item = opts.items[idx];
      const pt = curve.getPointAt(item.t);
      const tan = curve.getTangentAt(item.t);
      const tiltZ = Math.atan2(tan.y, tan.x);

      const pivot = new THREE.Group();
      pivot.position.copy(pt);
      pivot.rotation.z = tiltZ;

      const tex = createPennantTexture(item.char, Boolean(item.isStar), maxAnisotropy);
      textures.push(tex);
      // emissiveMap brightens the cream linen (#FFF9EE) in Twilight while keeping dark espresso letters (#140E0C) pitch-dark
      const flagMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.85,
        metalness: 0.0,
        emissive: new THREE.Color('#FFF4DE'),
        emissiveMap: tex,
        emissiveIntensity: 0.68,
      });
      materials.push(flagMat);

      const flagMesh = new THREE.Mesh(flagGeo, flagMat);
      flagMesh.position.z = 0.01;
      pivot.add(flagMesh);

      swayRoot.add(pivot);
      pennants.push({ pivot, phase: opts.phaseOffset + idx * 0.45 });
    }

    // String delicate warm amber fairy light bulbs slightly ABOVE the twine between flags so they never wash out letters
    const bulbGeo = new THREE.SphereGeometry(0.017, 10, 8);
    geometries.push(bulbGeo);
    for (let b = 0; b < opts.bulbTs.length; b++) {
      const u = opts.bulbTs[b];
      const pt = curve.getPointAt(u);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#FFF4D4',
        emissive: '#FFE0A0',
        emissiveIntensity: 0,
        roughness: 0.2,
      });
      materials.push(bulbMat);

      const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
      bulbMesh.position.set(pt.x, pt.y + 0.026, pt.z + 0.014);
      swayRoot.add(bulbMesh);

      const spriteMat = new THREE.SpriteMaterial({
        map: bulbGlowTex,
        color: '#FFE0A0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      materials.push(spriteMat);

      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(bulbMesh.position);
      const baseScale = 0.115 + (b % 3) * 0.018;
      sprite.scale.set(baseScale, baseScale, 1);
      swayRoot.add(sprite);

      bulbs.push({
        mat: bulbMat,
        sprite,
        phase: opts.phaseOffset + b * 0.92,
        baseScale,
      });
    }
  };

  // Row 1: "HAPPY BIRTHDAY" — bold, clearly spaced cream pennants
  const row1Chars = ['H', 'A', 'P', 'P', 'Y', ' ', 'B', 'I', 'R', 'T', 'H', 'D', 'A', 'Y'];
  const row1Items: Array<{ char: string; t: number }> = [];
  const totalSlots1 = row1Chars.length;
  for (let i = 0; i < totalSlots1; i++) {
    const ch = row1Chars[i];
    if (ch === ' ') continue;
    const t = THREE.MathUtils.lerp(0.075, 0.925, i / (totalSlots1 - 1));
    row1Items.push({ char: ch, t });
  }
  // Place fairy bulbs gently between flag slots along the top twine
  const row1BulbTs: number[] = [];
  for (let i = 0; i <= totalSlots1; i++) {
    const u = THREE.MathUtils.lerp(0.035, 0.965, i / totalSlots1);
    row1BulbTs.push(u);
  }

  buildGarlandRow({
    spanX: 2.86,
    endY: 2.38,
    sag: 0.34,
    zOffset: 0.0,
    items: row1Items,
    pennantW: 0.365,
    pennantH: 0.455,
    bulbTs: row1BulbTs,
    phaseOffset: 0.0,
  });

  // Row 2: Centered "BEB" flanked by two crisp gold-star pennants
  const row2Defs: Array<{ char: string; isStar?: boolean }> = [
    { char: '★', isStar: true },
    { char: 'B' },
    { char: 'E' },
    { char: 'B' },
    { char: '★', isStar: true },
  ];
  const row2Items = row2Defs.map((def, i) => ({
    ...def,
    t: THREE.MathUtils.lerp(0.18, 0.82, i / (row2Defs.length - 1)),
  }));
  const row2BulbTs = [0.06, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88, 0.94];

  buildGarlandRow({
    spanX: 1.98,
    endY: 1.62,
    sag: 0.22,
    zOffset: 0.12,
    items: row2Items,
    pennantW: 0.42,
    pennantH: 0.52,
    bulbTs: row2BulbTs,
    phaseOffset: 1.8,
  });

  // Two soft low-intensity warm PointLight fills (#FFD89B) adding cozy evening ambiance over the desk
  const fairyFillLeft = new THREE.PointLight('#FFD89B', 0, 5.4, 1.6);
  fairyFillLeft.position.set(-1.18, 1.62, -1.02);
  const fairyFillRight = new THREE.PointLight('#FFD89B', 0, 5.4, 1.6);
  fairyFillRight.position.set(1.18, 1.62, -1.02);
  group.add(fairyFillLeft, fairyFillRight);

  // Animation state
  let mode: 'hidden' | 'revealing' | 'visible' | 'retracting' = 'hidden';
  let animT = 0;
  let lightIntensityFactor = 0;
  const HIDDEN_Y = 2.95;

  return {
    group,
    reveal() {
      group.visible = true;
      mode = 'revealing';
      animT = 0;
    },
    retract() {
      if (mode === 'hidden') return;
      mode = 'retracting';
    },
    update(elapsed: number, delta: number) {
      if (mode === 'hidden') return;

      if (mode === 'revealing') {
        animT = Math.min(1, animT + delta / 1.0);
        const easeOutBack = 1 + 1.35 * Math.pow(animT - 1, 3) + 0.35 * Math.pow(animT - 1, 2);
        group.position.y = THREE.MathUtils.lerp(HIDDEN_Y, 0, easeOutBack);
        lightIntensityFactor = THREE.MathUtils.smoothstep(animT, 0.15, 1.0);
        if (animT >= 1) {
          mode = 'visible';
          group.position.y = 0;
        }
      } else if (mode === 'visible') {
        group.position.y = THREE.MathUtils.damp(group.position.y, 0, 8, delta);
        lightIntensityFactor = THREE.MathUtils.damp(lightIntensityFactor, 1, 4.5, delta);
      } else if (mode === 'retracting') {
        animT = Math.max(0, animT - delta / 0.65);
        const easeIn = 1 - Math.pow(1 - animT, 2);
        group.position.y = THREE.MathUtils.lerp(HIDDEN_Y, 0, easeIn);
        lightIntensityFactor = Math.max(0, animT * animT);
        if (animT <= 0.001) {
          mode = 'hidden';
          group.visible = false;
          fairyFillLeft.intensity = 0;
          fairyFillRight.intensity = 0;
          return;
        }
      }

      // Gentle idle breeze sway on garland & individual linen pennants
      swayRoot.rotation.x = Math.sin(elapsed * 0.95) * 0.025;
      for (let i = 0; i < pennants.length; i++) {
        const p = pennants[i];
        p.pivot.rotation.x = Math.sin(elapsed * 1.65 + p.phase) * 0.065;
      }

      // Sinusoidal warm amber fairy-light twinkle
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        const twinkle = 0.62 + 0.38 * Math.sin(elapsed * 2.6 + b.phase);
        const eff = twinkle * lightIntensityFactor;
        b.mat.emissiveIntensity = eff * 2.4;
        (b.sprite.material as THREE.SpriteMaterial).opacity = eff * 0.88;
        const sc = b.baseScale * (0.86 + twinkle * 0.24);
        b.sprite.scale.set(sc, sc, 1);
      }

      const ambientBreath = 0.88 + 0.12 * Math.sin(elapsed * 1.9);
      fairyFillLeft.intensity = 0.88 * lightIntensityFactor * ambientBreath;
      fairyFillRight.intensity = 0.88 * lightIntensityFactor * ambientBreath;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
