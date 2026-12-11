import { ChevronLeft, ChevronRight, RotateCw, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { MEMORIES, type MemoryId, type MemoryItem } from '../data/memories';
import { ResilientPhoto } from './ResilientPhoto';

interface MemoryModalProps {
  memory: MemoryItem | null;
  onClose: () => void;
  onNavigate: (id: MemoryId) => void;
  onFlipSound: () => void;
}

/**
 * Realistic metallic silver SVG paperclip split into back and front wire layers
 * so the clip visibly hugs both the Polaroid border and the stationery sheet behind it.
 */
function PaperclipBack() {
  return (
    <svg
      viewBox="0 0 34 74"
      className="pointer-events-none absolute top-[-14px] right-[16px] z-0 h-[56px] w-[26px]"
      aria-hidden="true"
    >
      <path
        d="M11 22 V12 C11 5.5 23 5.5 23 12 V48 C23 56 11 56 11 48 V24"
        fill="none"
        stroke="#8B9097"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PaperclipFront() {
  return (
    <svg
      viewBox="0 0 34 74"
      className="pointer-events-none absolute top-[-14px] right-[16px] z-20 h-[56px] w-[26px] drop-shadow-[0_2px_3px_rgba(32,26,22,0.32)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="silver-clip-wire" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5F7FA" />
          <stop offset="45%" stopColor="#B8BEC7" />
          <stop offset="75%" stopColor="#848B94" />
          <stop offset="100%" stopColor="#DFE3E8" />
        </linearGradient>
      </defs>
      {/* Front outer loop overlapping the top edge of the white Polaroid frame */}
      <path
        d="M23 11 C23 5 11 5 11 11 V53 C11 63 26 63 26 53 V22 C26 15.5 16 15.5 16 22 V47"
        fill="none"
        stroke="url(#silver-clip-wire)"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      {/* Specular metallic highlight streak */}
      <path
        d="M12.2 13 V51 M24.8 23 V51"
        fill="none"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function getDefaultAspect(id: MemoryId): number {
  if (id === 'photo') return 0.67;
  return 4 / 3;
}

export function MemoryModal({ memory, onClose, onNavigate, onFlipSound }: MemoryModalProps) {
  const [flipped, setFlipped] = useState(false);
  const [measuredAspects, setMeasuredAspects] = useState<Partial<Record<MemoryId, number>>>({});
  const grainFilterId = useId().replace(/:/g, '');

  useEffect(() => {
    setFlipped(false);
  }, [memory?.id]);

  useEffect(() => {
    if (!memory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [memory, onClose]);

  if (!memory) return null;

  const currentIdx = MEMORIES.findIndex((m) => m.id === memory.id);
  const prevMemory = MEMORIES[(currentIdx - 1 + MEMORIES.length) % MEMORIES.length];
  const nextMemory = MEMORIES[(currentIdx + 1) % MEMORIES.length];
  const formattedIndex = `${String(currentIdx + 1).padStart(2, '0')} / ${String(MEMORIES.length).padStart(2, '0')}`;
  const hasPolaroid = memory.interactionType === 'photo-letter' && Boolean(memory.image);
  const photoAspect = measuredAspects[memory.id] ?? getDefaultAspect(memory.id);

  const handleToggleFlip = () => {
    if (!hasPolaroid) return;
    setFlipped((f) => !f);
    onFlipSound();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4 pt-safe pb-safe backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-modal-title"
      onClick={onClose}
    >
      {/* Bounded Flex Column Scratch-Paper Stationery Modal (max 86dvh) */}
      <article
        className="scratch-paper relative flex max-h-[86dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-[6px] text-[#2B2523]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Lightweight inline SVG feTurbulence paper-grain noise overlay (~0.04 opacity) */}
        <svg
          className="pointer-events-none absolute inset-0 z-20 h-full w-full opacity-[0.045]"
          aria-hidden="true"
        >
          <filter id={grainFilterId}>
            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
        </svg>

        {/* Subtle stationery top edge accent */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px] bg-gradient-to-r from-transparent via-[#D8C7B1]/60 to-transparent"
          aria-hidden="true"
        />

        {/* Pinned Top Header Strip printed softly on the paper */}
        <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-[#8C7A68]/15 px-5 pt-3.5 pb-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-[#7A6B5E] tabular-nums">
            <span>{formattedIndex}</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="font-normal tracking-normal text-[#8D7D70]">December 15</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#6A5C52] transition-colors hover:bg-[#EFE5D5] hover:text-[#2B2523] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Smoothly Scrollable Middle Scratch-Paper Sheet (100% flat for bulletproof iOS touch scroll) */}
        <div className="ios-scroll stationery-scroll scratch-paper-ruled relative z-10 min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6 sm:px-7">
          {/* Paperclipped Flippable Polaroid centered snugly so the paperclip always hugs the white Polaroid top edge */}
          {hasPolaroid && memory.image && (() => {
            const isCroppedChampy = memory.id === 'champy';
            return (
              <div className="mb-6 mt-2.5 flex justify-center">
                <div className="relative inline-block w-fit max-w-full -rotate-[2deg]">
                  <PaperclipBack />

                  <div className="polaroid-flip-scene relative z-10">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={handleToggleFlip}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleToggleFlip();
                        }
                      }}
                      aria-label={flipped ? 'Flip photo to front' : 'Flip photo to read note on back'}
                      className={`polaroid-flip-inner relative inline-block w-fit cursor-pointer ${
                        flipped ? 'is-flipped' : ''
                      }`}
                    >
                      {/* Polaroid Front (sole flow element dictating exact Polaroid width & height) */}
                      <div className="polaroid-flip-face polaroid-flip-front w-fit rounded-[3px] border border-[#E5DED4] bg-white p-2.5 pb-8 shadow-[0_8px_22px_-6px_rgba(38,28,20,0.28)]">
                        {isCroppedChampy ? (
                          <div
                            className="aspect-[4/3] w-[248px] max-w-[calc(100vw-5.5rem)] overflow-hidden rounded-[2px] sm:w-[272px]"
                            style={{ backgroundColor: memory.placeholderTint }}
                          >
                            <ResilientPhoto
                              realSrc={memory.image}
                              placeholderKey="champy"
                              alt={memory.title}
                              className={`h-full w-full object-cover ${memory.photoClassName ?? ''}`}
                            />
                          </div>
                        ) : (
                          <div
                            className="overflow-hidden rounded-[2px]"
                            style={{
                              width: `min(calc(100vw - 5.75rem), 328px, calc(36dvh * ${photoAspect.toFixed(4)}))`,
                              aspectRatio: `${photoAspect}`,
                              backgroundColor: memory.placeholderTint,
                            }}
                          >
                            <ResilientPhoto
                              realSrc={memory.image}
                              placeholderKey={memory.id as 'miata' | 'photo'}
                              alt={memory.title}
                              className="block h-full w-full object-contain"
                              onAspectRatio={(ratio) => {
                                setMeasuredAspects((prev) =>
                                  Math.abs((prev[memory.id] ?? 0) - ratio) < 0.005
                                    ? prev
                                    : { ...prev, [memory.id]: ratio },
                                );
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Polaroid Back (absolute inset-0 so back text never stretches or misaligns the paperclip) */}
                      <div className="polaroid-flip-face polaroid-flip-back absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[3px] border border-[#E5DED4] bg-[#FFFDFA] p-4 text-center shadow-[0_8px_22px_-6px_rgba(38,28,20,0.28)] sm:p-5">
                        <span className="text-[10px] font-medium tracking-[0.2em] text-[#9A897B] uppercase">
                          December 15
                        </span>
                        <div className="my-2 h-px w-8 bg-[#DFD2C2]" />
                        <p className="font-display text-lg italic leading-snug text-[#2B2523] [text-wrap:balance] sm:text-xl">
                          {memory.cardBack}
                        </p>
                      </div>
                    </div>
                  </div>

                  <PaperclipFront />
                </div>
              </div>
            );
          })()}

          {/* Editorial Title */}
          <h2
            id="memory-modal-title"
            className={`font-display text-[26px] font-semibold leading-[1.2] text-[#2B2523] [text-wrap:balance] sm:text-[30px] ${
              hasPolaroid ? 'mt-1' : 'mt-1'
            }`}
          >
            {memory.title}
          </h2>

          {/* Letter Body Copy aligned with 28px ruling lines */}
          <p className="mt-3.5 text-[15px] leading-[28px] text-[#3E3530]">
            {memory.message}
          </p>

          {/* Text-Only 3D Inspect Memories include cardBack neatly styled as a P.S. note */}
          {!hasPolaroid && (
            <div className="mt-7 border-t border-[#8C7A68]/20 pt-4">
              <p className="font-display text-xl italic leading-snug text-[#4E423B]">
                <span className="mr-1.5 not-italic text-xs font-sans-ui font-medium tracking-wider text-[#8C7B6E] uppercase">
                  P.S.
                </span>
                {memory.cardBack}
              </p>
            </div>
          )}
        </div>

        {/* Pinned Bottom Navigation Footer */}
        <footer className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-t border-[#8C7A68]/18 bg-[#FAF4E8]/95 px-5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate(prevMemory.id)}
              aria-label={`Previous memory: ${prevMemory.navLabel}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DDD0BE] text-[#4C413C] transition-colors hover:bg-[#EFE5D5] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(nextMemory.id)}
              aria-label={`Next memory: ${nextMemory.navLabel}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DDD0BE] text-[#4C413C] transition-colors hover:bg-[#EFE5D5] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {hasPolaroid ? (
            <button
              type="button"
              onClick={handleToggleFlip}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#2B2523] px-4 py-2 text-xs font-medium text-[#FAF4E8] transition-colors hover:bg-[#413835] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{flipped ? 'Show photo' : 'Flip photo'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center rounded-md bg-[#2B2523] px-4 py-2 text-xs font-medium text-[#FAF4E8] transition-colors hover:bg-[#413835] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to desk
            </button>
          )}
        </footer>
      </article>
    </div>
  );
}
