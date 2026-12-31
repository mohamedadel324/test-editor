import React, { useState } from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  gradient?: string;
  unit?: string;
  onChange: (val: number) => void;
  onCommit?: (val: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  gradient,
  unit = '',
  onChange,
  onCommit,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const formatVal = (v: number) => {
    if (step < 1) {
      const s = v.toFixed(2);
      return v > 0 ? `+${s}` : s;
    }
    const r = Math.round(v);
    return r > 0 && min < 0 ? `+${r}` : `${r}`;
  };

  const handleDoubleClick = () => {
    onChange(defaultValue);
    onCommit?.(defaultValue);
  };

  const commitText = () => {
    setEditing(false);
    const parsed = parseFloat(draft);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      onChange(clamped);
      onCommit?.(clamped);
    }
  };

  const pct = ((value - min) / (max - min)) * 100;
  const zeroPct = ((0 - min) / (max - min)) * 100;
  const isBipolar = min < 0 && max > 0;

  return (
    <div className="slider-row" onDoubleClick={handleDoubleClick} title="Double-click to reset">
      <div className="slider-header">
        <span className="slider-label">{label}</span>
        {editing ? (
          <input
            type="text"
            className="slider-number-input"
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitText();
              if (e.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <button
            type="button"
            className={`slider-value ${value !== defaultValue ? 'is-modified' : ''}`}
            onClick={() => {
              setDraft(String(step < 1 ? value.toFixed(2) : Math.round(value)));
              setEditing(true);
            }}
          >
            {formatVal(value)}
            {unit}
          </button>
        )}
      </div>

      <div className="slider-track-wrap">
        <div
          className="slider-track-bg"
          style={gradient ? { background: gradient } : undefined}
        >
          {!gradient && isBipolar && (
            <div
              className="slider-track-fill"
              style={{
                left: `${Math.min(pct, zeroPct)}%`,
                width: `${Math.abs(pct - zeroPct)}%`,
              }}
            />
          )}
          {!gradient && !isBipolar && (
            <div
              className="slider-track-fill"
              style={{
                left: '0%',
                width: `${pct}%`,
              }}
            />
          )}
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onMouseUp={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
          onTouchEnd={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
          className="slider-input"
        />
      </div>
    </div>
  );
};
