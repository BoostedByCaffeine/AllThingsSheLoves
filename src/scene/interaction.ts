import * as THREE from 'three';
import type { PropId } from '../data/memories';

export interface InspectHitTarget {
  id: string;
  object: THREE.Object3D;
}

export interface InteractionController {
  registerHitProxy: (propId: PropId, mesh: THREE.Object3D) => void;
  setEnabled: (enabled: boolean) => void;
  setInspectTargets: (targets: InspectHitTarget[] | null, onInspectTap?: (targetId: string) => void) => void;
  dispose: () => void;
}

const DRAG_THRESHOLD_PX = 9;

export function createInteractionController(
  camera: THREE.Camera,
  domElement: HTMLElement,
  onSelect: (propId: PropId) => void,
  onHoverChange?: (propId: PropId | null) => void,
): InteractionController {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitProxies: THREE.Object3D[] = [];

  let enabled = true;
  let inspectTargets: InspectHitTarget[] | null = null;
  let inspectTapCallback: ((targetId: string) => void) | null = null;

  let downX = 0;
  let downY = 0;
  let pointerDown = false;
  let activePointerId = -1;
  let lastHoverCheck = 0;
  let currentHovered: PropId | null = null;

  const updatePointer = (clientX: number, clientY: number) => {
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  };

  const pickProp = (): PropId | null => {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitProxies, false);
    if (hits.length === 0) return null;
    const propId = hits[0].object.userData.propId as PropId | undefined;
    return propId ?? null;
  };

  const pickInspectTarget = (): string | null => {
    if (!inspectTargets || inspectTargets.length === 0) return null;
    raycaster.setFromCamera(pointer, camera);
    const objects = inspectTargets.map((t) => t.object);
    const hits = raycaster.intersectObjects(objects, false);
    if (hits.length === 0) return null;
    const hitObj = hits[0].object;
    const match = inspectTargets.find((t) => t.object === hitObj);
    return match ? match.id : null;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!enabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerDown = true;
    activePointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!enabled || !pointerDown || e.pointerId !== activePointerId) return;
    pointerDown = false;
    activePointerId = -1;

    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) return;

    updatePointer(e.clientX, e.clientY);

    // When in 3D Inspect Mode, raycast strictly against the active prop's interactive target(s)
    if (inspectTargets) {
      const targetId = pickInspectTarget();
      if (targetId && inspectTapCallback) {
        inspectTapCallback(targetId);
      }
      return;
    }

    const picked = pickProp();
    if (picked) {
      onSelect(picked);
    }
  };

  const onPointerCancel = () => {
    pointerDown = false;
    activePointerId = -1;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!enabled || e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now - lastHoverCheck < 40) return;
    lastHoverCheck = now;

    updatePointer(e.clientX, e.clientY);

    if (inspectTargets) {
      const hit = pickInspectTarget();
      domElement.style.cursor = hit ? 'pointer' : 'grab';
      if (currentHovered !== null) {
        currentHovered = null;
        onHoverChange?.(null);
      }
      return;
    }

    const picked = pickProp();
    if (picked !== currentHovered) {
      currentHovered = picked;
      domElement.style.cursor = picked ? 'pointer' : 'grab';
      onHoverChange?.(picked);
    }
  };

  domElement.style.cursor = 'grab';
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('pointercancel', onPointerCancel);
  domElement.addEventListener('pointermove', onPointerMove);

  return {
    registerHitProxy(propId: PropId, mesh: THREE.Object3D) {
      mesh.userData.propId = propId;
      hitProxies.push(mesh);
    },
    setEnabled(next: boolean) {
      enabled = next;
      if (!enabled) {
        pointerDown = false;
        activePointerId = -1;
        if (currentHovered !== null) {
          currentHovered = null;
          onHoverChange?.(null);
        }
      }
    },
    setInspectTargets(targets: InspectHitTarget[] | null, onInspectTap?: (targetId: string) => void) {
      inspectTargets = targets;
      inspectTapCallback = onInspectTap ?? null;
      if (targets) {
        if (currentHovered !== null) {
          currentHovered = null;
          onHoverChange?.(null);
        }
      }
    },
    dispose() {
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('pointercancel', onPointerCancel);
      domElement.removeEventListener('pointermove', onPointerMove);
    },
  };
}
