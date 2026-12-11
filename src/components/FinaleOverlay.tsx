import { Flame, Mic, Wind, X } from 'lucide-react';
import { useEffect, useId } from 'react';
import type { BlowUpdate } from '../audio/micBlowDetector';
import { FINALE_LETTER, type FinaleStage } from '../data/memories';

interface FinaleOverlayProps {
  stage: FinaleStage;
  cakeFocused: boolean;
  blowState: BlowUpdate;
  onStartWish: () => void;
  onHoldBlowChange: (holding: boolean) => void;
  onCancelWish: () => void;
  onRelight: () => void;
  onCloseLetter: () => void;
}

export function FinaleOverlay({
  stage,
  cakeFocused,
  blowState,
  onStartWish,
  onHoldBlowChange,
  onCancelWish,
  onRelight,
  onCloseLetter,
}: FinaleOverlayProps) {
  const grainFilterId = useId().replace(/:/g, '');

  useEffect(() => {
    if (stage !== 'letter') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseLetter();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, onCloseLetter]);

  // 1. Focused on unlocked cake before tapping "Make a wish"
  if (stage === 'ready' && cakeFocused) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)]">
        <div className="pointer-events-auto w-full max-w-[360px] rounded-2xl border border-[#3E3C5C] bg-[#26253A]/95 p-5 text-center text-[#F6EFEA] shadow-2xl">
          <p className="font-display text-2xl font-semibold text-[#FFF4E4]">Happy 22nd, Beb</p>
          <p className="mt-1 text-xs leading-relaxed text-[#CFC9DC]">
            Close your eyes, make a wish, and blow out your birthday candle.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onCancelWish}
              className="min-h-[42px] rounded-lg border border-[#3E3B57] px-3.5 py-2 text-xs font-medium text-[#D6D0E2] transition-colors hover:bg-[#312F47] cursor-pointer"
            >
              Not yet
            </button>
            <button
              type="button"
              onClick={onStartWish}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E8A56A] px-5 py-2 text-xs font-semibold text-[#1E1A22] transition-colors hover:bg-[#F2B67D] whitespace-nowrap cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              <span>Make a wish</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Active microphone listening + hold-to-blow fallback (leaves center candle 100% clear)
  if (stage === 'wishing') {
    const progressPct = Math.round(blowState.progress * 100);
    const promptText =
      blowState.micStatus === 'denied'
        ? 'Microphone unavailable · Press and hold below to blow'
        : blowState.micStatus === 'calibrating'
          ? 'Listening for your breath...'
          : 'Blow softly toward your microphone';

    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)]">
        <div className="pointer-events-auto w-full max-w-[360px] rounded-2xl border border-[#3E3C5C] bg-[#26253A]/95 p-4 text-center text-[#F6EFEA] shadow-2xl">
          <div className="flex items-center justify-between gap-2 text-xs text-[#CFC9DC]">
            <span className="inline-flex items-center gap-1.5">
              {blowState.micStatus === 'denied' ? (
                <Wind className="h-3.5 w-3.5 text-[#E8A56A]" />
              ) : (
                <Mic className="h-3.5 w-3.5 text-[#E8A56A]" />
              )}
              <span>{promptText}</span>
            </span>
            <button
              type="button"
              onClick={onCancelWish}
              aria-label="Cancel wish"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#B8B1C7] hover:bg-[#34324E] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#3A3856]">
            <div
              className="h-full origin-left rounded-full bg-[#F2B67D] transition-transform duration-75"
              style={{ transform: `scaleX(${Math.max(0.03, blowState.progress)})` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-[#AEA7BE]">
            <span>Breath</span>
            <span>{progressPct}%</span>
          </div>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              onHoldBlowChange(true);
            }}
            onPointerUp={() => onHoldBlowChange(false)}
            onPointerLeave={() => onHoldBlowChange(false)}
            onPointerCancel={() => onHoldBlowChange(false)}
            className="ios-no-callout mt-3 min-h-[44px] w-full touch-none rounded-xl border border-[#4B486B] bg-[#302E49] px-4 py-2.5 text-xs font-medium text-[#F6EFEA] transition-colors active:bg-[#E8A56A] active:text-[#1E1A22] hover:bg-[#3A3757] cursor-pointer"
          >
            or press and hold to blow
          </button>
        </div>
      </div>
    );
  }

  // 3. Final 22nd Birthday Text-Only Scratch-Paper Stationery Letter Modal
  if (stage === 'letter') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 pt-safe pb-safe backdrop-blur-sm sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="finale-letter-title"
        onClick={onCloseLetter}
      >
        <article
          className="scratch-paper relative flex max-h-[86dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-[6px] text-[#2B2523]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Subtle paper grain overlay */}
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full opacity-[0.045]"
            aria-hidden="true"
          >
            <filter id={grainFilterId}>
              <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
          </svg>

          {/* Pinned Stationery Header */}
          <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-[#8C7A68]/15 px-5 pt-3.5 pb-2.5 sm:px-7">
            <span className="text-xs font-medium text-[#7A6B5E]">December 15 · Turning 22</span>
            <button
              type="button"
              onClick={onCloseLetter}
              aria-label="Close birthday letter"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#6A5C52] transition-colors hover:bg-[#EFE5D5] hover:text-[#2B2523] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Scrollable Ruled Scratch-Paper Sheet */}
          <div className="ios-scroll stationery-scroll scratch-paper-ruled relative z-10 min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-6 sm:px-7">
            <h2
              id="finale-letter-title"
              className="font-display text-3xl font-semibold leading-tight text-[#2B2523] [text-wrap:balance] sm:text-[36px]"
            >
              {FINALE_LETTER.title}
            </h2>

            <div className="mt-5 space-y-5 text-[15px] leading-[28px] text-[#3E3530]">
              {FINALE_LETTER.paragraphs.map((paragraph, idx) => (
                <p key={idx} className={idx === 0 ? 'font-display text-2xl italic leading-[28px] text-[#2B2523]' : ''}>
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-7 border-t border-[#8C7A68]/20 pt-4">
              <p className="font-display text-xl italic text-[#5B4D44]">
                {FINALE_LETTER.postscript}
              </p>
            </div>
          </div>

          {/* Pinned Stationery Footer */}
          <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#8C7A68]/18 bg-[#FAF4E8]/95 px-5 py-3.5 sm:px-7">
            <button
              type="button"
              onClick={onRelight}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#DDD0BE] bg-[#FAF4E8] px-3.5 py-2 text-xs font-medium text-[#2B2523] transition-colors hover:bg-[#EFE5D5] whitespace-nowrap cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-[#C86D5C]" />
              <span>Relight candle</span>
            </button>
            <button
              type="button"
              onClick={onCloseLetter}
              className="min-h-[40px] rounded-md bg-[#2B2523] px-5 py-2 text-xs font-medium text-[#FAF4E8] transition-colors hover:bg-[#413835] whitespace-nowrap cursor-pointer"
            >
              Back to desk
            </button>
          </footer>
        </article>
      </div>
    );
  }

  return null;
}
