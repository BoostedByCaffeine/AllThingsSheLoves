import { useEffect, useState } from 'react';
import { getPlaceholderDataUrl, type PlaceholderKey } from '../utils/placeholderGen';

interface ResilientPhotoProps {
  realSrc: string;
  placeholderKey: PlaceholderKey;
  alt: string;
  className?: string;
}

/**
 * Displays the custom-drawn warm canvas Polaroid illustration immediately,
 * and upgrades seamlessly to the user's real photo in public/images/ when present.
 */
export function ResilientPhoto({ realSrc, placeholderKey, alt, className = '' }: ResilientPhotoProps) {
  const [src, setSrc] = useState<string>(() => getPlaceholderDataUrl(placeholderKey));

  useEffect(() => {
    let cancelled = false;
    setSrc(getPlaceholderDataUrl(placeholderKey));

    const probe = new Image();
    probe.onload = () => {
      if (!cancelled && probe.naturalWidth > 0) {
        setSrc(realSrc);
      }
    };
    probe.onerror = () => {
      // Keep the warm custom canvas Polaroid silently
    };
    probe.src = realSrc;

    return () => {
      cancelled = true;
    };
  }, [realSrc, placeholderKey]);

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      draggable={false}
    />
  );
}
