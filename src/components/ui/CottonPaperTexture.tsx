'use client';

import { useId } from 'react';

export function CottonPaperTexture({
  className = '',
}: {
  className?: string;
}) {
  const filterId = useId().replace(/:/g, '');

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full rounded-[inherit] opacity-[0.035] mix-blend-multiply ${className}`}
    >
      <filter id={`cotton-${filterId}`}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves="3"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect
        width="100%"
        height="100%"
        filter={`url(#cotton-${filterId})`}
      />
    </svg>
  );
}
