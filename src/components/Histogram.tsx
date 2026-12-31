import React, { useMemo } from 'react';
import type { HistogramData } from '../types/editor';

interface HistogramProps {
  data: HistogramData | null;
  showClipping: boolean;
  onToggleClipping: () => void;
}

function buildPath(bins: Uint32Array, maxCount: number, width: number, height: number): string {
  if (maxCount <= 0) return '';
  let d = `M 0 ${height} `;
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * width;
    const norm = Math.min(1, bins[i] / maxCount);
    const y = height - norm * (height - 4);
    d += `L ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  d += `L ${width} ${height} Z`;
  return d;
}

export const Histogram: React.FC<HistogramProps> = ({
  data,
  showClipping,
  onToggleClipping,
}) => {
  const w = 264;
  const h = 88;

  const paths = useMemo(() => {
    if (!data) return null;
    return {
      r: buildPath(data.r, data.maxCount, w, h),
      g: buildPath(data.g, data.maxCount, w, h),
      b: buildPath(data.b, data.maxCount, w, h),
      luma: buildPath(data.luma, data.maxCount, w, h),
    };
  }, [data]);

  return (
    <div className="histogram-box">
      <div className="histogram-header">
        <button
          type="button"
          className={`clip-indicator ${data?.shadowClipped ? 'is-active-shadow' : ''} ${
            showClipping ? 'is-pinned' : ''
          }`}
          onClick={onToggleClipping}
          title="Shadow Clipping Warning (J)"
        >
          ▲
        </button>
        <span className="histogram-title">HISTOGRAM</span>
        <button
          type="button"
          className={`clip-indicator ${data?.highlightClipped ? 'is-active-highlight' : ''} ${
            showClipping ? 'is-pinned' : ''
          }`}
          onClick={onToggleClipping}
          title="Highlight Clipping Warning (J)"
        >
          ▲
        </button>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="histogram-svg" preserveAspectRatio="none">
        {/* Subtle tonal zone grid lines */}
        <line x1={w * 0.25} y1={0} x2={w * 0.25} y2={h} stroke="#2a2a30" strokeWidth="1" />
        <line x1={w * 0.5} y1={0} x2={w * 0.5} y2={h} stroke="#2a2a30" strokeWidth="1" />
        <line x1={w * 0.75} y1={0} x2={w * 0.75} y2={h} stroke="#2a2a30" strokeWidth="1" />

        {paths && (
          <g style={{ mixBlendMode: 'screen' }}>
            <path d={paths.r} fill="rgba(239, 68, 68, 0.48)" />
            <path d={paths.g} fill="rgba(34, 197, 94, 0.48)" />
            <path d={paths.b} fill="rgba(59, 130, 246, 0.48)" />
            <path d={paths.luma} fill="rgba(228, 228, 231, 0.25)" />
          </g>
        )}
      </svg>
    </div>
  );
};
