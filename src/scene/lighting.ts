import * as THREE from 'three';
import type { LightingMode } from '../data/memories';

export interface LightingController {
  setMode: (mode: LightingMode) => void;
  getMode: () => LightingMode;
  getTwilightFactor: () => number;
  update: (delta: number) => void;
}

const DAY_BG = new THREE.Color('#F5ECE4');
const TWILIGHT_BG = new THREE.Color('#222133');

const DAY_KEY_COLOR = new THREE.Color('#FFF4E4');
const TWILIGHT_KEY_COLOR = new THREE.Color('#8A96C8');

const DAY_HEMI_SKY = new THREE.Color('#FFF9F2');
const TWILIGHT_HEMI_SKY = new THREE.Color('#4A4E78');

const DAY_HEMI_GROUND = new THREE.Color('#D8C3B0');
const TWILIGHT_HEMI_GROUND = new THREE.Color('#261F2B');

const DAY_RIM_COLOR = new THREE.Color('#FFEBD6');
const TWILIGHT_RIM_COLOR = new THREE.Color('#F5CFA6');

const _scratchBg = new THREE.Color();

export function createLighting(scene: THREE.Scene, isSoftwareGl: boolean): LightingController {
  let mode: LightingMode = 'day';
  let twilightFactor = 0;

  // Main key sun / moon light
  const keyLight = new THREE.DirectionalLight(DAY_KEY_COLOR.clone(), 2.2);
  keyLight.position.set(3.8, 6.2, 4.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 16;
  const d = 4.25;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);

  // Warm / cool hemisphere fill (lifted to 0.65 in Twilight so all props stay legible)
  const hemiLight = new THREE.HemisphereLight(DAY_HEMI_SKY.clone(), DAY_HEMI_GROUND.clone(), 0.92);
  scene.add(hemiLight);

  // Dedicated warm rim light positioned behind Champy to sculpt his ears, fur silhouette, and jelly collar
  const champyRimLight = new THREE.PointLight(DAY_RIM_COLOR.clone(), 0.72, 2.6, 1.5);
  champyRimLight.position.set(2.55, 0.95, -1.45);
  scene.add(champyRimLight);

  // Soft back-right directional rim accent across the desk
  const rimLight = new THREE.DirectionalLight(DAY_RIM_COLOR.clone(), 0.68);
  rimLight.position.set(2.9, 2.4, -3.4);
  scene.add(rimLight);

  // Gentle front-left fill to keep coffee machine, turntable, and daisies dimensional in both moods
  const softFill = new THREE.DirectionalLight('#F4EDE4', 0.34);
  softFill.position.set(-4.2, 2.8, 2.6);
  scene.add(softFill);

  const applyMix = (t: number) => {
    _scratchBg.copy(DAY_BG).lerp(TWILIGHT_BG, t);
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_scratchBg);
    } else {
      scene.background = _scratchBg.clone();
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_scratchBg);
      scene.fog.density = THREE.MathUtils.lerp(0.032, 0.044, t);
    }

    keyLight.color.copy(DAY_KEY_COLOR).lerp(TWILIGHT_KEY_COLOR, t);
    keyLight.intensity = THREE.MathUtils.lerp(2.2, 0.56, t);

    hemiLight.color.copy(DAY_HEMI_SKY).lerp(TWILIGHT_HEMI_SKY, t);
    hemiLight.groundColor.copy(DAY_HEMI_GROUND).lerp(TWILIGHT_HEMI_GROUND, t);
    hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.65, t);

    champyRimLight.color.copy(DAY_RIM_COLOR).lerp(TWILIGHT_RIM_COLOR, t);
    champyRimLight.intensity = THREE.MathUtils.lerp(0.5, 1.15, t);

    rimLight.color.copy(DAY_RIM_COLOR).lerp(TWILIGHT_RIM_COLOR, t);
    rimLight.intensity = THREE.MathUtils.lerp(0.68, 0.42, t);

    softFill.intensity = THREE.MathUtils.lerp(0.34, 0.24, t);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.36, t);
  };

  applyMix(0);

  return {
    setMode(nextMode: LightingMode) {
      mode = nextMode;
    },
    getMode() {
      return mode;
    },
    getTwilightFactor() {
      return twilightFactor;
    },
    update(delta: number) {
      const target = mode === 'twilight' ? 1 : 0;
      if (Math.abs(twilightFactor - target) > 0.0005) {
        twilightFactor = THREE.MathUtils.damp(twilightFactor, target, 3.2, delta);
        applyMix(twilightFactor);
      }
    },
  };
}
