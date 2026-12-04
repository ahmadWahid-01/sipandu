import React, { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';

export function SignaturePadModal({ open, onClose, onSave, title = 'Buat Tanda Tangan' }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const [inkColor, setInkColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(3);
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    if (!open) return;
    setHasStroke(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, [open]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    drawingRef.current = true;
    lastPointRef.current = getPoint(e);
    setHasStroke(true);
  };

  const draw = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    const prev = lastPointRef.current || pt;

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const endDraw = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    const dataUrl = canvas.toDataURL('image/png');
    canvas.toBlob((blob) => {
      if (blob) {
        onSave(blob, dataUrl);
      }
    }, 'image/png');
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-accent-dark">Warna Tinta:</span>
            {[
              { color: '#000000', label: 'Hitam' },
              { color: '#1e3a8a', label: 'Biru Tua' },
              { color: '#593A2B', label: 'Cokelat' }
            ].map((item) => (
              <button
                key={item.color}
                type="button"
                onClick={() => setInkColor(item.color)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer flex items-center gap-1.5 ${
                  inkColor === item.color
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-accent-border bg-white text-[#302820]'
                }`}
              >
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-accent-dark">Tebal:</span>
            <input
              type="range"
              min="1.5"
              max="6"
              step="0.5"
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
              className="w-20 accent-theme cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-xl border-2 border-dashed border-accent-border bg-white overflow-hidden touch-none">
          <canvas
            ref={canvasRef}
            width={560}
            height={220}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={endDraw}
            className="w-full h-48 cursor-crosshair block"
          />
        </div>
        <p className="text-[11px] text-accent-muted">
          Goreskan tanda tangan di kotak putih di atas menggunakan mouse, touchpad, atau layar sentuh.
        </p>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 rounded-xl border border-accent-border bg-accent-subtle text-accent-dark text-xs font-bold cursor-pointer hover:bg-accent-soft"
          >
            Bersihkan
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-accent-border text-xs font-bold text-accent-dark cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!hasStroke}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Gunakan TTD Ini
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
