import React, { useState } from 'react';
import type { HslBand, HslBandKey } from '../types/editor';
import { SliderControl } from './SliderControl';

interface HslPanelProps {
  hsl: Record<HslBandKey, HslBand>;
  onChange: (band: HslBandKey, prop: keyof HslBand, value: number) => void;
  onCommit: (label: string) => void;
}

const BANDS: { key: HslBandKey; label: string; color: string }[] = [
  { key: 'red', label: 'Red', color: '#ef4444' },
  { key: 'orange', label: 'Orange', color: '#f97316' },
  { key: 'yellow', label: 'Yellow', color: '#eab308' },
  { key: 'green', label: 'Green', color: '#22c55e' },
  { key: 'aqua', label: 'Aqua', color: '#06b6d4' },
  { key: 'blue', label: 'Blue', color: '#3b82f6' },
  { key: 'purple', label: 'Purple', color: '#a855f7' },
  { key: 'magenta', label: 'Magenta', color: '#ec4899' },
];

export const HslPanel: React.FC<HslPanelProps> = ({ hsl, onChange, onCommit }) => {
  const [tab, setTab] = useState<'hue' | 'sat' | 'lum'>('sat');

  return (
    <div className="hsl-panel">
      <div className="segmented-tabs">
        {(['hue', 'sat', 'lum'] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`seg-btn ${tab === t ? 'is-active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'hue' ? 'Hue' : t === 'sat' ? 'Saturation' : 'Luminance'}
          </button>
        ))}
      </div>

      <div className="hsl-sliders">
        {BANDS.map((b) => (
          <div key={b.key} className="hsl-row">
            <span className="hsl-swatch" style={{ backgroundColor: b.color }} />
            <div className="hsl-slider-wrap">
              <SliderControl
                label={b.label}
                value={hsl[b.key][tab]}
                min={-100}
                max={100}
                onChange={(v) => onChange(b.key, tab, v)}
                onCommit={() => onCommit(`HSL ${b.label} ${tab}`)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
