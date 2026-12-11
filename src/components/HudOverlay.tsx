import { ChevronDown, ChevronUp, Disc3, Moon, Pause, Play, Sun, Volume2, VolumeX } from 'lucide-react';
import { TOTAL_MEMORIES, type LightingMode, type MemoryId, type PropId } from '../data/memories';
import type { PlaylistTrack } from '../data/playlist';

interface HudOverlayProps {
  visible: boolean;
  visitedIds: Set<MemoryId>;
  activeProp: PropId | null;
  hoveredProp: PropId | null;
  lightingMode: LightingMode;
  finaleUnlocked: boolean;
  muted: boolean;
  dockCollapsed: boolean;
  isPlayingMusic: boolean;
  currentTrack: PlaylistTrack;
  toastMessage: string | null;
  onSelectProp: (propId: PropId) => void;
  onResetOverview: () => void;
  onToggleMute: () => void;
  onToggleLighting: () => void;
  onToggleDock: () => void;
  onTogglePlayPause: () => void;
  onOpenVinylModal: () => void;
}

const DOCK_ITEMS: Array<{ id: PropId; label: string; isMemory?: boolean }> = [
  { id: 'miata', label: 'Miata', isMemory: true },
  { id: 'coffee', label: 'Coffee', isMemory: true },
  { id: 'daisies', label: 'Daisies', isMemory: true },
  { id: 'champy', label: 'Champy', isMemory: true },
  { id: 'rubiks', label: "Rubik's", isMemory: true },
  { id: 'cards', label: 'Cards', isMemory: true },
  { id: 'pingpong', label: 'Ping Pong', isMemory: true },
  { id: 'takoyaki', label: 'Takoyaki', isMemory: true },
  { id: 'photo', label: 'Us', isMemory: true },
  { id: 'vinyl', label: 'Music' },
];

export function HudOverlay({
  visible,
  visitedIds,
  activeProp,
  hoveredProp,
  lightingMode,
  finaleUnlocked,
  muted,
  dockCollapsed,
  isPlayingMusic,
  currentTrack,
  toastMessage,
  onSelectProp,
  onResetOverview,
  onToggleMute,
  onToggleLighting,
  onToggleDock,
  onTogglePlayPause,
  onOpenVinylModal,
}: HudOverlayProps) {
  if (!visible) return null;

  const isTwilight = lightingMode === 'twilight';
  const visitedCount = visitedIds.size;

  const textPrimary = isTwilight ? 'text-[#F6EFEA]' : 'text-[#2B2523]';
  const textMuted = isTwilight ? 'text-[#D0CADB]' : 'text-[#6A5D55]';
  const dockBg = isTwilight
    ? 'bg-[#26253A]/95 border-[#3E3C5C] text-[#F6EFEA]'
    : 'bg-[#FCF9F5]/95 border-[#E5DBD0] text-[#2B2523]';
  const iconButtonClass = isTwilight
    ? 'border-[#3E3C5C] bg-[#26253A]/95 text-[#F6EFEA] hover:bg-[#33314D]'
    : 'border-[#E5DBD0] bg-[#FCF9F5]/95 text-[#2B2523] hover:bg-[#F3ECE3]';

  const hoveredLabel =
    hoveredProp === 'cake'
      ? 'Birthday Cake'
      : hoveredProp
        ? DOCK_ITEMS.find((i) => i.id === hoveredProp)?.label
        : null;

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
            {/* Unboxed single-line memory progress counter (0 / 7, excluding Music) */}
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
              className={`pointer-events-auto flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs shrink-0 transition-colors ${dockBg}`}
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
            className={`rounded-lg border px-4 py-2 text-xs font-medium shadow-sm sm:text-sm ${dockBg}`}
          >
            {toastMessage}
          </div>
        </div>
      )}

      {/* 8-Item Bottom Switcher with Right-Edge Mask Fade + Integrated Collapse Chevron */}
      <footer className="flex justify-center">
        {dockCollapsed ? (
          <button
            type="button"
            onClick={onToggleDock}
            aria-expanded="false"
            aria-label="Show navigation bar"
            className={`pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium shadow-sm transition-colors cursor-pointer ${dockBg}`}
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Explore</span>
          </button>
        ) : (
          <nav
            aria-label="Tabletop keepsakes"
            className={`pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center rounded-xl border p-1 shadow-sm ${dockBg}`}
          >
            <div className="no-scrollbar dock-scroll-mask flex items-center gap-0.5 overflow-x-auto pr-5 sm:gap-1 sm:pr-4">
              {DOCK_ITEMS.map((item) => {
                const isActive = activeProp === item.id;
                const isVisited = item.isMemory ? visitedIds.has(item.id as MemoryId) : false;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProp(item.id)}
                    className={`relative flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-3 sm:text-xs ${
                      isActive
                        ? isTwilight
                          ? 'bg-[#F6EFEA] text-[#222133]'
                          : 'bg-[#2B2523] text-[#FCF9F5]'
                        : isTwilight
                          ? 'text-[#DED8EA] hover:bg-[#34324E] hover:text-[#F6EFEA]'
                          : 'text-[#5C5049] hover:bg-[#EFE7DC] hover:text-[#2B2523]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isVisited && !isActive && (
                      <span
                        className={`text-[9.5px] ${isTwilight ? 'text-[#F0C189]' : 'text-[#A85F4B]'}`}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Integrated minimal collapse chevron on right edge */}
            <div
              className={`ml-0.5 flex items-center border-l pl-1 shrink-0 ${
                isTwilight ? 'border-[#3E3C5C]' : 'border-[#E5DBD0]'
              }`}
            >
              <button
                type="button"
                onClick={onToggleDock}
                aria-expanded="true"
                aria-label="Hide navigation bar"
                className={`inline-flex h-[38px] w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  isTwilight
                    ? 'text-[#CFC8DC] hover:bg-[#34324E] hover:text-[#F6EFEA]'
                    : 'text-[#6A5D55] hover:bg-[#EFE7DC] hover:text-[#2B2523]'
                }`}
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </nav>
        )}
      </footer>
    </div>
  );
}
