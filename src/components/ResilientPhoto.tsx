import { useEffect, useState } from 'react';
import { getPlaceholderDataUrl, type PlaceholderKey } from '../utils/placeholderGen';

interface ResilientPhotoProps {
  realSrc: string;
  placeholderKey: PlaceholderKey;
  alt: string;
  className?: string;
}

/**
 * Renders the real photo directly at its natural aspect ratio with zero layout jump,
 * seamlessly falling back to the custom-drawn warm canvas illustration if unavailable.
 */
export function ResilientPhoto({ realSrc, placeholderKey, alt, className = '' }: ResilientPhotoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [realSrc, placeholderKey]);

  const src = failed ? getPlaceholderDataUrl(placeholderKey) : realSrc;

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      draggable={false}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
