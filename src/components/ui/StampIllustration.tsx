'use client';

import type { EstampillaId } from '@/lib/santa';

const STAMP_POSTAL_VALUES: Record<EstampillaId, string> = {
  santa: '25¢',
  reno: '50¢',
  arbol: '35¢',
  estrella: '10¢',
  'trineo-oro': 'ORO',
};

export function StampIllustration({
  id,
  size = 'md',
}: {
  id: EstampillaId;
  size?: 'sm' | 'md';
}) {
  const dims = size === 'sm' ? 'h-[64px] w-[54px]' : 'h-[86px] w-[70px]';
  const isGolden = id === 'trineo-oro';

  return (
    <div
      className={`${dims} relative flex flex-col items-center justify-between rounded-md border-2 border-dashed p-1 pb-1.5 shadow-sm ${
        isGolden
          ? 'border-[#D99B26] bg-gradient-to-b from-[#FFFDF2] to-[#FFF3C4]'
          : 'border-[#D7C4A3] bg-white'
      }`}
    >
      <div
        className="flex h-full w-full flex-col items-center justify-center rounded-sm"
        style={{
          background:
            id === 'santa'
              ? '#FFE4E1'
              : id === 'reno'
                ? '#FFF3D6'
                : id === 'arbol'
                  ? '#E3F6E8'
                  : id === 'trineo-oro'
                    ? 'linear-gradient(155deg, #102A56 0%, #1F4E96 55%, #D99B26 140%)'
                    : '#E0F2FE',
        }}
      >
        {id === 'santa' && (
          <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
            <circle cx="24" cy="27" r="12" fill="#FCD5B5" />
            <path d="M12 22 C12 10, 36 10, 36 22 Z" fill="#E53935" />
            <rect x="11" y="20" width="26" height="5" rx="2.5" fill="#FFFFFF" />
            <circle cx="34" cy="12" r="3.5" fill="#FFFFFF" />
            <path d="M13 28 C13 40, 35 40, 35 28 Z" fill="#FFFFFF" />
            <circle cx="20" cy="26" r="1.5" fill="#2D1B18" />
            <circle cx="28" cy="26" r="1.5" fill="#2D1B18" />
            <circle cx="24" cy="29" r="2" fill="#E53935" />
          </svg>
        )}
        {id === 'reno' && (
          <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
            <path
              d="M15 16 L11 8 M13 12 L8 11 M33 16 L37 8 M35 12 L40 11"
              stroke="#6D4C41"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <ellipse cx="24" cy="28" rx="11" ry="12" fill="#A16A43" />
            <circle cx="20" cy="25" r="1.7" fill="#2D1B18" />
            <circle cx="28" cy="25" r="1.7" fill="#2D1B18" />
            <circle cx="24" cy="31" r="3.6" fill="#E53935" />
          </svg>
        )}
        {id === 'arbol' && (
          <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
            <rect x="21" y="35" width="6" height="7" rx="1" fill="#6D4C41" />
            <polygon points="24,10 12,26 36,26" fill="#2E7D32" />
            <polygon points="24,17 10,36 38,36" fill="#388E3C" />
            <circle cx="24" cy="9" r="3" fill="#FFD54F" />
            <circle cx="20" cy="25" r="2" fill="#E53935" />
            <circle cx="28" cy="30" r="2" fill="#FFD54F" />
          </svg>
        )}
        {id === 'estrella' && (
          <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
            <polygon
              points="24,6 29,18 42,19 32,28 35,41 24,34 13,41 16,28 6,19 19,18"
              fill="#FFB300"
              stroke="#FFF8E1"
              strokeWidth="2"
            />
          </svg>
        )}
        {id === 'trineo-oro' && (
          <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
            <defs>
              <linearGradient id="gold-sleigh-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF3C4" />
                <stop offset="50%" stopColor="#F5B731" />
                <stop offset="100%" stopColor="#D99B26" />
              </linearGradient>
            </defs>
            {/* Estrella guía */}
            <polygon
              points="35,7 36.7,11 41,11.3 37.7,14.1 38.7,18.2 35,16 31.3,18.2 32.3,14.1 29,11.3 33.3,11"
              fill="#FFF3C4"
            />
            {/* Estela dorada */}
            <path
              d="M6 31 Q14 27 20 29"
              stroke="#FFD54F"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Cuerpo del trineo */}
            <path
              d="M11 22 C13 22, 16 26, 20 26 L34 26 C37 26, 39 23, 39 20 C39 18, 37 18, 36 20 C35 22, 33 22, 30 22 L17 22 C14 22, 12 19, 10 20 Z"
              fill="url(#gold-sleigh-grad)"
            />
            <path
              d="M14 26 L33 26 L31 32 L16 32 Z"
              fill="#E03A2F"
            />
            {/* Patines dorados */}
            <path
              d="M9 35 L36 35 C39 35, 41 33, 41 30.5"
              fill="none"
              stroke="#FFF3C4"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M17 32 L17 35 M30 32 L30 35"
              stroke="#F5B731"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <span
        className={`mt-1 whitespace-nowrap text-[9px] leading-none font-extrabold tracking-[0.14em] uppercase ${
          isGolden ? 'text-[#92400E]' : 'text-[#6D544E]'
        }`}
      >
        {STAMP_POSTAL_VALUES[id]}
      </span>
    </div>
  );
}
