import * as THREE from 'three';

type ParticleKind = 'petal' | 'heart' | 'note' | 'smoke' | 'confetti' | 'sparkle' | 'crumb';

interface ActiveParticle {
  kind: ParticleKind;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  age: number;
  maxAge: number;
  baseScale: number;
  swayPhase: number;
}

export interface ParticleSystem {
  spawnDaisyPetals: (origin: THREE.Vector3, count?: number) => void;
  spawnCatHearts: (origin: THREE.Vector3, count?: number) => void;
  spawnMusicNote: (origin: THREE.Vector3) => void;
  spawnCandleSmoke: (origin: THREE.Vector3, count?: number) => void;
  spawnConfetti: (origin: THREE.Vector3, count?: number) => void;
  spawnSparkleBurst: (origin: THREE.Vector3, count?: number) => void;
  spawnTakoyakiPuff: (origin: THREE.Vector3) => void;
  update: (delta: number) => void;
  dispose: () => void;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.025);
  s.bezierCurveTo(-0.04, 0.005, -0.042, 0.042, -0.018, 0.042);
  s.bezierCurveTo(-0.006, 0.042, 0, 0.032, 0, 0.024);
  s.bezierCurveTo(0, 0.032, 0.006, 0.042, 0.018, 0.042);
  s.bezierCurveTo(0.042, 0.042, 0.04, 0.005, 0, -0.025);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createPetalGeometry(): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.032);
  s.quadraticCurveTo(0.018, 0, 0, 0.034);
  s.quadraticCurveTo(-0.018, 0, 0, -0.032);
  return new THREE.ShapeGeometry(s, 8);
}

function createMusicNoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#E8C58E';
  ctx.strokeStyle = '#E8C58E';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';

  // Eighth note head
  ctx.beginPath();
  ctx.ellipse(48, 92, 18, 13, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Stem & graceful flag
  ctx.beginPath();
  ctx.moveTo(62, 88);
  ctx.lineTo(62, 26);
  ctx.quadraticCurveTo(96, 36, 92, 62);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSmokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(244, 240, 236, 0.65)');
  grad.addColorStop(0.55, 'rgba(232, 226, 224, 0.25)');
  grad.addColorStop(1, 'rgba(232, 226, 224, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 54);
  grad.addColorStop(0, 'rgba(255, 252, 236, 1)');
  grad.addColorStop(0.35, 'rgba(248, 218, 134, 0.7)');
  grad.addColorStop(1, 'rgba(248, 218, 134, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#FFFDF4';
  ctx.beginPath();
  ctx.moveTo(64, 10);
  ctx.quadraticCurveTo(67, 58, 118, 64);
  ctx.quadraticCurveTo(67, 70, 64, 118);
  ctx.quadraticCurveTo(61, 70, 10, 64);
  ctx.quadraticCurveTo(61, 58, 64, 10);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const CONFETTI_COLORS = ['#F3C4B8', '#EBD89E', '#B8D4C2', '#C5D5EA', '#FCF7EE', '#E4A8A4'];
const CRUMB_COLORS = ['#D99C54', '#C47E37', '#F2DFB4', '#4B7842'];

export function createParticleSystem(scene: THREE.Scene, camera: THREE.Camera): ParticleSystem {
  const group = new THREE.Group();
  scene.add(group);

  const petalGeo = createPetalGeometry();
  const heartGeo = createHeartGeometry();
  const noteGeo = new THREE.PlaneGeometry(0.14, 0.14);
  const smokeGeo = new THREE.PlaneGeometry(0.16, 0.16);
  const confettiGeo = new THREE.PlaneGeometry(0.055, 0.036);
  const sparkleGeo = new THREE.PlaneGeometry(0.11, 0.11);
  const crumbGeo = new THREE.DodecahedronGeometry(0.011, 0);

  const noteTex = createMusicNoteTexture();
  const smokeTex = createSmokeTexture();
  const sparkleTex = createSparkleTexture();

  const particles: ActiveParticle[] = [];

  const addParticle = (p: ActiveParticle) => {
    group.add(p.mesh);
    particles.push(p);
  };

  return {
    spawnDaisyPetals(origin: THREE.Vector3, count = 6) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: i % 3 === 0 ? '#FFF9E8' : '#FFFDF9',
          roughness: 0.65,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(petalGeo, mat);
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
        mesh.position.set(
          origin.x + Math.cos(angle) * 0.16,
          origin.y + 0.56 + Math.random() * 0.14,
          origin.z + Math.sin(angle) * 0.16,
        );
        mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        addParticle({
          kind: 'petal',
          mesh,
          vx: Math.cos(angle) * (0.28 + Math.random() * 0.25),
          vy: 0.22 + Math.random() * 0.22,
          vz: Math.sin(angle) * (0.28 + Math.random() * 0.25),
          rx: (Math.random() - 0.5) * 4,
          ry: (Math.random() - 0.5) * 4,
          rz: (Math.random() - 0.5) * 4,
          age: 0,
          maxAge: 2.3 + Math.random() * 0.7,
          baseScale: 0.9 + Math.random() * 0.35,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    },

    spawnCatHearts(origin: THREE.Vector3, count = 3) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: i === 1 ? '#E68B96' : '#D96D7C',
          roughness: 0.4,
          emissive: '#59202B',
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(heartGeo, mat);
        mesh.position.set(
          origin.x + (i - 1) * 0.12 + (Math.random() - 0.5) * 0.04,
          origin.y + 0.52 + i * 0.06,
          origin.z + (Math.random() - 0.5) * 0.08,
        );
        addParticle({
          kind: 'heart',
          mesh,
          vx: (i - 1) * 0.08,
          vy: 0.36 + Math.random() * 0.12,
          vz: (Math.random() - 0.5) * 0.06,
          rx: 0,
          ry: 1.6 + Math.random(),
          rz: 0,
          age: -i * 0.12,
          maxAge: 1.85,
          baseScale: 0.95 + Math.random() * 0.25,
          swayPhase: i * 1.4,
        });
      }
    },

    spawnMusicNote(origin: THREE.Vector3) {
      const mat = new THREE.MeshBasicMaterial({
        map: noteTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(noteGeo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.24,
        origin.y + 0.28,
        origin.z + (Math.random() - 0.5) * 0.24,
      );
      addParticle({
        kind: 'note',
        mesh,
        vx: (Math.random() - 0.5) * 0.12,
        vy: 0.28 + Math.random() * 0.1,
        vz: (Math.random() - 0.5) * 0.12,
        rx: 0,
        ry: 0,
        rz: (Math.random() - 0.5) * 0.6,
        age: 0,
        maxAge: 2.2,
        baseScale: 0.85 + Math.random() * 0.35,
        swayPhase: Math.random() * Math.PI * 2,
      });
    },

    spawnCandleSmoke(origin: THREE.Vector3, count = 10) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: smokeTex,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(smokeGeo, mat);
        mesh.position.set(
          origin.x + (Math.random() - 0.5) * 0.025,
          origin.y + 0.02,
          origin.z + (Math.random() - 0.5) * 0.025,
        );
        addParticle({
          kind: 'smoke',
          mesh,
          vx: (Math.random() - 0.5) * 0.04,
          vy: 0.24 + Math.random() * 0.12,
          vz: -0.05 - Math.random() * 0.06,
          rx: 0,
          ry: 0,
          rz: (Math.random() - 0.5) * 0.7,
          age: -i * 0.11,
          maxAge: 2.3 + Math.random() * 0.6,
          baseScale: 0.45 + i * 0.06,
          swayPhase: i * 0.8,
        });
      }
    },

    spawnConfetti(origin: THREE.Vector3, count = 46) {
      for (let i = 0; i < count; i++) {
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const mat = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.55,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(confettiGeo, mat);
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.55 + Math.random() * 1.15;
        mesh.position.set(
          origin.x + (Math.random() - 0.5) * 0.18,
          origin.y + 0.45 + Math.random() * 0.15,
          origin.z + (Math.random() - 0.5) * 0.18,
        );
        mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        addParticle({
          kind: 'confetti',
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 1.25 + Math.random() * 1.05,
          vz: Math.sin(angle) * speed,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          rz: (Math.random() - 0.5) * 9,
          age: 0,
          maxAge: 3.4 + Math.random() * 1.2,
          baseScale: 0.8 + Math.random() * 0.65,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    },

    spawnSparkleBurst(origin: THREE.Vector3, count = 16) {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: sparkleTex,
          color: i % 3 === 0 ? '#FFE7A3' : '#FFFDF5',
          transparent: true,
          opacity: 1,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(sparkleGeo, mat);
        const theta = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 0.42 + Math.random() * 0.48;
        mesh.position.copy(origin);
        addParticle({
          kind: 'sparkle',
          mesh,
          vx: Math.cos(theta) * speed,
          vy: 0.35 + Math.random() * 0.48,
          vz: Math.sin(theta) * speed,
          rx: 0,
          ry: 0,
          rz: (Math.random() - 0.5) * 3,
          age: 0,
          maxAge: 0.85 + Math.random() * 0.35,
          baseScale: 0.75 + Math.random() * 0.65,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    },

    spawnTakoyakiPuff(origin: THREE.Vector3) {
      // Soft warm steam wisps rising
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: smokeTex,
          color: '#FFF7EA',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(smokeGeo, mat);
        mesh.position.set(
          origin.x + (Math.random() - 0.5) * 0.04,
          origin.y + 0.03,
          origin.z + (Math.random() - 0.5) * 0.04,
        );
        addParticle({
          kind: 'smoke',
          mesh,
          vx: (Math.random() - 0.5) * 0.08,
          vy: 0.24 + Math.random() * 0.14,
          vz: (Math.random() - 0.5) * 0.08,
          rx: 0,
          ry: 0,
          rz: (Math.random() - 0.5) * 1.2,
          age: -i * 0.04,
          maxAge: 0.95 + Math.random() * 0.25,
          baseScale: 0.35 + i * 0.08,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }

      // Cute tiny crispy golden batter & aonori crumbs popping outward
      for (let i = 0; i < 6; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: CRUMB_COLORS[i % CRUMB_COLORS.length],
          roughness: 0.72,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(crumbGeo, mat);
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
        const speed = 0.24 + Math.random() * 0.22;
        mesh.position.set(origin.x, origin.y + 0.03, origin.z);
        addParticle({
          kind: 'crumb',
          mesh,
          vx: Math.cos(a) * speed,
          vy: 0.42 + Math.random() * 0.28,
          vz: Math.sin(a) * speed,
          rx: (Math.random() - 0.5) * 10,
          ry: (Math.random() - 0.5) * 10,
          rz: (Math.random() - 0.5) * 10,
          age: 0,
          maxAge: 0.65 + Math.random() * 0.2,
          baseScale: 0.7 + Math.random() * 0.5,
          swayPhase: 0,
        });
      }
    },

    update(delta: number) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += delta;
        if (p.age < 0) {
          p.mesh.visible = false;
          continue;
        }
        p.mesh.visible = true;

        const t = p.age / p.maxAge;
        if (t >= 1) {
          group.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }

        const mat = p.mesh.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;

        if (p.kind === 'petal') {
          p.vy -= 0.42 * delta;
          p.vy = Math.max(p.vy, -0.35);
          p.mesh.position.x += (p.vx + Math.sin(p.age * 3.5 + p.swayPhase) * 0.14) * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += (p.vz + Math.cos(p.age * 2.8 + p.swayPhase) * 0.12) * delta;
          p.mesh.position.y = Math.max(0.015, p.mesh.position.y);
          p.mesh.rotation.x += p.rx * delta;
          p.mesh.rotation.y += p.ry * delta;
          p.mesh.rotation.z += p.rz * delta;
          p.mesh.scale.setScalar(p.baseScale);
          mat.opacity = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
        } else if (p.kind === 'heart') {
          p.mesh.position.x += (p.vx + Math.sin(p.age * 4 + p.swayPhase) * 0.08) * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          p.mesh.rotation.y += p.ry * delta;
          const popScale = t < 0.18 ? THREE.MathUtils.lerp(0.2, p.baseScale, t / 0.18) : p.baseScale;
          p.mesh.scale.setScalar(popScale);
          mat.opacity = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
        } else if (p.kind === 'note') {
          p.mesh.position.x += (p.vx + Math.sin(p.age * 3.2 + p.swayPhase) * 0.11) * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          p.mesh.quaternion.copy(camera.quaternion);
          p.mesh.scale.setScalar(p.baseScale * (0.75 + t * 0.35));
          mat.opacity = t < 0.15 ? (t / 0.15) * 0.85 : (1 - t) * 0.85;
        } else if (p.kind === 'smoke') {
          p.mesh.position.x += (p.vx + Math.sin(p.age * 2.6 + p.swayPhase) * 0.08) * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          p.mesh.quaternion.copy(camera.quaternion);
          p.mesh.scale.setScalar(p.baseScale * (0.65 + t * 1.8));
          mat.opacity = t < 0.2 ? (t / 0.2) * 0.5 : (1 - t) * 0.45;
        } else if (p.kind === 'confetti') {
          p.vy -= 2.1 * delta;
          p.vx *= 1 - 1.1 * delta;
          p.vz *= 1 - 1.1 * delta;
          if (p.mesh.position.y > 0.015) {
            p.mesh.position.x += (p.vx + Math.sin(p.age * 5 + p.swayPhase) * 0.15) * delta;
            p.mesh.position.y += p.vy * delta;
            p.mesh.position.z += p.vz * delta;
            p.mesh.rotation.x += p.rx * delta;
            p.mesh.rotation.y += p.ry * delta;
            p.mesh.rotation.z += p.rz * delta;
          } else {
            p.mesh.position.y = 0.014;
            p.mesh.rotation.x = -Math.PI / 2;
          }
          p.mesh.scale.setScalar(p.baseScale);
          mat.opacity = t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1;
        } else if (p.kind === 'sparkle') {
          p.vx *= 1 - 2.4 * delta;
          p.vz *= 1 - 2.4 * delta;
          p.vy -= 0.45 * delta;
          p.mesh.position.x += p.vx * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          p.mesh.quaternion.copy(camera.quaternion);
          const pulse = Math.sin(t * Math.PI);
          p.mesh.scale.setScalar(p.baseScale * (0.4 + pulse * 0.9));
          mat.opacity = pulse;
        } else if (p.kind === 'crumb') {
          p.vy -= 2.4 * delta;
          p.mesh.position.x += p.vx * delta;
          p.mesh.position.y = Math.max(0.014, p.mesh.position.y + p.vy * delta);
          p.mesh.position.z += p.vz * delta;
          p.mesh.rotation.x += p.rx * delta;
          p.mesh.rotation.y += p.ry * delta;
          p.mesh.rotation.z += p.rz * delta;
          p.mesh.scale.setScalar(p.baseScale * (1 - t * 0.55));
          mat.opacity = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
        }
      }
    },

    dispose() {
      for (const p of particles) {
        group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      }
      particles.length = 0;
      petalGeo.dispose();
      heartGeo.dispose();
      noteGeo.dispose();
      smokeGeo.dispose();
      confettiGeo.dispose();
      sparkleGeo.dispose();
      crumbGeo.dispose();
      noteTex.dispose();
      smokeTex.dispose();
      sparkleTex.dispose();
      scene.remove(group);
    },
  };
}
