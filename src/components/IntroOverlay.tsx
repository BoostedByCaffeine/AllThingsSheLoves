import { useEffect, useRef, useState } from 'react';

interface IntroOverlayProps {
  onEnter: () => void;
}

// Target unlock date: December 15, 2026 at 12:00 AM (device local time)
const UNLOCK_AT_MS = new Date(2026, 11, 15, 0, 0, 0, 0).getTime();
const SECRET_TAP_TARGET = 15;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatCountdown(ms: number): {
  days: number;
  hours: string;
  minutes: string;
  seconds: string;
} {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days,
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
  };
}

export function IntroOverlay({ onEnter }: IntroOverlayProps) {
  const [remainingMs, setRemainingMs] = useState<number>(() => Math.max(0, UNLOCK_AT_MS - Date.now()));
  const [exiting, setExiting] = useState(false);
  const [gone, setGone] = useState(false);
  const secretTapCountRef = useRef(0);

  const isUnlocked = remainingMs <= 0;

  useEffect(() => {
    if (isUnlocked) return;
    const tick = () => {
      const next = Math.max(0, UNLOCK_AT_MS - Date.now());
      setRemainingMs(next);
    };
    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [isUnlocked]);

  if (gone) return null;

  const enterScene = () => {
    if (exiting) return;
    setExiting(true);
    onEnter();
    window.setTimeout(() => {
      setGone(true);
    }, 820);
  };

  const handleOverlayClick = () => {
    if (!isUnlocked) return;
    enterScene();
  };

  const handleOverlayKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isUnlocked) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      enterScene();
    }
  };

  // Silent developer / QA key: tapping or clicking "She" 15 times unlocks entry before Dec 15
  const handleSecretSheClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (isUnlocked || exiting) return;
    e.stopPropagation();
    secretTapCountRef.current += 1;
    if (secretTapCountRef.current >= SECRET_TAP_TARGET) {
      enterScene();
    }
  };

  const cd = formatCountdown(remainingMs);

  return (
    <div
      role={isUnlocked ? 'button' : 'dialog'}
      aria-modal={!isUnlocked ? 'true' : undefined}
      tabIndex={isUnlocked ? 0 : undefined}
      aria-label={isUnlocked ? 'Tap to enter All Things She Loves' : 'Countdown to December 15'}
      onClick={handleOverlayClick}
      onKeyDown={handleOverlayKeyDown}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center select-none touch-none transition-[opacity,backdrop-filter] duration-[800ms] ease-out ${
        isUnlocked ? 'cursor-pointer' : 'cursor-default'
      } ${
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
        {isUnlocked ? (
          <p className="text-xs font-medium tracking-[0.26em] text-white/80 uppercase">
            December 15
          </p>
        ) : (
          <p
            aria-live="off"
            aria-label={`${cd.days} days, ${cd.hours} hours, ${cd.minutes} minutes, ${cd.seconds} seconds until December 15`}
            className="text-xs font-medium tracking-[0.22em] text-white/85 tabular-nums sm:text-[13px]"
          >
            {cd.days > 0 ? (
              <>
                <span>{pad2(cd.days)}d</span>
                <span aria-hidden="true" className="mx-1.5 opacity-45">
                  ·
                </span>
              </>
            ) : null}
            <span>{cd.hours}h</span>
            <span aria-hidden="true" className="mx-1.5 opacity-45">
              ·
            </span>
            <span>{cd.minutes}m</span>
            <span aria-hidden="true" className="mx-1.5 opacity-45">
              ·
            </span>
            <span>{cd.seconds}s</span>
          </p>
        )}

        <h1 className="mt-3 font-display text-[clamp(2.5rem,9vw,4.25rem)] font-bold leading-[1.06] tracking-tight text-white [text-wrap:balance] drop-shadow-[0_2px_18px_rgba(0,0,0,0.28)] select-none">
          All Things{' '}
          <span
            onClick={handleSecretSheClick}
            className="inline touch-manipulation select-none"
          >
            She
          </span>{' '}
          Loves
        </h1>

        {isUnlocked && (
          <>
            <div className="my-6 h-px w-12 bg-white/35" aria-hidden="true" />
            <p className="animate-soft-breathe text-xs font-medium tracking-[0.2em] text-white/95 uppercase sm:text-[13px]">
              Tap to enter
            </p>
          </>
        )}
      </div>
    </div>
  );
}
