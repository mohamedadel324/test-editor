import React, { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import type { CropRect, EditSettings } from '../types/editor';

interface ViewportProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  settings: EditSettings;
  cropMode: boolean;
  compareMode: 'none' | 'split' | 'hold';
  splitX: number;
  zoom: number;
  pan: { x: number; y: number };
  onSplitChange: (x: number) => void;
  onZoomChange: (z: number) => void;
  onPanChange: (p: { x: number; y: number }) => void;
  onCropChange: (crop: CropRect) => void;
  onCropCommit: () => void;
  onFilesDropped: (files: FileList) => void;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export const Viewport: React.FC<ViewportProps> = ({
  canvasRef,
  settings,
  cropMode,
  compareMode,
  splitX,
  zoom,
  pan,
  onSplitChange,
  onZoomChange,
  onPanChange,
  onCropChange,
  onCropCommit,
  onFilesDropped,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [cropDrag, setCropDrag] = useState<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const next = Math.max(0.2, Math.min(5, zoom * factor));
    onZoomChange(next);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (cropMode) return;
    if (e.button !== 0 && e.button !== 1) return;
    if (zoom <= 1 && e.button === 0) return;
    setIsDraggingPan(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  useEffect(() => {
    if (!isDraggingPan && !isDraggingSplit && !cropDrag) return;

    const handleMove = (e: MouseEvent) => {
      if (isDraggingPan) {
        onPanChange({
          x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
          y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
        });
      } else if (isDraggingSplit && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
        onSplitChange(x);
      } else if (cropDrag && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const dx = (e.clientX - cropDrag.startX) / rect.width;
        const dy = (e.clientY - cropDrag.startY) / rect.height;
        const sc = cropDrag.startCrop;
        let next: CropRect = { ...sc };

        if (cropDrag.handle === 'move') {
          next.x = Math.max(0, Math.min(1 - sc.w, sc.x + dx));
          next.y = Math.max(0, Math.min(1 - sc.h, sc.y + dy));
        } else if (cropDrag.handle === 'nw') {
          const nx = Math.max(0, Math.min(sc.x + sc.w - 0.08, sc.x + dx));
          const ny = Math.max(0, Math.min(sc.y + sc.h - 0.08, sc.y + dy));
          next = { x: nx, y: ny, w: sc.x + sc.w - nx, h: sc.y + sc.h - ny };
        } else if (cropDrag.handle === 'ne') {
          const ny = Math.max(0, Math.min(sc.y + sc.h - 0.08, sc.y + dy));
          const nw = Math.max(0.08, Math.min(1 - sc.x, sc.w + dx));
          next = { x: sc.x, y: ny, w: nw, h: sc.y + sc.h - ny };
        } else if (cropDrag.handle === 'sw') {
          const nx = Math.max(0, Math.min(sc.x + sc.w - 0.08, sc.x + dx));
          const nh = Math.max(0.08, Math.min(1 - sc.y, sc.h + dy));
          next = { x: nx, y: sc.y, w: sc.x + sc.w - nx, h: nh };
        } else if (cropDrag.handle === 'se') {
          const nw = Math.max(0.08, Math.min(1 - sc.x, sc.w + dx));
          const nh = Math.max(0.08, Math.min(1 - sc.y, sc.h + dy));
          next = { x: sc.x, y: sc.y, w: nw, h: nh };
        }
        onCropChange(next);
      }
    };

    const handleUp = () => {
      if (cropDrag) onCropCommit();
      setIsDraggingPan(false);
      setIsDraggingSplit(false);
      setCropDrag(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDraggingPan, isDraggingSplit, cropDrag, canvasRef, onPanChange, onSplitChange, onCropChange, onCropCommit]);

  const startCropDrag = (handle: DragHandle, e: React.MouseEvent) => {
    e.stopPropagation();
    setCropDrag({
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...settings.crop },
    });
  };

  return (
    <main
      ref={containerRef}
      className={`viewport ${zoom > 1 && !cropMode ? 'can-pan' : ''}`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files.length > 0) {
          onFilesDropped(e.dataTransfer.files);
        }
      }}
    >
      <div
        className="viewport-stage"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <div className="canvas-frame">
          <canvas ref={canvasRef} className="editor-canvas" />

          {/* Before / After Split Line */}
          {compareMode === 'split' && (
            <div
              className="split-divider"
              style={{ left: `${splitX * 100}%` }}
              onMouseDown={(e) => {
                e.stopPropagation();
                setIsDraggingSplit(true);
              }}
            >
              <div className="split-handle">
                <span>◀▶</span>
              </div>
              <span className="split-badge split-before">BEFORE</span>
              <span className="split-badge split-after">AFTER</span>
            </div>
          )}

          {compareMode === 'hold' && (
            <div className="hold-compare-badge">BEFORE (Original)</div>
          )}

          {/* Interactive Crop Overlay */}
          {cropMode && (
            <div className="crop-overlay">
              <div
                className="crop-box"
                style={{
                  left: `${settings.crop.x * 100}%`,
                  top: `${settings.crop.y * 100}%`,
                  width: `${settings.crop.w * 100}%`,
                  height: `${settings.crop.h * 100}%`,
                }}
                onMouseDown={(e) => startCropDrag('move', e)}
              >
                {/* Rule of thirds */}
                <div className="crop-grid-v1" />
                <div className="crop-grid-v2" />
                <div className="crop-grid-h1" />
                <div className="crop-grid-h2" />

                <div className="crop-handle nw" onMouseDown={(e) => startCropDrag('nw', e)} />
                <div className="crop-handle ne" onMouseDown={(e) => startCropDrag('ne', e)} />
                <div className="crop-handle sw" onMouseDown={(e) => startCropDrag('sw', e)} />
                <div className="crop-handle se" onMouseDown={(e) => startCropDrag('se', e)} />
              </div>
            </div>
          )}
        </div>
      </div>

      {dragOver && (
        <div className="drop-overlay">
          <Upload size={36} />
          <p>Drop photos to import into LuminaLab</p>
        </div>
      )}
    </main>
  );
};
