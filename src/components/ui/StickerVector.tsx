'use client';

export type StickerId = 'baston' | 'pino' | 'copo' | 'regalo';

/**
 * Stickers vectoriales editoriales propios en la paleta oficial
 * (#E03A2F, #F5B731, #2A8CE2, #1E7F4B, #FFFDF7), sin emojis nativos.
 */
export function StickerVector({
  id,
  className = 'h-6 w-6',
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    case 'baston':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path
            d="M14 31 V14 A6 6 0 0 1 26 14 V16"
            fill="none"
            stroke="#FFFDF7"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M14 31 V14 A6 6 0 0 1 26 14 V16"
            fill="none"
            stroke="#E03A2F"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M14 27 V23 M14 19 V15 M17 9.5 L20.5 8.5 M25.5 13 V16"
            fill="none"
            stroke="#FFFDF7"
            strokeWidth="5.2"
            strokeLinecap="butt"
          />
          <path
            d="M14 31 V14 A6 6 0 0 1 26 14 V16"
            fill="none"
            stroke="#B71C1C"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      );
    case 'pino':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="15.5" y="27" width="5" height="6" rx="1.2" fill="#795548" />
          <polygon points="18,12 7,28 29,28" fill="#1E7F4B" />
          <polygon points="18,7 9.5,20 26.5,20" fill="#2E945B" />
          <polygon points="18,4 13,12 23,12" fill="#FFFDF7" opacity="0.92" />
          <circle cx="18" cy="4.2" r="2.2" fill="#F5B731" />
          <circle cx="14" cy="21" r="1.8" fill="#E03A2F" />
          <circle cx="22" cy="23.5" r="1.8" fill="#F5B731" />
          <circle cx="19" cy="15.5" r="1.6" fill="#2A8CE2" />
        </svg>
      );
    case 'copo':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <g
            stroke="#2A8CE2"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="4" x2="18" y2="32" />
            <line x1="5.9" y1="11" x2="30.1" y2="25" />
            <line x1="30.1" y1="11" x2="5.9" y2="25" />
            <polyline points="14.5,7.5 18,11 21.5,7.5" fill="none" />
            <polyline points="14.5,28.5 18,25 21.5,28.5" fill="none" />
            <polyline points="8.5,15.5 11.8,14.5 10.5,11" fill="none" />
            <polyline points="27.5,20.5 24.2,21.5 25.5,25" fill="none" />
          </g>
          <circle cx="18" cy="18" r="3" fill="#FFFDF7" stroke="#2A8CE2" strokeWidth="1.8" />
        </svg>
      );
    case 'regalo':
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="6" y="14" width="24" height="17" rx="3" fill="#E03A2F" />
          <rect x="5" y="11" width="26" height="5" rx="2" fill="#C62828" />
          <rect x="15.5" y="11" width="5" height="20" fill="#F5B731" />
          <rect x="6" y="19.5" width="24" height="4" fill="#F5B731" />
          <path
            d="M18 11 C13 11, 10 6, 14 5.5 C16.5 5.2, 18 8.5, 18 11 C18 8.5, 19.5 5.2, 22 5.5 C26 6, 23 11, 18 11 Z"
            fill="#F5B731"
          />
        </svg>
      );
  }
}

export function BoutiqueCrest({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="#E03A2F" stroke="#F5B731" strokeWidth="2.4" />
      <path d="M9 17 C9 9, 27 9, 27 17 Z" fill="#C62828" />
      <rect x="8" y="15.5" width="20" height="4" rx="2" fill="#FFFDF7" />
      <circle cx="25" cy="9.5" r="3" fill="#FFFDF7" />
      <polygon
        points="18,20 20,24.5 24.8,25 21.2,28.2 22.2,33 18,30.5 13.8,33 14.8,28.2 11.2,25 16,24.5"
        fill="#F5B731"
      />
    </svg>
  );
}
