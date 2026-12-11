import { useCallback, useEffect, useRef, useState } from 'react';
import { MicBlowDetector, type BlowUpdate } from './audio/micBlowDetector';
import { MusicPlayerController, type MusicPlayerState } from './audio/musicPlayer';
import { sfx } from './audio/sfx';
import { BouquetStageModal } from './components/BouquetStageModal';
import { EnvelopeLetter } from './components/EnvelopeLetter';
import { FinaleOverlay } from './components/FinaleOverlay';
import { HudOverlay } from './components/HudOverlay';
import { InspectOverlay } from './components/InspectOverlay';
import { IntroOverlay } from './components/IntroOverlay';
import { MemoryModal } from './components/MemoryModal';
import { MusicModal } from './components/MusicModal';
import {
  isInspectMemoryId,
  isMemoryId,
  MEMORY_MAP,
  TOTAL_MEMORIES,
  type FinaleStage,
  type InspectMemoryId,
  type LightingMode,
  type MemoryId,
  type PropId,
} from './data/memories';
import { PLAYLIST } from './data/playlist';
import { DioramaEngine } from './scene/DioramaEngine';

const STORAGE_KEY = 'all_things_she_loves_visited_v1';

function loadInitialVisited(): Set<MemoryId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((id): id is MemoryId => isMemoryId(id as PropId));
      return new Set(valid);
    }
  } catch {
    // Ignore storage errors in private browsing
  }
  return new Set();
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DioramaEngine | null>(null);
  const musicRef = useRef<MusicPlayerController | null>(null);
  const blowDetectorRef = useRef<MicBlowDetector | null>(null);
  const toastTimerRef = useRef<number>(0);
  const letterTimerRef = useRef<number>(0);
  const modalDelayRef = useRef<number>(0);
  const inspectRevealTimerRef = useRef<number>(0);
  const lastShakeAtRef = useRef<number>(0);

  const [introDismissed, setIntroDismissed] = useState(false);
  const [visitedIds, setVisitedIds] = useState<Set<MemoryId>>(loadInitialVisited);
  const [activeProp, setActiveProp] = useState<PropId | null>(null);
  const [hoveredProp, setHoveredProp] = useState<PropId | null>(null);

  // Center-stage Bouquet Modal, 3D Inspect Mode & Envelope-to-Letter states
  const [bouquetOpen, setBouquetOpen] = useState(false);
  const [inspectProp, setInspectProp] = useState<InspectMemoryId | null>(null);
  const [envelopeMemoryId, setEnvelopeMemoryId] = useState<MemoryId | null>(null);
  const [openMemoryId, setOpenMemoryId] = useState<MemoryId | null>(null);
  const [coffeeProgress, setCoffeeProgress] = useState(0);
  const [rubiksMoveIndex, setRubiksMoveIndex] = useState(0);
  const [cardsDealt, setCardsDealt] = useState(false);
  const [pingPongBounces, setPingPongBounces] = useState(0);
  const [takoyakiLeft, setTakoyakiLeft] = useState(4);

  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const initialUnlocked = visitedIds.size >= TOTAL_MEMORIES;
  const [finaleUnlocked, setFinaleUnlocked] = useState(initialUnlocked);
  const [lightingMode, setLightingMode] = useState<LightingMode>(initialUnlocked ? 'twilight' : 'day');
  const [finaleStage, setFinaleStage] = useState<FinaleStage>(initialUnlocked ? 'ready' : 'locked');
  const [cakeFocused, setCakeFocused] = useState(false);
  const [blowState, setBlowState] = useState<BlowUpdate>({
    intensity: 0,
    progress: 0,
    micStatus: 'idle',
  });

  const [musicState, setMusicState] = useState<MusicPlayerState>({
    currentTrackId: PLAYLIST[0].id,
    isPlaying: false,
    volume: 0.72,
    muted: false,
    isPreviewMode: false,
  });

  // Mutable ref keeping latest state accessible to imperative WebGL and DeviceMotion callbacks
  const stateRef = useRef({
    visitedCount: visitedIds.size,
    finaleUnlocked,
    finaleStage,
    inspectProp,
    coffeeProgress,
    rubiksMoveIndex,
    cardsDealt,
    pingPongBounces,
    takoyakiLeft,
    envelopeMemoryId,
    openMemoryId,
  });
  stateRef.current = {
    visitedCount: visitedIds.size,
    finaleUnlocked,
    finaleStage,
    inspectProp,
    coffeeProgress,
    rubiksMoveIndex,
    cardsDealt,
    pingPongBounces,
    takoyakiLeft,
    envelopeMemoryId,
    openMemoryId,
  };

  const showToast = useCallback((msg: string, duration = 3200) => {
    window.clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, duration);
  }, []);

  const markVisited = useCallback((id: MemoryId) => {
    setVisitedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  // Persist visited memory IDs locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(visitedIds)));
    } catch {
      // Ignore storage errors
    }
  }, [visitedIds]);

  // Initialize HTML5 music player once
  useEffect(() => {
    const player = new MusicPlayerController();
    musicRef.current = player;
    const unsub = player.subscribe((next) => {
      setMusicState(next);
      const track = PLAYLIST.find((t) => t.id === next.currentTrackId) ?? PLAYLIST[0];
      engineRef.current?.setVinylState(next.isPlaying, track.vinylColor);
    });
    return () => {
      unsub();
      player.dispose();
      musicRef.current = null;
    };
  }, []);

  // Initialize breath detector once
  useEffect(() => {
    const detector = new MicBlowDetector(
      (update) => {
        setBlowState(update);
        engineRef.current?.setCakeBreath(update.intensity);
      },
      () => {
        setBlowState({ intensity: 0, progress: 1, micStatus: 'idle' });
        setFinaleStage('extinguished');
        engineRef.current?.extinguishCake();
        sfx.playCelebration();
        musicRef.current?.ensurePlayingIfActive();
        window.clearTimeout(letterTimerRef.current);
        // Wait 1.8s so she sees candle smoke, descending fairy-lit bunting, and first settling confetti
        letterTimerRef.current = window.setTimeout(() => {
          setFinaleStage('letter');
        }, 1800);
      },
    );
    blowDetectorRef.current = detector;
    return () => {
      detector.stop();
      blowDetectorRef.current = null;
    };
  }, []);

  // Trigger Twilight + unlock cake once all 9 memories are opened (after closing the 9th letter)
  const triggerFinaleUnlockIfReady = useCallback(
    (nextCount: number) => {
      if (nextCount >= TOTAL_MEMORIES && !stateRef.current.finaleUnlocked) {
        setFinaleUnlocked(true);
        setLightingMode('twilight');
        setFinaleStage('ready');
        engineRef.current?.setLightingMode('twilight');
        engineRef.current?.setCakeUnlocked(true);
        sfx.playUnlockShimmer();
        showToast('All 9 memories opened · Your birthday cake is lit', 4600);
      }
    },
    [showToast],
  );

  // Trigger the reusable Envelope-to-Letter transition for any 3D Inspect / Bouquet keepsake
  const launchEnvelopeReveal = useCallback(
    (id: MemoryId) => {
      markVisited(id);
      setEnvelopeMemoryId(id);
    },
    [markVisited],
  );

  // Coffee mix accumulator used by both DeviceMotion shake spikes and 3-tap cup fallback
  const advanceCoffeeMix = useCallback(
    (deltaProgress: number, impulseStrength: number) => {
      if (stateRef.current.inspectProp !== 'coffee') return;
      if (stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) return;
      if (stateRef.current.coffeeProgress >= 1) return;

      const next = Math.min(1, stateRef.current.coffeeProgress + deltaProgress);
      stateRef.current.coffeeProgress = next;
      setCoffeeProgress(next);
      engineRef.current?.setCoffeeMixProgress(next, impulseStrength);
      sfx.playIceClink();

      if (next >= 1) {
        window.clearTimeout(inspectRevealTimerRef.current);
        inspectRevealTimerRef.current = window.setTimeout(() => {
          launchEnvelopeReveal('coffee');
        }, 420);
      }
    },
    [launchEnvelopeReveal],
  );

  // Rubik's Cube guided 3-move turn handler
  const handleRubiksTurn = useCallback(() => {
    if (stateRef.current.inspectProp !== 'rubiks') return;
    if (stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) return;

    const started = engineRef.current?.triggerRubiksMove((moveIdx, solved) => {
      setRubiksMoveIndex(moveIdx);
      if (solved) {
        sfx.playUnlockShimmer();
        window.clearTimeout(inspectRevealTimerRef.current);
        inspectRevealTimerRef.current = window.setTimeout(() => {
          launchEnvelopeReveal('rubiks');
        }, 760);
      }
    });

    if (started) {
      sfx.playCubeClack();
    }
  }, [launchEnvelopeReveal]);

  // Card Stack 4-card deal fan handler
  const handleCardsDeal = useCallback(() => {
    if (stateRef.current.inspectProp !== 'cards') return;
    if (stateRef.current.cardsDealt || stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) return;

    setCardsDealt(true);
    sfx.playCardFlick();
    engineRef.current?.triggerCardsDeal(() => {
      window.clearTimeout(inspectRevealTimerRef.current);
      inspectRevealTimerRef.current = window.setTimeout(() => {
        launchEnvelopeReveal('cards');
      }, 280);
    });
  }, [launchEnvelopeReveal]);

  // Ping Pong 5-bounce rally handler
  const handlePingPongBounce = useCallback(() => {
    if (stateRef.current.inspectProp !== 'pingpong') return;
    if (stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) return;

    const res = engineRef.current?.triggerPingPongBounce();
    if (!res) return;

    setPingPongBounces(res.count);
    sfx.playPingPongTok(res.count - 1);

    if (res.completed) {
      sfx.playUnlockShimmer();
      window.clearTimeout(inspectRevealTimerRef.current);
      inspectRevealTimerRef.current = window.setTimeout(() => {
        launchEnvelopeReveal('pingpong');
      }, 680);
    }
  }, [launchEnvelopeReveal]);

  // Takoyaki 4-piece tap-to-eat handler
  const handleTakoyakiEat = useCallback(() => {
    if (stateRef.current.inspectProp !== 'takoyaki') return;
    if (stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) return;

    const remaining = engineRef.current?.triggerTakoyakiEat();
    if (remaining === null || remaining === undefined) return;

    setTakoyakiLeft(remaining);
    sfx.playTakoyakiPop(4 - remaining);

    if (remaining <= 0) {
      window.clearTimeout(inspectRevealTimerRef.current);
      // Pause 0.4s on the empty boat before unfolding the Takoyaki letter
      inspectRevealTimerRef.current = window.setTimeout(() => {
        launchEnvelopeReveal('takoyaki');
      }, 400);
    }
  }, [launchEnvelopeReveal]);

  // Dispatch 3D Inspect Mode raycast taps from DioramaEngine
  const handleInspectAction = useCallback(
    (propId: InspectMemoryId) => {
      if (propId === 'coffee') {
        advanceCoffeeMix(0.34, 1.0);
      } else if (propId === 'rubiks') {
        handleRubiksTurn();
      } else if (propId === 'cards') {
        handleCardsDeal();
      } else if (propId === 'pingpong') {
        handlePingPongBounce();
      } else if (propId === 'takoyaki') {
        handleTakoyakiEat();
      }
    },
    [advanceCoffeeMix, handleRubiksTurn, handleCardsDeal, handlePingPongBounce, handleTakoyakiEat],
  );

  // Unified handler for 3D desk taps and 10-item bottom switcher clicks
  const handleSelectProp = useCallback(
    (propId: PropId) => {
      window.clearTimeout(modalDelayRef.current);
      window.clearTimeout(inspectRevealTimerRef.current);
      blowDetectorRef.current?.stop();

      if (propId === 'cake') {
        if (!stateRef.current.finaleUnlocked) {
          engineRef.current?.triggerPropAnimation('cake');
          sfx.playPop();
          showToast(`Open all ${TOTAL_MEMORIES} memories first (${stateRef.current.visitedCount} / ${TOTAL_MEMORIES})`);
          return;
        }
        setBouquetOpen(false);
        setInspectProp(null);
        setEnvelopeMemoryId(null);
        setOpenMemoryId(null);
        setMusicModalOpen(false);
        setActiveProp('cake');
        setCakeFocused(true);
        engineRef.current?.focusOnProp('cake');
        if (stateRef.current.finaleStage === 'extinguished' || stateRef.current.finaleStage === 'letter') {
          setFinaleStage('letter');
        } else {
          setFinaleStage('ready');
        }
        sfx.playChime(659.25);
        return;
      }

      setCakeFocused(false);
      setActiveProp(propId);
      setEnvelopeMemoryId(null);

      if (propId === 'vinyl') {
        setBouquetOpen(false);
        setInspectProp(null);
        setOpenMemoryId(null);
        engineRef.current?.focusOnProp('vinyl');
        engineRef.current?.triggerPropAnimation('vinyl');
        sfx.playChime(523.25);
        modalDelayRef.current = window.setTimeout(() => {
          setMusicModalOpen(true);
        }, 280);
        return;
      }

      setMusicModalOpen(false);

      // Daisies -> Center-stage wrapped 3D bouquet overlay (desk camera NEVER zooms!)
      if (propId === 'daisies') {
        setInspectProp(null);
        setOpenMemoryId(null);
        engineRef.current?.triggerPropAnimation('daisies');
        setBouquetOpen(true);
        return;
      }

      setBouquetOpen(false);

      // Five 3D-inspected keepsakes (Coffee, Rubik's, Cards, Ping Pong, Takoyaki)
      if (isInspectMemoryId(propId)) {
        setOpenMemoryId(null);
        setInspectProp(propId);
        setCoffeeProgress(0);
        setRubiksMoveIndex(0);
        setCardsDealt(false);
        setPingPongBounces(0);
        setTakoyakiLeft(4);
        engineRef.current?.enterInspectMode(propId);
        if (propId === 'coffee') {
          sfx.playIceClink();
        } else if (propId === 'rubiks') {
          sfx.playCubeClack();
        } else if (propId === 'pingpong') {
          sfx.playPingPongTok(0);
        } else if (propId === 'takoyaki') {
          sfx.playPop();
        } else {
          sfx.playPop();
        }
        return;
      }

      // Three Photo Keepsakes (Miata, Champy, Us) -> Paperclipped Polaroid Scratch-Paper Letter
      setInspectProp(null);
      engineRef.current?.focusOnProp(propId);
      engineRef.current?.triggerPropAnimation(propId);
      if (propId === 'miata') {
        sfx.playPop();
      } else if (propId === 'champy') {
        sfx.playPurrChime();
      } else {
        sfx.playChime(587.33);
      }

      markVisited(propId);
      modalDelayRef.current = window.setTimeout(() => {
        setOpenMemoryId(propId);
      }, 340);
    },
    [showToast, markVisited],
  );

  // Keep latest callbacks in refs so DioramaEngine mounts cleanly once
  const selectPropRef = useRef(handleSelectProp);
  selectPropRef.current = handleSelectProp;
  const inspectActionRef = useRef(handleInspectAction);
  inspectActionRef.current = handleInspectAction;

  // Mount isolated WebGL2 DioramaEngine once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new DioramaEngine(host, {
      onPropSelected: (propId) => selectPropRef.current(propId),
      onPropHovered: (propId) => setHoveredProp(propId),
      onInspectAction: (propId) => inspectActionRef.current(propId),
    });
    engineRef.current = engine;

    if (initialUnlocked) {
      engine.setLightingMode('twilight');
      engine.setCakeUnlocked(true);
    }

    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(letterTimerRef.current);
      window.clearTimeout(modalDelayRef.current);
      window.clearTimeout(inspectRevealTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for DeviceMotion phone shakes strictly while inspecting Iced Coffee
  useEffect(() => {
    if (inspectProp !== 'coffee') return;
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      if (stateRef.current.inspectProp !== 'coffee') return;
      if (stateRef.current.coffeeProgress >= 1 || stateRef.current.envelopeMemoryId || stateRef.current.openMemoryId) {
        return;
      }

      const acc = e.acceleration;
      const accG = e.accelerationIncludingGravity;
      let spike = 0;

      if (acc && acc.x !== null && acc.y !== null && acc.z !== null) {
        spike = Math.hypot(acc.x, acc.y, acc.z);
      } else if (accG && accG.x !== null && accG.y !== null && accG.z !== null) {
        spike = Math.abs(Math.hypot(accG.x, accG.y, accG.z) - 9.81);
      }

      const now = performance.now();
      if (spike > 9.5 && now - lastShakeAtRef.current > 210) {
        lastShakeAtRef.current = now;
        const step = Math.min(0.32, Math.max(0.18, spike / 48));
        advanceCoffeeMix(step, Math.min(1.3, spike / 14));
      }
    };

    window.addEventListener('devicemotion', onDeviceMotion);
    return () => window.removeEventListener('devicemotion', onDeviceMotion);
  }, [inspectProp, advanceCoffeeMix]);

  // Temporarily disable Three.js OrbitControls whenever any modal, bouquet stage, envelope, or intro is open
  // so canvas touch handlers never block vertical mobile scrolling or bouquet rotation
  useEffect(() => {
    const controlsLocked =
      !introDismissed ||
      bouquetOpen ||
      Boolean(openMemoryId) ||
      Boolean(envelopeMemoryId) ||
      musicModalOpen ||
      finaleStage === 'letter';
    engineRef.current?.setControlsEnabled(!controlsLocked);
  }, [introDismissed, bouquetOpen, openMemoryId, envelopeMemoryId, musicModalOpen, finaleStage]);

  // Sync lighting mode to Three.js engine, document body, and iOS Safari theme-color
  useEffect(() => {
    engineRef.current?.setLightingMode(lightingMode);
    const bgHex = lightingMode === 'twilight' ? '#222133' : '#F5ECE4';
    document.body.style.backgroundColor = bgHex;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', bgHex);
    }
  }, [lightingMode]);

  // Frosted-glass Intro tap: silently unlock Web Audio, request DeviceMotion permission non-blockingly, and glide camera down
  const handleEnterFromIntro = useCallback(() => {
    sfx.unlock();

    try {
      const DME = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (DME && typeof DME.requestPermission === 'function') {
        DME.requestPermission().catch(() => {
          // Denied or unavailable — quiet 3-tap fallback handles Coffee cleanly
        });
      }
    } catch {
      // Unsupported browser — continue smoothly
    }

    setIntroDismissed(true);
    engineRef.current?.enterDeskFromIntro();
  }, []);

  const handleCloseBouquet = useCallback(() => {
    setBouquetOpen(false);
    setActiveProp(null);
    triggerFinaleUnlockIfReady(stateRef.current.visitedCount);
  }, [triggerFinaleUnlockIfReady]);

  const handleBouquetOpenLetter = useCallback(() => {
    setBouquetOpen(false);
    sfx.playChime(659.25);
    launchEnvelopeReveal('daisies');
  }, [launchEnvelopeReveal]);

  const handleBouquetRevealSound = useCallback(() => {
    sfx.playMagicChime();
  }, []);

  const handleBackToDeskFromInspect = useCallback(() => {
    window.clearTimeout(inspectRevealTimerRef.current);
    setInspectProp(null);
    setEnvelopeMemoryId(null);
    setActiveProp(null);
    engineRef.current?.exitInspectMode();
    triggerFinaleUnlockIfReady(stateRef.current.visitedCount);
  }, [triggerFinaleUnlockIfReady]);

  const handleReadLetterDirect = useCallback(() => {
    if (!inspectProp) return;
    window.clearTimeout(inspectRevealTimerRef.current);
    setOpenMemoryId(inspectProp);
  }, [inspectProp]);

  const handleEnvelopeAnimationComplete = useCallback(() => {
    const targetId = stateRef.current.envelopeMemoryId;
    setEnvelopeMemoryId(null);
    if (targetId) {
      setOpenMemoryId(targetId);
    }
  }, []);

  const handleCloseMemory = useCallback(() => {
    const wasInspecting = Boolean(stateRef.current.inspectProp);
    const wasDaisies = stateRef.current.openMemoryId === 'daisies';
    setOpenMemoryId(null);
    setEnvelopeMemoryId(null);
    setInspectProp(null);
    setActiveProp(null);
    // Keep main desk camera calm if returning from Daisies bouquet flow; return smoothly to overview otherwise
    if (!wasDaisies || wasInspecting) {
      engineRef.current?.focusOverview();
    }
    triggerFinaleUnlockIfReady(stateRef.current.visitedCount);
  }, [triggerFinaleUnlockIfReady]);

  const handleNavigateMemory = useCallback(
    (nextId: MemoryId) => {
      setBouquetOpen(false);
      setInspectProp(null);
      setEnvelopeMemoryId(null);
      setActiveProp(nextId);
      setOpenMemoryId(nextId);
      if (nextId !== 'daisies') {
        engineRef.current?.focusOnProp(nextId);
      }
      engineRef.current?.triggerPropAnimation(nextId);
      sfx.playChime(587.33);
      markVisited(nextId);
    },
    [markVisited],
  );

  const handleCloseMusicModal = useCallback(() => {
    setMusicModalOpen(false);
    setActiveProp(null);
    engineRef.current?.focusOverview();
  }, []);

  const handleResetOverview = useCallback(() => {
    window.clearTimeout(inspectRevealTimerRef.current);
    blowDetectorRef.current?.stop();
    setBouquetOpen(false);
    setInspectProp(null);
    setEnvelopeMemoryId(null);
    setOpenMemoryId(null);
    setMusicModalOpen(false);
    setCakeFocused(false);
    setActiveProp(null);
    if (finaleStage === 'wishing') {
      setFinaleStage('ready');
    }
    engineRef.current?.focusOverview();
  }, [finaleStage]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sfx.setMuted(next);
      musicRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleLighting = useCallback(() => {
    setLightingMode((prev) => (prev === 'twilight' ? 'day' : 'twilight'));
    sfx.playPop();
  }, []);

  // Must invoke MicBlowDetector.start() synchronously from the button click for iOS Safari
  const handleStartWish = useCallback(() => {
    setLightingMode('twilight');
    engineRef.current?.setLightingMode('twilight');
    setFinaleStage('wishing');
    setBlowState({ intensity: 0, progress: 0, micStatus: 'calibrating' });
    void blowDetectorRef.current?.start().then(() => {
      musicRef.current?.ensurePlayingIfActive();
    });
  }, []);

  const handleHoldBlowChange = useCallback((holding: boolean) => {
    blowDetectorRef.current?.setHoldBlowing(holding);
  }, []);

  const handleCancelWish = useCallback(() => {
    blowDetectorRef.current?.stop();
    musicRef.current?.ensurePlayingIfActive();
    engineRef.current?.setCakeBreath(0);
    setCakeFocused(false);
    setActiveProp(null);
    setFinaleStage('ready');
    engineRef.current?.focusOverview();
  }, []);

  const handleRelightCandle = useCallback(() => {
    window.clearTimeout(letterTimerRef.current);
    blowDetectorRef.current?.stop();
    musicRef.current?.ensurePlayingIfActive();
    engineRef.current?.relightCake();
    setLightingMode('twilight');
    engineRef.current?.setLightingMode('twilight');
    engineRef.current?.focusOnProp('cake');
    setActiveProp('cake');
    setCakeFocused(true);
    setFinaleStage('ready');
    setBlowState({ intensity: 0, progress: 0, micStatus: 'idle' });
    sfx.playUnlockShimmer();
  }, []);

  const handleCloseLetter = useCallback(() => {
    setFinaleStage('extinguished');
    setCakeFocused(false);
    setActiveProp(null);
    engineRef.current?.focusOverview();
  }, []);

  const currentTrack = PLAYLIST.find((t) => t.id === musicState.currentTrackId) ?? PLAYLIST[0];
  const openMemory = openMemoryId ? MEMORY_MAP[openMemoryId] : null;
  const envelopeLabel = envelopeMemoryId ? MEMORY_MAP[envelopeMemoryId].title : undefined;

  return (
    <main className="ios-no-callout relative h-[100dvh] w-screen overflow-hidden">
      {/* Dedicated isolated WebGL2 container (never re-rendered by React state updates) */}
      <div
        ref={canvasHostRef}
        className="ios-no-callout fixed inset-0 h-full w-full touch-none"
        aria-label="Interactive 3D birthday tabletop diorama"
      />

      {/* Sleek Frosted-Glass Intro Curtain (Audio & DeviceMotion Gesture Unlock) */}
      <IntroOverlay onEnter={handleEnterFromIntro} />

      {/* Minimal Semantic HUD & 10-Tab Bottom Switcher (hidden during Intro, Bouquet Stage, or 3D Inspect Mode) */}
      <HudOverlay
        visible={introDismissed && !inspectProp && !bouquetOpen}
        visitedIds={visitedIds}
        activeProp={activeProp}
        hoveredProp={hoveredProp}
        lightingMode={lightingMode}
        finaleUnlocked={finaleUnlocked}
        muted={muted}
        dockCollapsed={dockCollapsed}
        isPlayingMusic={musicState.isPlaying}
        currentTrack={currentTrack}
        toastMessage={toastMessage}
        onSelectProp={handleSelectProp}
        onResetOverview={handleResetOverview}
        onToggleMute={handleToggleMute}
        onToggleLighting={handleToggleLighting}
        onToggleDock={() => setDockCollapsed((c) => !c)}
        onTogglePlayPause={() => musicRef.current?.togglePlay()}
        onOpenVinylModal={() => handleSelectProp('vinyl')}
      />

      {/* Dedicated Center-Stage Wrapped 3D Daisy Bouquet Modal with Shine-Shine Reveal */}
      <BouquetStageModal
        open={bouquetOpen}
        lightingMode={lightingMode}
        onClose={handleCloseBouquet}
        onOpenLetter={handleBouquetOpenLetter}
        onRevealSound={handleBouquetRevealSound}
      />

      {/* Reusable 3D Inspect Stage HUD for Coffee, Rubik's Cube, Card Stack, Ping Pong & Takoyaki */}
      <InspectOverlay
        inspectId={inspectProp && !envelopeMemoryId && !openMemoryId ? inspectProp : null}
        lightingMode={lightingMode}
        isVisited={inspectProp ? visitedIds.has(inspectProp) : false}
        coffeeProgress={coffeeProgress}
        rubiksMoveIndex={rubiksMoveIndex}
        cardsDealt={cardsDealt}
        pingPongBounces={pingPongBounces}
        takoyakiLeft={takoyakiLeft}
        onBackToDesk={handleBackToDeskFromInspect}
        onReadLetterDirect={handleReadLetterDirect}
        onCoffeeTapMix={() => advanceCoffeeMix(0.34, 1.0)}
        onRubiksTurnMove={handleRubiksTurn}
        onCardsDeal={handleCardsDeal}
        onPingPongBounce={handlePingPongBounce}
        onTakoyakiEat={handleTakoyakiEat}
      />

      {/* Reusable Sealed Cream Envelope -> Scratch-Paper Letter Unfolding Transition */}
      <EnvelopeLetter
        visible={Boolean(envelopeMemoryId)}
        label={envelopeLabel}
        onAnimationComplete={handleEnvelopeAnimationComplete}
      />

      {/* Scratch-Paper Stationery Letter Modal with Paperclipped Natural-Aspect Flippable Polaroids */}
      <MemoryModal
        memory={openMemory}
        onClose={handleCloseMemory}
        onNavigate={handleNavigateMemory}
        onFlipSound={() => sfx.playPop()}
      />

      {/* Vinyl Turntable Song Selection Modal */}
      <MusicModal
        open={musicModalOpen}
        musicState={musicState}
        onClose={handleCloseMusicModal}
        onSelectTrack={(id) => {
          void musicRef.current?.playTrack(id);
          sfx.playPop();
        }}
        onTogglePlay={() => musicRef.current?.togglePlay()}
        onPrev={() => musicRef.current?.prev()}
        onNext={() => musicRef.current?.next()}
        onVolumeChange={(v) => musicRef.current?.setVolume(v)}
      />

      {/* 22nd Birthday Cake Wish Prompt, Breath Meter & Text-Only Scratch-Paper Finale Letter */}
      <FinaleOverlay
        stage={finaleStage}
        cakeFocused={cakeFocused}
        blowState={blowState}
        onStartWish={handleStartWish}
        onHoldBlowChange={handleHoldBlowChange}
        onCancelWish={handleCancelWish}
        onRelight={handleRelightCandle}
        onCloseLetter={handleCloseLetter}
      />
    </main>
  );
}
