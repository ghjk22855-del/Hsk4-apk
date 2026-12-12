import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Eye, EyeOff, Undo2 } from 'lucide-react';

interface HanziCanvasProps {
  targetHanzi: string;
}

interface StrokePoint {
  x: number;
  y: number;
}

export const HanziCanvas: React.FC<HanziCanvasProps> = ({ targetHanzi }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const [currentStroke, setCurrentStroke] = useState<StrokePoint[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showGhostGuide, setShowGhostGuide] = useState(false);

  useEffect(() => {
    setStrokes([]);
    setCurrentStroke([]);
    setShowGhostGuide(false);
  }, [targetHanzi]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 248;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 7.5;

    const drawPath = (pts: StrokePoint[]) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
      }
      ctx.stroke();
    };

    strokes.forEach(drawPath);
    drawPath(currentStroke);
  }, [strokes, currentStroke]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 248,
      y: ((e.clientY - rect.top) / rect.height) * 248,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    setIsDrawing(true);
    setCurrentStroke([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getPoint(e);
    setCurrentStroke((prev) => [...prev, pt]);
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentStroke.length > 0) {
      setStrokes((prev) => [...prev, currentStroke]);
      setCurrentStroke([]);
    }
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setStrokes([]);
    setCurrentStroke([]);
  };

  return (
    <div className="flex flex-col items-center space-y-2.5">
      <div className="flex items-center justify-between w-full max-w-[248px] text-xs text-slate-400">
        <span className="font-medium">Тахтачаи навишт (米字格)</span>
        <button
          type="button"
          onClick={() => setShowGhostGuide((prev) => !prev)}
          className="inline-flex items-center gap-1 font-semibold text-slate-300 hover:text-white"
        >
          {showGhostGuide ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Пинҳон</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Намуна</span>
            </>
          )}
        </button>
      </div>

      <div className="relative w-[248px] h-[248px] bg-[#0B1120] border border-slate-700 rounded-xl overflow-hidden select-none touch-none shadow-inner">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 248 248"
          aria-hidden="true"
        >
          <line
            x1="124"
            y1="0"
            x2="124"
            y2="248"
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1="0"
            y1="124"
            x2="248"
            y2="124"
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1="0"
            y1="0"
            x2="248"
            y2="248"
            stroke="#1E293B"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1="248"
            y1="0"
            x2="0"
            y2="248"
            stroke="#1E293B"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </svg>

        {showGhostGuide && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none font-hanzi text-slate-600/45 leading-none"
            style={{
              fontSize:
                targetHanzi.length >= 3
                  ? '72px'
                  : targetHanzi.length === 2
                  ? '108px'
                  : '152px',
            }}
            aria-hidden="true"
          >
            {targetHanzi}
          </div>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 w-full h-full cursor-crosshair"
        />
      </div>

      <div className="flex items-center justify-between w-full max-w-[248px] gap-2">
        <button
          type="button"
          onClick={handleUndo}
          disabled={strokes.length === 0}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>Қафо</span>
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={strokes.length === 0}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Eraser className="w-3.5 h-3.5" />
          <span>Тоза кардан</span>
        </button>
      </div>
    </div>
  );
};
