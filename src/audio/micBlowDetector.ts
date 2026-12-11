export interface BlowUpdate {
  intensity: number; // 0..1 instantaneous breath force
  progress: number; // 0..1 accumulated extinguish progress
  micStatus: 'idle' | 'calibrating' | 'listening' | 'denied';
}

export class MicBlowDetector {
  private audioCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private timeData: Uint8Array<ArrayBuffer> | null = null;
  private rafId = 0;

  private active = false;
  private extinguished = false;
  private holdingFallback = false;

  private micStatus: BlowUpdate['micStatus'] = 'idle';
  private calibrationElapsed = 0;
  private noiseFloorAccum = 0;
  private noiseFloorSamples = 0;
  private noiseFloor = 0.05;

  private blowIntensity = 0;
  private extinguishProgress = 0;
  private lastTick = 0;

  private onUpdate: (update: BlowUpdate) => void;
  private onExtinguish: () => void;

  constructor(onUpdate: (update: BlowUpdate) => void, onExtinguish: () => void) {
    this.onUpdate = onUpdate;
    this.onExtinguish = onExtinguish;
  }

  /**
   * Must be called directly inside the "Make a wish" click handler for iOS Safari compatibility.
   */
  async start(): Promise<void> {
    this.stop();
    this.active = true;
    this.extinguished = false;
    this.holdingFallback = false;
    this.blowIntensity = 0;
    this.extinguishProgress = 0;
    this.calibrationElapsed = 0;
    this.noiseFloorAccum = 0;
    this.noiseFloorSamples = 0;
    this.noiseFloor = 0.045;
    this.lastTick = performance.now();

    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone unavailable');
      }

      this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      // Disable browser voice processing so mobile browsers do not filter out blowing wind
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const source = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.45;
      source.connect(this.analyser);

      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.timeData = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
      this.micStatus = 'calibrating';
    } catch {
      this.micStatus = 'denied';
    }

    this.emitUpdate();
    this.loop();
  }

  setHoldBlowing(holding: boolean) {
    this.holdingFallback = holding;
    if (holding && !this.active && !this.extinguished) {
      this.active = true;
      this.lastTick = performance.now();
      this.loop();
    }
  }

  private sampleMicBreath(dt: number): number {
    if (!this.analyser || !this.audioCtx || !this.freqData || !this.timeData) return 0;

    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    // 1. Measure 80 Hz - 500 Hz low-frequency breath turbulence band
    const sampleRate = this.audioCtx.sampleRate || 44100;
    const binHz = sampleRate / this.analyser.fftSize;
    const minBin = Math.max(1, Math.floor(80 / binHz));
    const maxBin = Math.min(this.freqData.length - 1, Math.ceil(500 / binHz));

    let lowSum = 0;
    let binCount = 0;
    for (let i = minBin; i <= maxBin; i++) {
      lowSum += this.freqData[i] / 255;
      binCount++;
    }
    const lowEnergy = binCount > 0 ? lowSum / binCount : 0;

    // 2. Measure time-domain RMS amplitude
    let sqSum = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const centered = (this.timeData[i] - 128) / 128;
      sqSum += centered * centered;
    }
    const rms = Math.sqrt(sqSum / this.timeData.length);

    const rawLevel = lowEnergy * 0.65 + rms * 1.45;

    // Calibrate ambient noise floor over the first 300ms
    if (this.calibrationElapsed < 0.3) {
      this.calibrationElapsed += dt;
      this.noiseFloorAccum += rawLevel;
      this.noiseFloorSamples++;
      this.noiseFloor = Math.max(0.03, (this.noiseFloorAccum / Math.max(1, this.noiseFloorSamples)) * 1.3);
      if (this.calibrationElapsed >= 0.3) {
        this.micStatus = 'listening';
      }
      return 0;
    }

    const aboveFloor = Math.max(0, rawLevel - this.noiseFloor);
    return Math.min(1, aboveFloor / 0.24);
  }

  private loop = () => {
    if (!this.active) return;

    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTick) / 1000));
    this.lastTick = now;

    const micForce = this.sampleMicBreath(dt);
    const holdForce = this.holdingFallback ? 0.92 : 0;
    const targetIntensity = Math.max(micForce, holdForce);

    // Responsive smoothing for flame physics
    const smoothing = 1 - Math.exp(-12 * dt);
    this.blowIntensity += (targetIntensity - this.blowIntensity) * smoothing;

    // Accumulate extinguish progress when blowIntensity > 0.42 (~0.65s sustained)
    if (this.blowIntensity > 0.42) {
      const rate = (1 / 0.65) * (0.75 + this.blowIntensity * 0.45);
      this.extinguishProgress = Math.min(1, this.extinguishProgress + rate * dt);
    } else {
      // Gentle decay when pausing between breaths
      this.extinguishProgress = Math.max(0, this.extinguishProgress - 0.55 * dt);
    }

    this.emitUpdate();

    if (this.extinguishProgress >= 1 && !this.extinguished) {
      this.extinguished = true;
      this.stop();
      this.onExtinguish();
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private emitUpdate() {
    this.onUpdate({
      intensity: this.blowIntensity,
      progress: this.extinguishProgress,
      micStatus: this.micStatus,
    });
  }

  stop() {
    this.active = false;
    this.holdingFallback = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.freqData = null;
    this.timeData = null;
    this.blowIntensity = 0;
    this.micStatus = 'idle';
  }
}
