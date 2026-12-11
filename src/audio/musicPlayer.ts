import { PLAYLIST, type PlaylistTrack } from '../data/playlist';

export interface MusicPlayerState {
  currentTrackId: string;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  isPreviewMode: boolean;
}

type Listener = (state: MusicPlayerState) => void;

export class MusicPlayerController {
  private audio: HTMLAudioElement;
  private state: MusicPlayerState;
  private listeners = new Set<Listener>();
  private playRequestId = 0;
  private userPaused = true;
  private resumeTimer = 0;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.state = {
      currentTrackId: PLAYLIST[0].id,
      isPlaying: false,
      volume: 0.72,
      muted: false,
      isPreviewMode: false,
    };
    this.audio.volume = this.state.volume;

    this.audio.addEventListener('ended', () => {
      this.next();
    });

    this.audio.addEventListener('pause', () => {
      // Recover seamlessly if a browser or mobile OS audio-session switch (e.g. mic open/close)
      // briefly pauses the active track while the user did not request pause.
      if (this.state.isPlaying && !this.userPaused && !this.audio.ended) {
        this.scheduleResume();
      }
    });

    this.audio.addEventListener('error', () => {
      if (!this.audio.getAttribute('data-track-id')) return;
      if (this.state.isPlaying) {
        this.state = { ...this.state, isPreviewMode: true };
        this.emit();
      }
    });
  }

  private scheduleResume() {
    window.clearTimeout(this.resumeTimer);
    this.resumeTimer = window.setTimeout(() => {
      if (!this.state.isPlaying || this.userPaused || !this.audio.paused || this.audio.ended) return;
      this.audio.volume = this.state.muted ? 0 : this.state.volume;
      this.audio.play().catch(() => {
        this.resumeTimer = window.setTimeout(() => {
          if (!this.state.isPlaying || this.userPaused || !this.audio.paused || this.audio.ended) return;
          this.audio.play().catch(() => {});
        }, 320);
      });
    }, 140);
  }

  ensurePlayingIfActive() {
    if (!this.state.isPlaying || this.userPaused || this.audio.ended) return;
    if (this.audio.paused) {
      this.audio.volume = this.state.muted ? 0 : this.state.volume;
      this.audio.play().catch(() => {
        this.scheduleResume();
      });
    }
    // Follow-up check after OS audio routing settles (e.g., releasing getUserMedia stream)
    this.scheduleResume();
  }

  getState(): MusicPlayerState {
    return this.state;
  }

  getCurrentTrack(): PlaylistTrack {
    return PLAYLIST.find((t) => t.id === this.state.currentTrackId) ?? PLAYLIST[0];
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  async playTrack(id: string) {
    const track = PLAYLIST.find((t) => t.id === id);
    if (!track) return;

    const requestId = ++this.playRequestId;
    this.userPaused = false;
    window.clearTimeout(this.resumeTimer);

    this.state = {
      ...this.state,
      currentTrackId: track.id,
      isPlaying: true,
      isPreviewMode: false,
    };
    this.emit();

    try {
      if (this.audio.getAttribute('data-track-id') !== track.id) {
        this.audio.src = track.src;
        this.audio.setAttribute('data-track-id', track.id);
        this.audio.load();
      }
      this.audio.volume = this.state.muted ? 0 : this.state.volume;
      await this.audio.play();
      if (requestId !== this.playRequestId) return;
      this.state = { ...this.state, isPreviewMode: false };
      this.emit();
    } catch (err) {
      if (requestId !== this.playRequestId) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      this.state = { ...this.state, isPreviewMode: true };
      this.emit();
    }
  }

  togglePlay() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      void this.playTrack(this.state.currentTrackId);
    }
  }

  pause() {
    this.userPaused = true;
    window.clearTimeout(this.resumeTimer);
    this.audio.pause();
    if (this.state.isPlaying) {
      this.state = { ...this.state, isPlaying: false };
      this.emit();
    }
  }

  next() {
    const idx = PLAYLIST.findIndex((t) => t.id === this.state.currentTrackId);
    const nextTrack = PLAYLIST[(idx + 1) % PLAYLIST.length];
    void this.playTrack(nextTrack.id);
  }

  prev() {
    const idx = PLAYLIST.findIndex((t) => t.id === this.state.currentTrackId);
    const prevTrack = PLAYLIST[(idx - 1 + PLAYLIST.length) % PLAYLIST.length];
    void this.playTrack(prevTrack.id);
  }

  setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.state = { ...this.state, volume: clamped };
    this.audio.volume = this.state.muted ? 0 : clamped;
    this.emit();
  }

  setMuted(muted: boolean) {
    this.state = { ...this.state, muted };
    this.audio.volume = muted ? 0 : this.state.volume;
    this.emit();
  }

  dispose() {
    this.userPaused = true;
    window.clearTimeout(this.resumeTimer);
    this.audio.pause();
    this.audio.src = '';
    this.listeners.clear();
  }
}
