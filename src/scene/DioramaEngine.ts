import * as THREE from 'three';
import { createBirthdayBanner, type BirthdayBannerAsset } from '../assets/birthdayBanner';
import { createBirthdayCake, type BirthdayCakeAsset } from '../assets/birthdayCake';
import { createCardStack, type CardStackAsset } from '../assets/cardStack';
import { createChampy, type ChampyAsset } from '../assets/champy';
import { createCoffeeSet, type CoffeeSetAsset } from '../assets/coffeeSet';
import { createConfettiRain, type ConfettiRainAsset } from '../assets/confettiRain';
import { createDaisies, type DaisiesAsset } from '../assets/daisies';
import { createMiata, type MiataAsset } from '../assets/miata';
import { createPhotoFrame, type PhotoFrameAsset } from '../assets/photoFrame';
import { createPingPong, type PingPongAsset } from '../assets/pingPong';
import { createRubiksCube, type RubiksCubeAsset } from '../assets/rubiksCube';
import { createTakoyaki, type TakoyakiAsset } from '../assets/takoyaki';
import { createVinylPlayer, type VinylPlayerAsset } from '../assets/vinylPlayer';
import {
  CAKE_SPEC,
  MEMORY_MAP,
  VINYL_SPEC,
  type InspectMemoryId,
  type LightingMode,
  type PropId,
} from '../data/memories';
import { createCameraRig, type CameraRig } from './cameraRig';
import { createDeskStage } from './deskStage';
import { createInteractionController, type InteractionController } from './interaction';
import { createLighting, type LightingController } from './lighting';
import { createParticleSystem, type ParticleSystem } from './particles';
import { scheduleAfterSoftwareDraw, setupScene, type SceneContext } from './setupScene';

export interface DioramaCallbacks {
  onPropSelected: (propId: PropId) => void;
  onPropHovered?: (propId: PropId | null) => void;
  onInspectAction?: (propId: InspectMemoryId) => void;
}

const _originScratch = new THREE.Vector3();
const _targetScratch = new THREE.Vector3();
const _offsetScratch = new THREE.Vector3();

export class DioramaEngine {
  private ctx: SceneContext;
  private lighting: LightingController;
  private cameraRig: CameraRig;
  private interaction: InteractionController;
  private particles: ParticleSystem;

  private miata: MiataAsset;
  private coffee: CoffeeSetAsset;
  private daisies: DaisiesAsset;
  private champy: ChampyAsset;
  private rubiks: RubiksCubeAsset;
  private cards: CardStackAsset;
  private pingPong: PingPongAsset;
  private takoyaki: TakoyakiAsset;
  private photoFrame: PhotoFrameAsset;
  private vinyl: VinylPlayerAsset;
  private cake: BirthdayCakeAsset;

  private birthdayBanner: BirthdayBannerAsset;
  private confettiRain: ConfettiRainAsset;

  private callbacks: DioramaCallbacks;
  private activeInspectId: InspectMemoryId | null = null;

  private clock = new THREE.Clock();
  private frameId = 0;
  private timerId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private container: HTMLElement;

  constructor(container: HTMLElement, callbacks: DioramaCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.ctx = setupScene(container);
    const { scene, camera, renderer, isSoftwareGl } = this.ctx;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Lighting & expanded rounded oak tabletop stage (6.68 x 3.75)
    this.lighting = createLighting(scene, isSoftwareGl);
    createDeskStage(scene, maxAniso);

    // Camera rig & particle effects
    this.cameraRig = createCameraRig(camera, renderer.domElement, isSoftwareGl);
    this.particles = createParticleSystem(scene, camera);

    // Mount all 11 composite procedural 3D props (9 keepsakes + turntable + 22nd cake)
    this.miata = createMiata(isSoftwareGl);
    this.coffee = createCoffeeSet(maxAniso, isSoftwareGl);
    this.daisies = createDaisies();
    this.champy = createChampy(isSoftwareGl);
    this.rubiks = createRubiksCube();
    this.cards = createCardStack(maxAniso, isSoftwareGl);
    this.pingPong = createPingPong();
    this.takoyaki = createTakoyaki();
    this.photoFrame = createPhotoFrame(maxAniso);
    this.vinyl = createVinylPlayer(maxAniso);
    this.cake = createBirthdayCake(isSoftwareGl);

    // Sync exact coordinates from MEMORY_MAP / specs so spacing and camera focus never drift
    this.miata.group.position.set(...MEMORY_MAP.miata.position);
    this.coffee.group.position.set(...MEMORY_MAP.coffee.position);
    this.daisies.group.position.set(...MEMORY_MAP.daisies.position);
    this.champy.group.position.set(...MEMORY_MAP.champy.position);
    this.rubiks.group.position.set(...MEMORY_MAP.rubiks.position);
    this.cards.group.position.set(...MEMORY_MAP.cards.position);
    this.pingPong.group.position.set(...MEMORY_MAP.pingpong.position);
    this.takoyaki.group.position.set(...MEMORY_MAP.takoyaki.position);
    this.photoFrame.group.position.set(...MEMORY_MAP.photo.position);
    this.vinyl.group.position.set(...VINYL_SPEC.position);
    this.cake.group.position.set(...CAKE_SPEC.position);

    // Mount post-blow celebration rig (fairy-lit twine bunting + 400-piece GPU-instanced confetti rain)
    this.birthdayBanner = createBirthdayBanner(maxAniso, isSoftwareGl);
    this.confettiRain = createConfettiRain();

    scene.add(
      this.miata.group,
      this.coffee.group,
      this.daisies.group,
      this.champy.group,
      this.rubiks.group,
      this.cards.group,
      this.pingPong.group,
      this.takoyaki.group,
      this.photoFrame.group,
      this.vinyl.group,
      this.cake.group,
      this.birthdayBanner.group,
      this.confettiRain.mesh,
    );

    // Drag-safe raycasting against simplified hit proxies
    this.interaction = createInteractionController(
      camera,
      renderer.domElement,
      (propId) => callbacks.onPropSelected(propId),
      callbacks.onPropHovered,
    );

    this.interaction.registerHitProxy('miata', this.miata.hitProxy);
    this.interaction.registerHitProxy('coffee', this.coffee.hitProxy);
    this.interaction.registerHitProxy('daisies', this.daisies.hitProxy);
    this.interaction.registerHitProxy('champy', this.champy.hitProxy);
    this.interaction.registerHitProxy('rubiks', this.rubiks.hitProxy);
    this.interaction.registerHitProxy('cards', this.cards.hitProxy);
    this.interaction.registerHitProxy('pingpong', this.pingPong.hitProxy);
    this.interaction.registerHitProxy('takoyaki', this.takoyaki.hitProxy);
    this.interaction.registerHitProxy('photo', this.photoFrame.hitProxy);
    this.interaction.registerHitProxy('vinyl', this.vinyl.hitProxy);
    this.interaction.registerHitProxy('cake', this.cake.hitProxy);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);

    this.tick();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.cameraRig.handleResize(width, height);
    this.ctx.renderer.setSize(width, height);
  };

  setControlsEnabled(enabled: boolean) {
    this.cameraRig.setControlsEnabled(enabled);
    this.interaction.setEnabled(enabled);
  }

  enterDeskFromIntro() {
    this.cameraRig.enterDeskFromIntro();
  }

  focusOnProp(id: PropId) {
    this.clearInspectState();
    this.cameraRig.focusOnProp(id);
  }

  focusOverview() {
    this.clearInspectState();
    this.cameraRig.focusOverview();
  }

  private clearInspectState() {
    this.activeInspectId = null;
    this.daisies.setInspecting(false);
    this.rubiks.setInspecting(false);
    this.cards.setInspecting(false);
    this.pingPong.setInspecting(false);
    this.interaction.setInspectTargets(null);
  }

  enterInspectMode(id: InspectMemoryId) {
    this.clearInspectState();
    this.activeInspectId = id;

    if (id === 'coffee') {
      this.coffee.resetMix();
      this.coffee.getCupWorldPosition(_targetScratch);
      _offsetScratch.set(0.42, 0.24, 0.72);
      this.cameraRig.enterInspectView(_targetScratch, _offsetScratch, 0.56, 1.8);
      this.interaction.setInspectTargets(
        [{ id: 'coffee', object: this.coffee.cupHitProxy }],
        () => this.callbacks.onInspectAction?.('coffee'),
      );
      return;
    }

    if (id === 'rubiks') {
      this.rubiks.resetScrambled();
      this.rubiks.setInspecting(true);
      this.rubiks.group.getWorldPosition(_targetScratch);
      _targetScratch.y += 0.16;
      _offsetScratch.set(0.56, 0.46, 0.62);
      this.cameraRig.enterInspectView(_targetScratch, _offsetScratch, 0.55, 1.8);
      this.interaction.setInspectTargets(
        [{ id: 'rubiks', object: this.rubiks.actionHitProxy }],
        () => this.callbacks.onInspectAction?.('rubiks'),
      );
      return;
    }

    if (id === 'cards') {
      this.cards.resetDeal();
      this.cards.setInspecting(true);
      this.cards.group.getWorldPosition(_targetScratch);
      _targetScratch.y += 0.12;
      _offsetScratch.set(-0.34, 0.68, 0.78);
      this.cameraRig.enterInspectView(_targetScratch, _offsetScratch, 0.62, 2.1);
      this.interaction.setInspectTargets(
        [{ id: 'cards', object: this.cards.hitProxy }],
        () => this.callbacks.onInspectAction?.('cards'),
      );
      return;
    }

    if (id === 'pingpong') {
      this.pingPong.setInspecting(true);
      this.pingPong.resetRally();
      this.pingPong.group.getWorldPosition(_targetScratch);
      _targetScratch.y += 0.34;
      _offsetScratch.set(-0.38, 0.44, 0.92);
      this.cameraRig.enterInspectView(_targetScratch, _offsetScratch, 0.65, 2.1);
      this.interaction.setInspectTargets(
        [{ id: 'pingpong', object: this.pingPong.actionHitProxy }],
        () => this.callbacks.onInspectAction?.('pingpong'),
      );
      return;
    }

    if (id === 'takoyaki') {
      this.takoyaki.resetPieces();
      this.takoyaki.group.getWorldPosition(_targetScratch);
      _targetScratch.y += 0.09;
      _offsetScratch.set(0.32, 0.54, 0.68);
      this.cameraRig.enterInspectView(_targetScratch, _offsetScratch, 0.56, 1.8);
      this.interaction.setInspectTargets(
        [{ id: 'takoyaki', object: this.takoyaki.actionHitProxy }],
        () => this.callbacks.onInspectAction?.('takoyaki'),
      );
    }
  }

  exitInspectMode() {
    this.clearInspectState();
    this.cameraRig.exitInspectView();
  }

  getActiveInspectId(): InspectMemoryId | null {
    return this.activeInspectId;
  }

  // Sub-interaction triggers during 3D Inspect Mode
  setCoffeeMixProgress(progress: number, impulseStrength = 0) {
    this.coffee.setMixProgress(progress);
    if (impulseStrength > 0) {
      this.coffee.addMixImpulse(impulseStrength);
    }
  }

  triggerRubiksMove(onMoveComplete?: (moveIdx: number, solved: boolean) => void): boolean {
    return this.rubiks.triggerNextMove(onMoveComplete);
  }

  triggerCardsDeal(onComplete?: () => void) {
    this.cards.triggerDeal(onComplete);
  }

  triggerPingPongBounce(): { count: number; completed: boolean } | null {
    const res = this.pingPong.triggerBounce();
    if (res?.completed) {
      this.pingPong.getBallWorldPosition(_originScratch);
      _originScratch.y += 0.14;
      this.particles.spawnSparkleBurst(_originScratch, 18);
    }
    return res;
  }

  triggerTakoyakiEat(): number | null {
    const res = this.takoyaki.eatNextPiece();
    if (!res) return null;
    this.particles.spawnTakoyakiPuff(res.worldPos);
    return res.remaining;
  }

  triggerPropAnimation(id: PropId) {
    switch (id) {
      case 'miata':
        this.miata.triggerTap();
        break;
      case 'coffee':
        this.coffee.triggerTap();
        break;
      case 'daisies':
        this.daisies.triggerTap();
        this.daisies.group.getWorldPosition(_originScratch);
        this.particles.spawnDaisyPetals(_originScratch, 6);
        break;
      case 'champy':
        this.champy.triggerTap();
        this.champy.group.getWorldPosition(_originScratch);
        this.particles.spawnCatHearts(_originScratch, 3);
        break;
      case 'rubiks':
        this.rubiks.triggerTap();
        break;
      case 'cards':
        this.cards.triggerTap();
        break;
      case 'pingpong':
        this.pingPong.triggerTap();
        break;
      case 'takoyaki':
        this.takoyaki.triggerTap();
        break;
      case 'photo':
        this.photoFrame.triggerTap();
        break;
      case 'vinyl':
        this.vinyl.triggerTap();
        break;
      case 'cake':
        this.cake.triggerTap();
        break;
    }
  }

  setLightingMode(mode: LightingMode) {
    this.lighting.setMode(mode);
  }

  setVinylState(playing: boolean, labelColor: string) {
    this.vinyl.setPlaying(playing);
    this.vinyl.setLabelColor(labelColor);
  }

  setCakeUnlocked(unlocked: boolean) {
    this.cake.setUnlocked(unlocked);
  }

  setCakeBreath(intensity: number) {
    this.cake.setBreath(intensity);
  }

  extinguishCake() {
    this.cake.extinguish();
    this.cake.getWickWorldPosition(_originScratch);
    this.particles.spawnCandleSmoke(_originScratch, 12);
    this.cake.group.getWorldPosition(_originScratch);
    // Launch descending fairy-lit "HAPPY BIRTHDAY BEB" bunting + 30s persistent tabletop confetti rain
    this.birthdayBanner.reveal();
    this.confettiRain.startCelebration(_originScratch);
    this.cameraRig.focusCelebration();
  }

  relightCake() {
    this.birthdayBanner.retract();
    this.confettiRain.clearAndFadeOut();
    this.cake.relight();
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.08);
    const elapsed = this.clock.getElapsedTime();

    this.lighting.update(delta);
    const twilightFactor = this.lighting.getTwilightFactor();

    this.cameraRig.update(elapsed, delta);
    this.miata.update(elapsed, delta, twilightFactor);
    this.coffee.update(elapsed, delta);
    this.daisies.update(elapsed, delta);
    this.champy.update(elapsed, delta);
    this.rubiks.update(elapsed, delta);
    this.cards.update(elapsed, delta);
    this.pingPong.update(elapsed, delta);
    this.takoyaki.update(elapsed, delta);
    this.photoFrame.update(elapsed, delta);
    this.vinyl.update(elapsed, delta, (origin) => this.particles.spawnMusicNote(origin));
    this.cake.update(elapsed, delta);
    this.birthdayBanner.update(elapsed, delta);
    this.confettiRain.update(elapsed, delta);
    this.particles.update(delta);

    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera);

    if (this.ctx.isSoftwareGl) {
      scheduleAfterSoftwareDraw(this.ctx.renderer, this.tick, (id) => {
        this.timerId = id;
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.timerId);
    window.removeEventListener('resize', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.interaction.dispose();
    this.cameraRig.dispose();
    this.birthdayBanner.dispose();
    this.confettiRain.dispose();
    this.particles.dispose();
    this.ctx.dispose();
  }
}
