import { useEffect, useRef, useState } from 'react';
import { getPlaceholderDataUrl, type PlaceholderKey } from '../utils/placeholderGen';

interface ResilientPhotoProps {
  realSrc: string;
  placeholderKey: PlaceholderKey;
  alt: string;
  className?: string;
  onAspectRatio?: (ratio: number) => void;
}

/**
 * Renders the real photo directly at its natural aspect ratio with zero layout jump,
 * seamlessly falling back to the custom-drawn warm canvas illustration if unavailable.
 */
export function ResilientPhoto({
  realSrc,
  placeholderKey,
  alt,
  className = '',
  onAspectRatio,
}: ResilientPhotoProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onAspectRatioRef = useRef(onAspectRatio);
  onAspectRatioRef.current = onAspectRatio;

  useEffect(() => {
    setFailed(false);
  }, [realSrc, placeholderKey]);

  const src = failed ? getPlaceholderDataUrl(placeholderKey) : realSrc;

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      onAspectRatioRef.current?.(img.naturalWidth / img.naturalHeight);
    }
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      draggable={false}
      onLoad={(e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget;
        if (naturalWidth > 0 && naturalHeight > 0) {
          onAspectRatioRef.current?.(naturalWidth / naturalHeight);
        }
      }}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
