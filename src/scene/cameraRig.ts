import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OVERVIEW_CAMERA, PROP_FOCUS_MAP, type PropId } from '../data/memories';

export interface CameraRig {
  controls: OrbitControls;
  setControlsEnabled: (enabled: boolean) => void;
  enterDeskFromIntro: () => void;
  focusOnProp: (id: PropId) => void;
  focusCelebration: () => void;
  enterInspectView: (target: THREE.Vector3, offset: THREE.Vector3, minDist: number, maxDist: number) => void;
  exitInspectView: () => void;
  focusOverview: () => void;
  handleResize: (width: number, height: number) => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _dir = new THREE.Vector3();

export function createCameraRig(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement,
  isSoftwareGl: boolean,
): CameraRig {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minPolarAngle = 0.26;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.minDistance = 1.6;
  controls.maxDistance = 13.5;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.8;
  controls.target.set(...OVERVIEW_CAMERA.target);

  let isPortrait = window.innerWidth / Math.max(window.innerHeight, 1) < 0.85;
  let isTransitioning = false;
  let transitionLambda = isSoftwareGl ? 10 : 5.6;
  let introActive = true;
  let inspecting = false;

  const setOverviewTargets = () => {
    const pos = isPortrait ? OVERVIEW_CAMERA.mobilePos : OVERVIEW_CAMERA.desktopPos;
    _desiredPos.set(pos[0], pos[1], pos[2]);
    _desiredTarget.set(...OVERVIEW_CAMERA.target);
  };

  const setIntroBasePosition = () => {
    const pos = isPortrait ? OVERVIEW_CAMERA.introMobilePos : OVERVIEW_CAMERA.introDesktopPos;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(...OVERVIEW_CAMERA.target);
  };

  // Start slightly elevated for the frosted-glass intro curtain
  setIntroBasePosition();
  controls.enabled = false;
  controls.update();

  const onUserStart = () => {
    // Cancel scripted glide immediately when user manually drags/zooms
    isTransitioning = false;
  };
  controls.addEventListener('start', onUserStart);

  return {
    controls,
    setControlsEnabled(enabled: boolean) {
      controls.enabled = enabled && !introActive;
    },
    enterDeskFromIntro() {
      introActive = false;
      inspecting = false;
      controls.enabled = true;
      setOverviewTargets();
      transitionLambda = isSoftwareGl ? 10 : 3.6;
      isTransitioning = true;
    },
    focusOnProp(id: PropId) {
      inspecting = false;
      controls.minPolarAngle = 0.26;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 1.6;
      controls.maxDistance = 13.5;

      const spec = PROP_FOCUS_MAP[id];
      _desiredTarget.set(...spec.target);
      _desiredPos.set(...spec.cameraPos);

      if (isPortrait) {
        _dir.copy(_desiredPos).sub(_desiredTarget);
        _dir.multiplyScalar(1.24);
        _desiredPos.copy(_desiredTarget).add(_dir);
        _desiredPos.y += 0.14;
      }

      transitionLambda = isSoftwareGl ? 10 : 5.6;
      isTransitioning = true;
    },
    focusCelebration() {
      inspecting = false;
      controls.minPolarAngle = 0.26;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 1.6;
      controls.maxDistance = 13.5;

      // Frame smoking 22nd cake, descending "HAPPY BIRTHDAY BEB" bunting, and tabletop confetti
      if (isPortrait) {
        _desiredTarget.set(0, 0.78, -0.35);
        _desiredPos.set(0, 2.95, 7.65);
      } else {
        _desiredTarget.set(0, 0.86, -0.35);
        _desiredPos.set(0, 2.05, 5.15);
      }

      transitionLambda = isSoftwareGl ? 10 : 3.4;
      isTransitioning = true;
    },
    enterInspectView(target: THREE.Vector3, offset: THREE.Vector3, minDist: number, maxDist: number) {
      inspecting = true;
      controls.minPolarAngle = 0.14;
      controls.maxPolarAngle = Math.PI / 2.04;
      controls.minDistance = minDist;
      controls.maxDistance = maxDist;

      _desiredTarget.copy(target);
      _desiredPos.copy(target).add(offset);
      if (isPortrait) {
        _dir.copy(_desiredPos).sub(_desiredTarget).multiplyScalar(1.18);
        _desiredPos.copy(_desiredTarget).add(_dir);
      }

      transitionLambda = isSoftwareGl ? 10 : 5.4;
      isTransitioning = true;
    },
    exitInspectView() {
      inspecting = false;
      controls.minPolarAngle = 0.26;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 1.6;
      controls.maxDistance = 13.5;
      setOverviewTargets();
      transitionLambda = isSoftwareGl ? 10 : 5.2;
      isTransitioning = true;
    },
    focusOverview() {
      inspecting = false;
      controls.minPolarAngle = 0.26;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 1.6;
      controls.maxDistance = 13.5;
      setOverviewTargets();
      transitionLambda = isSoftwareGl ? 10 : 5.4;
      isTransitioning = true;
    },
    handleResize(width: number, height: number) {
      const aspect = width / Math.max(height, 1);
      const nextPortrait = aspect < 0.85;
      camera.aspect = aspect;
      camera.fov = nextPortrait ? 50 : 37;
      camera.updateProjectionMatrix();

      if (nextPortrait !== isPortrait) {
        isPortrait = nextPortrait;
        if (introActive) {
          setIntroBasePosition();
        } else if (!isTransitioning && !inspecting) {
          setOverviewTargets();
          transitionLambda = isSoftwareGl ? 10 : 5.6;
          isTransitioning = true;
        }
      }
    },
    update(elapsed: number, delta: number) {
      if (introActive) {
        // Gentle slow camera drift over the sunlit desk behind the frosted glass curtain
        const base = isPortrait ? OVERVIEW_CAMERA.introMobilePos : OVERVIEW_CAMERA.introDesktopPos;
        const driftX = Math.sin(elapsed * 0.24) * 0.55;
        const driftY = Math.cos(elapsed * 0.19) * 0.16;
        const driftZ = Math.cos(elapsed * 0.24) * 0.22;
        camera.position.set(base[0] + driftX, base[1] + driftY, base[2] + driftZ);
        controls.target.set(
          OVERVIEW_CAMERA.target[0] + Math.sin(elapsed * 0.24) * 0.08,
          OVERVIEW_CAMERA.target[1],
          OVERVIEW_CAMERA.target[2],
        );
        camera.lookAt(controls.target);
        return;
      }

      if (isTransitioning) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, transitionLambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, transitionLambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, transitionLambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, transitionLambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, transitionLambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, transitionLambda, delta);

        if (
          camera.position.distanceToSquared(_desiredPos) < 0.0004 &&
          controls.target.distanceToSquared(_desiredTarget) < 0.0004
        ) {
          camera.position.copy(_desiredPos);
          controls.target.copy(_desiredTarget);
          isTransitioning = false;
        }
      }
      controls.update();
    },
    dispose() {
      controls.removeEventListener('start', onUserStart);
      controls.dispose();
    },
  };
}
