import { useState } from 'react';

interface IntroOverlayProps {
  onEnter: () => void;
}

export function IntroOverlay({ onEnter }: IntroOverlayProps) {
  const [exiting, setExiting] = useState(false);
  const [gone, setGone] = useState(false);

  if (gone) return null;

  const handleTap = () => {
    if (exiting) return;
    setExiting(true);
    onEnter();
    window.setTimeout(() => {
      setGone(true);
    }, 820);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Tap to enter All Things She Loves"
      onClick={handleTap}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTap();
        }
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center transition-[opacity,backdrop-filter] duration-[800ms] ease-out cursor-pointer ${
        exiting
          ? 'pointer-events-none bg-black/0 opacity-0 backdrop-blur-none'
          : 'bg-black/35 opacity-100 backdrop-blur-lg'
      }`}
    >
      <div
        className={`flex max-w-md flex-col items-center transition-transform duration-[800ms] ease-out ${
          exiting ? 'scale-[0.98] -translate-y-2' : 'scale-100 translate-y-0'
        }`}
      >
        <p className="text-xs font-medium tracking-[0.26em] text-white/80 uppercase">
          December 15
        </p>

        <h1 className="mt-3 font-display text-[clamp(2.5rem,9vw,4.25rem)] font-bold leading-[1.06] tracking-tight text-white [text-wrap:balance] drop-shadow-[0_2px_18px_rgba(0,0,0,0.28)]">
          All Things She Loves
        </h1>

        <div className="my-6 h-px w-12 bg-white/35" aria-hidden="true" />

        <p className="animate-soft-breathe text-xs font-medium tracking-[0.2em] text-white/95 uppercase sm:text-[13px]">
          Tap to enter
        </p>
      </div>
    </div>
  );
}
