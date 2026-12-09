import { useEffect, useRef, useState } from 'react';

const A4_PREVIEW_WIDTH = 794;

function getFontScaledMax(baseMax) {
  if (typeof document === 'undefined') return baseMax;
  const parsed = parseFloat(document.documentElement.style.fontSize || '17');
  const fontSize = Number.isFinite(parsed) && parsed > 0 ? parsed : 17;
  const ratio = fontSize / 17;
  return Math.max(0.72, Math.min(1.12, baseMax * ratio));
}

export function useA4PreviewScale(maxScale = 0.9) {
  const previewWrapRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(() => getFontScaledMax(maxScale));

  useEffect(() => {
    const container = previewWrapRef.current;
    if (!container) return undefined;

    const updateScale = () => {
      const availableWidth = Math.max(0, container.clientWidth - 32);
      const effectiveMax = getFontScaledMax(maxScale);
      setPreviewScale(Math.min(effectiveMax, availableWidth / A4_PREVIEW_WIDTH));
    };

    updateScale();

    const styleObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(updateScale)
        : null;
    if (styleObserver) {
      styleObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style']
      });
    }

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale);
      return () => {
        window.removeEventListener('resize', updateScale);
        styleObserver?.disconnect();
      };
    }

    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    return () => {
      observer.disconnect();
      styleObserver?.disconnect();
    };
  }, [maxScale]);

  return { previewWrapRef, previewScale };
}
