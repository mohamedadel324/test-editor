import React, { useMemo, useRef, useState } from 'react';
import type { CurvePoint } from '../types/editor';
import { evaluateCurveLut } from '../utils/spline';

type ChannelKey = 'rgb' | 'red' | 'green' | 'blue';

interface ToneCurveEditorProps {
  curveRgb: CurvePoint[];
  curveRed: CurvePoint[];
  curveGreen: CurvePoint[];
  curveBlue: CurvePoint[];
  onChange: (channel: ChannelKey, points: CurvePoint[]) => void;
  onCommit: (channel: ChannelKey, points: CurvePoint[]) => void;
}

const CHANNEL_COLORS: Record<ChannelKey, string> = {
  rgb: '#e4e4e7',
  red: '#ef4444',
  green: '#22c55e',
  blue: '#3b82f6',
};

export const ToneCurveEditor: React.FC<ToneCurveEditorProps> = ({
  curveRgb,
  curveRed,
  curveGreen,
  curveBlue,
  onChange,
  onCommit,
}) => {
  const [channel, setChannel] = useState<ChannelKey>('rgb');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const activePoints =
    channel === 'rgb'
      ? curveRgb
      : channel === 'red'
      ? curveRed
      : channel === 'green'
      ? curveGreen
      : curveBlue;

  const size = 220;

  const curvePath = useMemo(() => {
    const lut = evaluateCurveLut(activePoints);
    let d = '';
    for (let i = 0; i < 256; i += 2) {
      const x = (i / 255) * size;
      const y = (1 - lut[i] / 255) * size;
      d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return d;
  }, [activePoints]);

  const getCoords = (e: React.PointerEvent<SVGSVGElement>): CurvePoint => {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 2) return;
    const pt = getCoords(e);
    const hitIdx = activePoints.findIndex(
      (p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 0.06
    );
    if (hitIdx !== -1) {
      setDragIndex(hitIdx);
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      return;
    }

    // Add new point
    const next = [...activePoints, pt].sort((a, b) => a.x - b.x);
    const newIdx = next.findIndex((p) => p === pt);
    setDragIndex(newIdx);
    onChange(channel, next);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragIndex === null) return;
    const pt = getCoords(e);
    const next = [...activePoints];
    const isFirst = dragIndex === 0;
    const isLast = dragIndex === next.length - 1;

    if (isFirst) {
      next[0] = { x: 0, y: pt.y };
    } else if (isLast) {
      next[next.length - 1] = { x: 1, y: pt.y };
    } else {
      const minX = next[dragIndex - 1].x + 0.02;
      const maxX = next[dragIndex + 1].x - 0.02;
      next[dragIndex] = { x: Math.max(minX, Math.min(maxX, pt.x)), y: pt.y };
    }
    onChange(channel, next);
  };

  const handlePointerUp = () => {
    if (dragIndex !== null) {
      setDragIndex(null);
      onCommit(channel, activePoints);
    }
  };

  const handleRemovePoint = (idx: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (idx === 0 || idx === activePoints.length - 1) return;
    const next = activePoints.filter((_, i) => i !== idx);
    onChange(channel, next);
    onCommit(channel, next);
  };

  const handleResetChannel = () => {
    const def = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
    onChange(channel, def);
    onCommit(channel, def);
  };

  return (
    <div className="curve-editor">
      <div className="curve-channels">
        {(['rgb', 'red', 'green', 'blue'] as ChannelKey[]).map((ch) => (
          <button
            key={ch}
            type="button"
            className={`curve-ch-btn ${channel === ch ? 'is-active' : ''}`}
            onClick={() => setChannel(ch)}
          >
            <span
              className="curve-ch-dot"
              style={{ backgroundColor: CHANNEL_COLORS[ch] }}
            />
            {ch.toUpperCase()}
          </button>
        ))}
        <button
          type="button"
          className="curve-reset-btn"
          onClick={handleResetChannel}
          title="Reset active curve"
        >
          Reset
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${size} ${size}`}
        className="curve-svg"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* 4x4 Grid */}
        {[0.25, 0.5, 0.75].map((t) => (
          <g key={t}>
            <line x1={t * size} y1={0} x2={t * size} y2={size} stroke="#2a2a32" strokeWidth="1" />
            <line x1={0} y1={t * size} x2={size} y2={t * size} stroke="#2a2a32" strokeWidth="1" />
          </g>
        ))}

        {/* Diagonal identity line */}
        <line
          x1={0}
          y1={size}
          x2={size}
          y2={0}
          stroke="#3f3f46"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {/* Spline */}
        <path
          d={curvePath}
          fill="none"
          stroke={CHANNEL_COLORS[channel]}
          strokeWidth="2"
        />

        {/* Control Points */}
        {activePoints.map((pt, i) => (
          <circle
            key={i}
            cx={pt.x * size}
            cy={(1 - pt.y) * size}
            r={dragIndex === i ? 5.5 : 4.5}
            fill="#18181b"
            stroke={CHANNEL_COLORS[channel]}
            strokeWidth="2"
            onDoubleClick={(e) => handleRemovePoint(i, e)}
            onContextMenu={(e) => handleRemovePoint(i, e)}
          />
        ))}
      </svg>
      <div className="curve-hint">Click to add point • Double-click point to remove</div>
    </div>
  );
};
