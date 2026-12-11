import { useEffect, useState } from 'react';
import { sfx } from '../audio/sfx';

interface EnvelopeLetterProps {
  visible: boolean;
  label?: string;
  onAnimationComplete: () => void;
}

/**
 * Reusable sealed warm cream paper envelope with wax seal dot.
 * Unfolds the top triangular flap via 3D rotateX and slides the ruled
 * scratch-paper sheet upward out of the pocket before revealing the letter modal.
 */
export function EnvelopeLetter({ visible, label, onAnimationComplete }: EnvelopeLetterProps) {
  const [stage, setStage] = useState<'sealed' | 'unfolding' | 'sliding' | 'exiting'>('sealed');

  useEffect(() => {
    if (!visible) {
      setStage('sealed');
      return;
    }

    setStage('sealed');

    const t1 = window.setTimeout(() => {
      setStage('unfolding');
      sfx.playPaperRustle();
    }, 170);

    const t2 = window.setTimeout(() => {
      setStage('sliding');
    }, 540);

    const t3 = window.setTimeout(() => {
      setStage('exiting');
    }, 1020);

    const t4 = window.setTimeout(() => {
      onAnimationComplete();
    }, 1220);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [visible, onAnimationComplete]);

  if (!visible) return null;

  const flapOpen = stage === 'unfolding' || stage === 'sliding' || stage === 'exiting';
  const letterRising = stage === 'sliding' || stage === 'exiting';
  const fadingOut = stage === 'exiting';

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm transition-opacity duration-200 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      onClick={onAnimationComplete}
      role="status"
      aria-label="Opening letter"
    >
      <div className="envelope-stage relative w-full max-w-[310px] pt-14">
        {/* Envelope Outer Wrapper */}
        <div className="relative mx-auto h-[196px] w-full">
          {/* Envelope Inner Back Wall */}
          <div
            className="absolute inset-0 rounded-md border border-[#DCCBB4] bg-[#EFE5D4] shadow-2xl"
            aria-hidden="true"
          />

          {/* Sliding Cream Scratch-Paper Letter emerging from inside the pocket */}
          <div
            className={`envelope-letter-slip scratch-paper scratch-paper-ruled absolute inset-x-3 top-2 h-[176px] rounded-sm border border-[#E4D7C3] px-5 pt-5 ${
              letterRising ? '-translate-y-24 opacity-100 shadow-xl' : 'translate-y-1 opacity-95'
            }`}
            style={{ zIndex: letterRising ? 15 : 8 }}
          >
            <p className="text-[10px] font-medium tracking-[0.2em] text-[#8B7B6F] uppercase">
              December 15
            </p>
            {label && (
              <p className="mt-1.5 font-display text-xl font-semibold text-[#2B2523]">
                {label}
              </p>
            )}
            <div className="mt-3 space-y-2.5 opacity-35">
              <div className="h-1.5 w-4/5 rounded bg-[#9E8B7A]" />
              <div className="h-1.5 w-full rounded bg-[#9E8B7A]" />
              <div className="h-1.5 w-3/4 rounded bg-[#9E8B7A]" />
            </div>
          </div>

          {/* Front Pocket (left, right, and bottom diagonal folds via clean inline SVG) */}
          <svg
            viewBox="0 0 310 196"
            className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_-1px_4px_rgba(60,44,32,0.08)]"
            style={{ zIndex: 20 }}
            aria-hidden="true"
          >
            {/* Left fold */}
            <polygon points="0,0 155,104 0,196" fill="#F6EEDF" stroke="#DECDB7" strokeWidth="1" />
            {/* Right fold */}
            <polygon points="310,0 155,104 310,196" fill="#F4EBDA" stroke="#DECDB7" strokeWidth="1" />
            {/* Bottom fold */}
            <polygon points="0,196 155,96 310,196" fill="#FAF4E8" stroke="#DCCAB2" strokeWidth="1" />
          </svg>

          {/* Animated Top Triangular Flap with Terracotta Wax Seal */}
          <div
            className={`envelope-flap pointer-events-none absolute inset-x-0 top-0 h-[112px] ${
              flapOpen ? 'is-open' : ''
            }`}
            style={{ zIndex: flapOpen ? 5 : 30 }}
          >
            <svg viewBox="0 0 310 112" className="h-full w-full drop-shadow-[0_3px_6px_rgba(43,32,22,0.12)]" aria-hidden="true">
              <polygon
                points="1,1 309,1 155,106"
                fill="#F7EFE0"
                stroke="#D8C6AE"
                strokeWidth="1.2"
              />
            </svg>

            {/* Tiny embossed wax seal dot */}
            <div
              className={`absolute left-1/2 top-[84px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 ${
                flapOpen ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#96392D]/50 bg-[#B85042] shadow-[0_2px_6px_rgba(88,28,20,0.4)]">
                <div className="h-4 w-4 rounded-full border border-[#E59D90]/45" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
