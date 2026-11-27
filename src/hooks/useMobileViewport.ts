import { useEffect, useState } from 'react';

export interface MobileViewportState {
  width: number;
  height: number;
  isMobilePortrait: boolean;
  isMobileLandscape: boolean;
}

/**
 * Pure helper to classify mobile portrait vs. compact mobile landscape viewports.
 * Covers phones from iPhone SE (667x375) through large phones (932x430) in landscape.
 */
export function evaluateMobileViewport(width: number, height: number): MobileViewportState {
  const safeW = Math.max(0, Number(width) || 0);
  const safeH = Math.max(0, Number(height) || 0);
  const isMobilePortrait = safeW < 768 && safeH >= safeW;
  const isMobileLandscape = safeW > safeH && safeH > 0 && safeH <= 540 && safeW <= 1024;

  return {
    width: safeW,
    height: safeH,
    isMobilePortrait,
    isMobileLandscape,
  };
}

export function useMobileViewport(): MobileViewportState {
  const [viewport, setViewport] = useState<MobileViewportState>(() => {
    if (typeof window === 'undefined') {
      return evaluateMobileViewport(1280, 800);
    }
    return evaluateMobileViewport(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleUpdate = () => {
      setViewport(evaluateMobileViewport(window.innerWidth, window.innerHeight));
    };

    handleUpdate();
    window.addEventListener('resize', handleUpdate);
    window.addEventListener('orientationchange', handleUpdate);
    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('orientationchange', handleUpdate);
    };
  }, []);

  return viewport;
}
