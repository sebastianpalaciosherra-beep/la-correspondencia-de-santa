'use client';

import { Sparkles } from 'lucide-react';

export function NorthPoleLoader({
  label = 'Preparando magia del Polo Norte...',
}: {
  label?: string;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#1E88E5]/25 via-[#64B5F6]/20 to-[#E1F5FE]/40 p-6 text-center backdrop-blur-xs">
      <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FFD54F] bg-white/95 shadow-lg">
        <Sparkles className="h-7 w-7 animate-pulse text-[#E53935]" />
      </div>
      <p className="font-display text-sm font-bold text-white drop-shadow sm:text-base">
        {label}
      </p>
    </div>
  );
}
