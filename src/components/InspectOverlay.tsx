import { ArrowLeft, BookOpen } from 'lucide-react';
import type { InspectMemoryId, LightingMode } from '../data/memories';

interface InspectOverlayProps {
  inspectId: InspectMemoryId | null;
  lightingMode: LightingMode;
  isVisited: boolean;
  coffeeProgress: number; // 0..1
  rubiksMoveIndex: number; // 0..3
  cardsDealt: boolean;
  pingPongBounces: number; // 0..5
  takoyakiLeft: number; // 4..0
  onBackToDesk: () => void;
  onReadLetterDirect: () => void;
  onCoffeeTapMix: () => void;
  onRubiksTurnMove: () => void;
  onCardsDeal: () => void;
  onPingPongBounce: () => void;
  onTakoyakiEat: () => void;
}

export function InspectOverlay({
  inspectId,
  lightingMode,
  isVisited,
  coffeeProgress,
  rubiksMoveIndex,
  cardsDealt,
  pingPongBounces,
  takoyakiLeft,
  onBackToDesk,
  onReadLetterDirect,
  onCoffeeTapMix,
  onRubiksTurnMove,
  onCardsDeal,
  onPingPongBounce,
  onTakoyakiEat,
}: InspectOverlayProps) {
  if (!inspectId) return null;

  const isTwilight = lightingMode === 'twilight';
  const surfaceClass = isTwilight
    ? 'border-[#3E3C5C] bg-[#26253A]/92 text-[#F6EFEA]'
    : 'border-[#E2D6C8] bg-[#FAF4E8]/94 text-[#2B2523]';
  const subtleText = isTwilight ? 'text-[#CFC8DC]' : 'text-[#6A5D55]';

  const coffeePct = Math.round(coffeeProgress * 100);
  const rubiksStepDisplay = Math.min(3, rubiksMoveIndex + 1);

  return (
    <>
      {/* Soft peripheral backdrop veil that visually isolates the centered 3D prop without blocking drag */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background: isTwilight
            ? 'radial-gradient(circle at center, rgba(20, 19, 32, 0) 34%, rgba(16, 15, 26, 0.56) 100%)'
            : 'radial-gradient(circle at center, rgba(245, 236, 228, 0) 36%, rgba(43, 34, 28, 0.28) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-4 pt-safe pb-safe sm:px-6">
        {/* Top Row: Clean "Back to desk" + optional "Read letter" if already unlocked */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToDesk}
            className={`pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceClass} ${
              isTwilight ? 'hover:bg-[#33314D]' : 'hover:bg-[#F1E8DA]'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to desk</span>
          </button>

          {isVisited && (
            <button
              type="button"
              onClick={onReadLetterDirect}
              className={`pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceClass} ${
                isTwilight ? 'hover:bg-[#33314D]' : 'hover:bg-[#F1E8DA]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Read letter</span>
            </button>
          )}
        </div>

        {/* Bottom Contextual Interaction Prompt (leaves central 3D subject 100% unobstructed) */}
        <div className="flex justify-center">
          {inspectId === 'coffee' && (
            <div
              className={`pointer-events-auto flex w-full max-w-[330px] flex-col items-center rounded-xl border px-4 py-3 text-center shadow-sm ${surfaceClass}`}
            >
              <p className="text-xs font-medium sm:text-[13px]">
                {coffeePct >= 100 ? 'Caramel blended!' : 'Shake your phone to mix the caramel'}
              </p>

              {/* Quiet caramel mix progress bar */}
              <div
                className={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${
                  isTwilight ? 'bg-[#3A3856]' : 'bg-[#E5D9C8]'
                }`}
              >
                <div
                  className="h-full origin-left rounded-full bg-[#C6864C] transition-transform duration-150"
                  style={{ transform: `scaleX(${Math.max(0.03, coffeeProgress)})` }}
                />
              </div>

              {coffeePct < 100 && (
                <button
                  type="button"
                  onClick={onCoffeeTapMix}
                  className={`mt-2 min-h-[36px] rounded-lg px-3 py-1 text-[11.5px] font-medium underline-offset-4 transition-colors hover:underline cursor-pointer ${subtleText}`}
                >
                  or tap the cup 3 times to mix
                </button>
              )}
            </div>
          )}

          {inspectId === 'rubiks' && (
            <div
              className={`pointer-events-auto flex flex-col items-center gap-2 rounded-xl border px-4 py-2.5 text-center shadow-sm ${surfaceClass}`}
            >
              <p className="text-xs font-medium sm:text-[13px]">
                {rubiksMoveIndex >= 3
                  ? 'Solved!'
                  : `Move ${rubiksStepDisplay} of 3 · Tap the highlighted arrow`}
              </p>
              {rubiksMoveIndex < 3 && (
                <button
                  type="button"
                  onClick={onRubiksTurnMove}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    isTwilight
                      ? 'bg-[#353352] text-[#F6EFEA] hover:bg-[#424064]'
                      : 'bg-[#EDE3D3] text-[#2B2523] hover:bg-[#E3D6C2]'
                  }`}
                >
                  Turn face
                </button>
              )}
            </div>
          )}

          {inspectId === 'cards' && (
            <div
              className={`pointer-events-auto flex flex-col items-center gap-1.5 rounded-xl border px-4 py-2.5 text-center shadow-sm ${surfaceClass}`}
            >
              <button
                type="button"
                onClick={onCardsDeal}
                disabled={cardsDealt}
                className="min-h-[36px] px-2 text-xs font-medium sm:text-[13px] cursor-pointer disabled:opacity-75"
              >
                {cardsDealt ? 'Dealing the cards...' : 'Tap the cards to deal'}
              </button>
            </div>
          )}

          {inspectId === 'pingpong' && (
            <div
              className={`pointer-events-auto flex flex-col items-center gap-1.5 rounded-xl border px-4 py-2.5 text-center shadow-sm ${surfaceClass}`}
            >
              <button
                type="button"
                onClick={onPingPongBounce}
                disabled={pingPongBounces >= 5}
                className="min-h-[36px] px-2 text-xs font-medium tabular-nums sm:text-[13px] cursor-pointer disabled:opacity-80"
              >
                {pingPongBounces >= 5
                  ? 'Nice rally! (5 / 5)'
                  : `Tap the paddle to bounce the ball (${pingPongBounces} / 5)`}
              </button>
            </div>
          )}

          {inspectId === 'takoyaki' && (
            <div
              className={`pointer-events-auto flex flex-col items-center gap-1.5 rounded-xl border px-4 py-2.5 text-center shadow-sm ${surfaceClass}`}
            >
              <button
                type="button"
                onClick={onTakoyakiEat}
                disabled={takoyakiLeft <= 0}
                className="min-h-[36px] px-2 text-xs font-medium tabular-nums sm:text-[13px] cursor-pointer disabled:opacity-80"
              >
                {takoyakiLeft <= 0
                  ? 'All gone!'
                  : `Tap the takoyaki to eat (${takoyakiLeft} left)`}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
