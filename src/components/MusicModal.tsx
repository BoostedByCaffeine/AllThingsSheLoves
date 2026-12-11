import { Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { MusicPlayerState } from '../audio/musicPlayer';
import { PLAYLIST } from '../data/playlist';

interface MusicModalProps {
  open: boolean;
  musicState: MusicPlayerState;
  onClose: () => void;
  onSelectTrack: (id: string) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onVolumeChange: (volume: number) => void;
}

export function MusicModal({
  open,
  musicState,
  onClose,
  onSelectTrack,
  onTogglePlay,
  onPrev,
  onNext,
  onVolumeChange,
}: MusicModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeTrack = PLAYLIST.find((t) => t.id === musicState.currentTrackId) ?? PLAYLIST[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4 pt-safe pb-safe backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vinyl-modal-title"
      onClick={onClose}
    >
      <div
        className="paper-surface ios-scroll w-full max-w-[420px] max-h-[85dvh] overflow-y-auto rounded-2xl border border-[#E5DBCF] p-5 text-[#2B2523] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#7A6C63]">Vinyl Turntable</p>
            <h2 id="vinyl-modal-title" className="font-display text-2xl font-semibold text-[#2B2523]">
              Now Playing
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close turntable"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5E524B] transition-colors hover:bg-[#EFE7DC] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Spinning Mini-Vinyl Graphic + Current Song */}
        <div className="mt-5 flex items-center gap-4 border-y border-[#E8DFD4] py-5">
          <div className="relative h-20 w-20 shrink-0">
            <div
              className={`flex h-full w-full items-center justify-center rounded-full bg-[#1C1B1F] shadow-md ${
                musicState.isPlaying ? 'animate-vinyl-spin' : 'animate-vinyl-paused'
              }`}
              style={{
                backgroundImage:
                  'repeating-radial-gradient(circle at center, #1C1B1F 0px, #1C1B1F 3px, #2A282E 4px, #1C1B1F 5px)',
              }}
            >
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#FCF9F5]/80 transition-colors duration-300"
                style={{ backgroundColor: activeTrack.vinylColor }}
              >
                <div className="h-2 w-2 rounded-full bg-[#FCF9F5]" />
              </div>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-2xl font-semibold leading-tight text-[#2B2523]">
              {activeTrack.title}
            </p>
            <p className="mt-0.5 truncate text-xs text-[#6A5D55]">{activeTrack.artist}</p>

            {/* Transport Controls */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous song"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DBCF] text-[#4C413C] transition-colors hover:bg-[#EFE7DC] cursor-pointer"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={musicState.isPlaying ? 'Pause' : 'Play'}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2B2523] px-4 text-xs font-medium text-[#FCF9F5] transition-colors hover:bg-[#413835] cursor-pointer"
              >
                {musicState.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{musicState.isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next song"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DBCF] text-[#4C413C] transition-colors hover:bg-[#EFE7DC] cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Selectable Playlist Tracks */}
        <div className="mt-4 space-y-1.5">
          {PLAYLIST.map((track, idx) => {
            const isSelected = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#EFE7DC] text-[#2B2523]'
                    : 'text-[#4A403B] hover:bg-[#F5EFE6]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-black/10"
                    style={{ backgroundColor: track.vinylColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{track.title}</p>
                    <p className="truncate text-xs text-[#7A6C63]">{track.artist}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-[#7A6C63]">
                  {isSelected && musicState.isPlaying ? 'Spinning' : `0${idx + 1}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Volume Slider */}
        <div className="mt-5 flex items-center gap-3 border-t border-[#E8DFD4] pt-4">
          <Volume2 className="h-4 w-4 shrink-0 text-[#7A6C63]" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={musicState.volume}
            aria-label="Turntable volume"
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="editorial-slider w-full"
          />
          <span className="w-8 text-right text-xs tabular-nums text-[#7A6C63]">
            {Math.round(musicState.volume * 100)}%
          </span>
        </div>

        {/* Quiet Missing-File Safeguard Note */}
        {musicState.isPreviewMode && (
          <p className="mt-4 rounded-lg bg-[#F3ECE3] px-3 py-2 text-center text-[11.5px] text-[#6E6058]">
            Audio file not imported yet — ready for .mp3 drop-in
          </p>
        )}
      </div>
    </div>
  );
}
