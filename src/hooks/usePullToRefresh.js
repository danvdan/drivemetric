import { useState, useEffect, useRef } from "react";

const THRESHOLD = 72; // px to pull before triggering

export function usePullToRefresh(onRefresh) {
  const [pulling, setPulling] = useState(false);
  const [pullY, setPullY] = useState(0);
  const startY = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = document.documentElement;

    const onTouchStart = (e) => {
      // Only activate when scrolled to top
      if (window.scrollY === 0) {
        startY.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e) => {
      if (startY.current === null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0 && window.scrollY === 0) {
        setPulling(true);
        setPullY(Math.min(dy * 0.45, THRESHOLD + 20));
        e.preventDefault();
      }
    };

    const onTouchEnd = () => {
      if (pulling && pullY >= THRESHOLD) {
        onRefresh();
      }
      setPulling(false);
      setPullY(0);
      startY.current = null;
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [pulling, pullY, onRefresh]);

  return { pullY, pulling, triggered: pullY >= THRESHOLD };
}