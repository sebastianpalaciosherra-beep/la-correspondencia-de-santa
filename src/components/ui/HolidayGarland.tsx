'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { santaSfx } from '@/lib/sfx';

interface HolidayGarlandProps {
  enabled?: boolean;
  variant?: 'page' | 'card';
  className?: string;
}

const BULB_PALETTE = [
  { fill: '#FFF3C4', glow: 'rgba(255, 243, 196, 0.92)', filament: '#FFB300' },
  { fill: '#F5B731', glow: 'rgba(245, 183, 49, 0.92)', filament: '#FFF8E1' },
  { fill: '#E03A2F', glow: 'rgba(224, 58, 47, 0.9)', filament: '#FFD54F' },
  { fill: '#1E7F4B', glow: 'rgba(30, 127, 75, 0.9)', filament: '#C8E6C9' },
];

// Evalúa la altura Y en un festón sinusoidal continuo para que cable y focos coincidan exactamente
function evaluateWireY(tNorm: number, swags: number, amplitude: number, baseOffset: number) {
  return baseOffset + Math.abs(Math.sin(tNorm * Math.PI * swags)) * amplitude;
}

export function HolidayGarland({
  enabled = true,
  variant = 'page',
  className = '',
}: HolidayGarlandProps) {
  const [flashedIdx, setFlashedIdx] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => {
      mq.removeEventListener('change', update);
      if (flashTimerRef.current) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const swags = variant === 'card' ? 3 : 5;
  const bulbCount = variant === 'card' ? 11 : 18;
  const amplitude = variant === 'card' ? 10 : 11;
  const baseOffset = variant === 'card' ? 3 : 3;
  const svgHeight = variant === 'card' ? 34 : 36;

  const wirePath = useMemo(() => {
    const width = 1440;
    const steps = 96;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (t * width).toFixed(1);
      const y = evaluateWireY(t, swags, amplitude, baseOffset).toFixed(1);
      pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
    }
    return pts.join(' ');
  }, [swags, amplitude, baseOffset]);

  const bulbs = useMemo(() => {
    return Array.from({ length: bulbCount }, (_, i) => {
      const t = (i + 0.5) / bulbCount;
      const xPct = t * 100;
      const yPx = evaluateWireY(t, swags, amplitude, baseOffset);
      const palette = BULB_PALETTE[i % BULB_PALETTE.length];
      // Desfase lento y orgánico para brillo tipo vela
      const delaySec = ((i * 0.73) % 4.2).toFixed(2);
      const tiltDeg = Math.sin(t * Math.PI * swags * 2) * 8;
      return {
        idx: i,
        xPct,
        yPx,
        palette,
        delaySec,
        tiltDeg,
      };
    });
  }, [bulbCount, swags, amplitude, baseOffset]);

  if (!enabled) return null;

  const triggerBulb = (idx: number) => {
    setFlashedIdx(idx);
    santaSfx.playBulbChime(idx);
    if (flashTimerRef.current) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashedIdx(null);
    }, 520);
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full select-none ${className}`}
      style={{ height: `${svgHeight}px` }}
    >
      {/* Cable curvo continuo */}
      <svg
        viewBox={`0 0 1440 ${svgHeight}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
      >
        <path
          d={wirePath}
          fill="none"
          stroke="#231917"
          strokeWidth="2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity="0.82"
        />
        <path
          d={wirePath}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.9"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Focos vintage interactivos con casquillo metálico */}
      {bulbs.map((b) => {
        const isFlashed = flashedIdx === b.idx;
        return (
          <button
            key={b.idx}
            type="button"
            tabIndex={-1}
            onMouseEnter={() => triggerBulb(b.idx)}
            onClick={() => triggerBulb(b.idx)}
            className="pointer-events-auto absolute -translate-x-1/2 cursor-pointer border-0 bg-transparent p-0.5 focus:outline-none"
            style={{
              left: `${b.xPct}%`,
              top: `${b.yPx - 2}px`,
              transform: `translateX(-50%) rotate(${b.tiltDeg.toFixed(1)}deg) scale(${
                isFlashed ? 1.24 : 1
              })`,
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg
              width={variant === 'card' ? 15 : 16}
              height={variant === 'card' ? 22 : 24}
              viewBox="0 0 20 30"
              className="garland-candle overflow-visible"
              style={{
                animationDelay: `${b.delaySec}s`,
                filter: isFlashed
                  ? isMobile
                    ? `drop-shadow(0 0 7px ${b.palette.glow})`
                    : `drop-shadow(0 0 10px ${b.palette.glow}) drop-shadow(0 0 18px #FFF3C4)`
                  : isMobile
                    ? 'none'
                    : `drop-shadow(0 2px 5px ${b.palette.glow})`,
              }}
            >
              {/* Anillo superior al cable */}
              <circle cx="10" cy="2.2" r="1.6" fill="#231917" />
              {/* Casquillo metálico oscuro + aro latón */}
              <rect
                x="6.6"
                y="3.2"
                width="6.8"
                height="4.6"
                rx="1.2"
                fill="#4A3B32"
              />
              <rect
                x="6.2"
                y="7.1"
                width="7.6"
                height="1.6"
                rx="0.6"
                fill="#D99B26"
              />
              {/* Foco estilo vintage */}
              <path
                d="M10 8.5 C14.6 8.5, 16.4 13.4, 15.2 18.2 C14.2 22.3, 12.1 25.6, 10 26.8 C7.9 25.6, 5.8 22.3, 4.8 18.2 C3.6 13.4, 5.4 8.5, 10 8.5 Z"
                fill={b.palette.fill}
                fillOpacity={isFlashed ? 1 : 0.94}
              />
              {/* Filamento interior cálido */}
              <path
                d="M8.5 13.5 Q10 17.5 11.5 13.5"
                fill="none"
                stroke={b.palette.filament}
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.9"
              />
              {/* Brillo cristalino */}
              <ellipse
                cx="7.7"
                cy="14.2"
                rx="1.2"
                ry="3"
                transform="rotate(-14 7.7 14.2)"
                fill="#FFFFFF"
                opacity="0.55"
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
