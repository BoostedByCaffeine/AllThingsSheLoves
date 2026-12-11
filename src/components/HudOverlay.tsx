import { ChevronDown, ChevronUp, Disc3, Moon, Pause, Play, Sun, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MEMORIES, TOTAL_MEMORIES, type LightingMode, type MemoryId, type PropId } from '../data/memories';
import type { PlaylistTrack } from '../data/playlist';

interface HudOverlayProps {
  visible: boolean;
  visitedIds: Set<MemoryId>;
  hoveredProp: PropId | null;
  lightingMode: LightingMode;
  finaleUnlocked: boolean;
  muted: boolean;
  isPlayingMusic: boolean;
  currentTrack: PlaylistTrack;
  toastMessage: string | null;
  onResetOverview: () => void;
  onToggleMute: () => void;
  onToggleLighting: () => void;
  onTogglePlayPause: () => void;
  onOpenVinylModal: () => void;
}

const PROP_LABELS: Record<PropId, string> = {
  miata: 'Miata',
  coffee: 'Coffee',
  daisies: 'Daisies',
  champy: 'Champy',
  rubiks: "Rubik's Cube",
  cards: 'Card Games',
  pingpong: 'Ping Pong',
  takoyaki: 'Takoyaki',
  photo: 'Us',
  vinyl: 'Turntable',
  cake: 'Birthday Cake',
};

export function HudOverlay({
  visible,
  visitedIds,
  hoveredProp,
  lightingMode,
  finaleUnlocked,
  muted,
  isPlayingMusic,
  currentTrack,
  toastMessage,
  onResetOverview,
  onToggleMute,
  onToggleLighting,
  onTogglePlayPause,
  onOpenVinylModal,
}: HudOverlayProps) {
  const [listExpanded, setListExpanded] = useState(false);

  // Close the read-only discovery list cleanly whenever HUD hides (e.g., entering a letter or inspect stage)
  useEffect(() => {
    if (!visible) {
      setListExpanded(false);
    }
  }, [visible]);

  if (!visible) return null;

  const isTwilight = lightingMode === 'twilight';
  const visitedCount = visitedIds.size;
  const discoveredMemories = MEMORIES.filter((m) => visitedIds.has(m.id));

  const textPrimary = isTwilight ? 'text-[#F6EFEA]' : 'text-[#2B2523]';
  const textMuted = isTwilight ? 'text-[#D0CADB]' : 'text-[#6A5D55]';
  const surfaceClass = isTwilight
    ? 'bg-[#26253A]/95 border-[#3E3C5C] text-[#F6EFEA]'
    : 'bg-[#FCF9F5]/95 border-[#E5DBD0] text-[#2B2523]';
  const iconButtonClass = isTwilight
    ? 'border-[#3E3C5C] bg-[#26253A]/95 text-[#F6EFEA] hover:bg-[#33314D]'
    : 'border-[#E5DBD0] bg-[#FCF9F5]/95 text-[#2B2523] hover:bg-[#F3ECE3]';
  const dividerClass = isTwilight ? 'bg-[#3E3C5C]' : 'bg-[#E8DFD4]';

  const hoveredLabel = hoveredProp ? PROP_LABELS[hoveredProp] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-4 pt-safe pb-safe sm:px-6">
      {/* Single-Line Baseline Header with Adaptive Espresso / Cream Contrast */}
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResetOverview}
            className={`pointer-events-auto text-left font-display text-[clamp(1.2rem,5vw,1.75rem)] font-semibold leading-none tracking-tight whitespace-nowrap shrink-0 transition-colors duration-300 ${textPrimary} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C86D5C] cursor-pointer`}
          >
            All Things She Loves
          </button>

          <div className="pointer-events-auto flex items-center gap-2 shrink-0 sm:gap-2.5">
            {/* Unboxed single-line memory progress counter */}
            <span
              className={`text-xs font-medium tabular-nums tracking-wide whitespace-nowrap shrink-0 transition-colors duration-300 ${textMuted}`}
              aria-label={`${visitedCount} of ${TOTAL_MEMORIES} memories opened`}
            >
              {visitedCount} / {TOTAL_MEMORIES}
            </span>

            {/* Subtle Day / Twilight mood toggle once unlocked */}
            {finaleUnlocked && (
              <button
                type="button"
                onClick={onToggleLighting}
                aria-label={isTwilight ? 'Switch to daylight mood' : 'Switch to twilight mood'}
                className={`inline-flex h-9 min-w-[36px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-2.5 ${iconButtonClass}`}
              >
                {isTwilight ? (
                  <Sun className="h-3.5 w-3.5 text-[#F5C97B]" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#5B6C8F]" />
                )}
                <span className="hidden sm:inline">{isTwilight ? 'Daylight' : 'Twilight'}</span>
              </button>
            )}

            {/* Sound effects / audio mute toggle */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${iconButtonClass}`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Clean single-line subtitle + optional active music strip */}
        <div className="flex items-center justify-between gap-3">
          <p className={`truncate text-xs transition-colors duration-300 ${textMuted}`}>
            {hoveredLabel
              ? `Inspect ${hoveredLabel}`
              : finaleUnlocked
                ? 'Tap the cake to make a wish'
                : 'Drag to orbit · Tap a keepsake'}
          </p>

          {isPlayingMusic && (
            <div
              className={`pointer-events-auto flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs shrink-0 transition-colors ${surfaceClass}`}
            >
              <button
                type="button"
                onClick={onOpenVinylModal}
                className="flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:opacity-80"
              >
                <Disc3 className="h-3.5 w-3.5 animate-vinyl-spin" style={{ color: currentTrack.vinylColor }} />
                <span className="max-w-[96px] truncate font-medium sm:max-w-[130px]">{currentTrack.title}</span>
              </button>
              <span className="opacity-35" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={onTogglePlayPause}
                aria-label={isPlayingMusic ? 'Pause music' : 'Play music'}
                className="inline-flex h-6 w-6 items-center justify-center rounded cursor-pointer hover:opacity-75"
              >
                {isPlayingMusic ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Gentle Toast Notice */}
      {toastMessage && (
        <div className="pointer-events-none flex justify-center px-2">
          <div
            role="status"
            className={`rounded-lg border px-4 py-2 text-xs font-medium shadow-sm sm:text-sm ${surfaceClass}`}
          >
            {toastMessage}
          </div>
        </div>
      )}

      {/* Compact Bottom Discovery Progress Tracker (Read-Only List of Interacted Items, Zero Shortcuts) */}
      <footer className="flex flex-col items-center">
        {listExpanded && (
          <section
            aria-label="Discovered keepsakes"
            className={`pointer-events-auto mb-2 w-full max-w-[340px] rounded-xl border px-4 py-3.5 shadow-md transition-colors ${surfaceClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11.5px] font-medium ${textMuted}`}>Discovered keepsakes</span>
              <span className={`text-[11.5px] font-medium tabular-nums ${textMuted}`}>
                {visitedCount} / {TOTAL_MEMORIES}
              </span>
            </div>

            <div className={`my-2.5 h-px w-full ${dividerClass}`} aria-hidden="true" />

            {discoveredMemories.length === 0 ? (
              <p className={`text-xs leading-relaxed ${textMuted}`}>
                Tap keepsakes on the table to discover each memory.
              </p>
            ) : (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed">
                {discoveredMemories.map((memory, idx) => (
                  <span key={memory.id} className="inline-flex items-center gap-2">
                    <span className="font-medium">{memory.navLabel}</span>
                    {idx < discoveredMemories.length - 1 && (
                      <span aria-hidden="true" className="opacity-35">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </p>
            )}

            {finaleUnlocked && (
              <p className={`mt-2.5 text-[11px] ${textMuted}`}>
                All {TOTAL_MEMORIES} memories discovered · Tap the cake to make a wish
              </p>
            )}
          </section>
        )}

        <button
          type="button"
          onClick={() => setListExpanded((prev) => !prev)}
          aria-expanded={listExpanded}
          aria-label={listExpanded ? 'Hide interacted items list' : 'Show interacted items list'}
          className={`pointer-events-auto inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceClass} ${
            isTwilight ? 'hover:bg-[#33314D]' : 'hover:bg-[#F3ECE3]'
          }`}
        >
          <span className="tabular-nums">
            {visitedCount} out of {TOTAL_MEMORIES} items interacted
          </span>
          {listExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 opacity-75" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 opacity-75" />
          )}
        </button>
      </footer>
    </div>
  );
}
