'use client';

import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
  onError?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function bindWebGLContextLoss(
  domElement: HTMLCanvasElement,
  onLost: () => void,
  onRestored?: () => void
) {
  const handleLost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  const handleRestored = () => {
    onRestored?.();
  };
  domElement.addEventListener('webglcontextlost', handleLost, false);
  domElement.addEventListener('webglcontextrestored', handleRestored, false);
}

interface WebGLSafeBoundaryProps {
  children: ReactNode;
  onFallbackReady?: () => void;
  title?: string;
  subtitle?: string;
}

export function WebGLSafeBoundary({
  children,
  onFallbackReady,
  title = 'Oficina Postal del Polo Norte',
  subtitle = 'Tu dispositivo está mostrando el modo ligero navideño mientras seguimos enviando cartas a Santa.',
}: WebGLSafeBoundaryProps) {
  const [supported, setSupported] = useState<boolean>(true);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    const ok = checkWebGLSupport();
    if (!ok) {
      setSupported(false);
      onFallbackReady?.();
    }
  }, [onFallbackReady]);

  const fallbackUI = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#1E88E5] via-[#64B5F6] to-[#E1F5FE] p-6 text-center">
      <div className="max-w-xs rounded-3xl border border-white/75 bg-[#FFFBF2]/95 p-5 shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE8E6] text-[#E03A2F] shadow-inner">
          <Sparkles className="h-6 w-6 text-[#D99B26]" />
        </div>
        <h3 className="font-display mt-3 text-lg font-bold text-[#2D1B18]">
          {title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6D544E]">
          {subtitle}
        </p>
      </div>
    </div>
  );

  if (!supported || failed) {
    return fallbackUI;
  }

  return (
    <CanvasErrorBoundary
      fallback={fallbackUI}
      onError={() => {
        setFailed(true);
        onFallbackReady?.();
      }}
    >
      {children}
    </CanvasErrorBoundary>
  );
}
