import { useEffect, useRef, useState } from 'react';

const A4_PREVIEW_WIDTH = 794;

export function useA4PreviewScale(maxScale = 0.9) {
  const previewWrapRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(maxScale);

  useEffect(() => {
    const container = previewWrapRef.current;
    if (!container) return undefined;

    const updateScale = () => {
      const availableWidth = Math.max(0, container.clientWidth - 32);
      setPreviewScale(Math.min(maxScale, availableWidth / A4_PREVIEW_WIDTH));
    };

    updateScale();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale);
      return () => window.removeEventListener('resize', updateScale);
    }

    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    return () => observer.disconnect();
  }, [maxScale]);

  return { previewWrapRef, previewScale };
}
