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
  private missingTracks = new Set<string>();

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';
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

    this.audio.addEventListener('error', () => {
      // Missing .mp3 safeguard: keep vinyl spinning in silent preview mode with zero console crashes
      this.missingTracks.add(this.state.currentTrackId);
      if (this.state.isPlaying) {
        this.state = { ...this.state, isPreviewMode: true };
        this.emit();
      }
    });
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

    this.state = {
      ...this.state,
      currentTrackId: track.id,
      isPlaying: true,
      isPreviewMode: this.missingTracks.has(track.id),
    };
    this.emit();

    if (this.missingTracks.has(track.id)) {
      this.audio.pause();
      return;
    }

    try {
      // Probe gently via HEAD before binding src to avoid noisy console media errors when .mp3 is absent
      const res = await fetch(track.src, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || contentType.includes('text/html')) {
        this.missingTracks.add(track.id);
        this.audio.pause();
        this.state = { ...this.state, isPreviewMode: true };
        this.emit();
        return;
      }

      if (this.audio.getAttribute('data-track-id') !== track.id) {
        this.audio.src = track.src;
        this.audio.setAttribute('data-track-id', track.id);
      }
      this.audio.volume = this.state.muted ? 0 : this.state.volume;
      await this.audio.play();
      this.state = { ...this.state, isPreviewMode: false };
      this.emit();
    } catch {
      this.missingTracks.add(track.id);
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
    this.audio.pause();
    this.audio.src = '';
    this.listeners.clear();
  }
}
