import React from 'react';
import { SliderControl } from './SliderControl';

interface ColorGradingPanelProps {
  shadowHue: number;
  shadowSat: number;
  highlightHue: number;
  highlightSat: number;
  gradingBalance: number;
  onChange: (key: string, value: number) => void;
  onCommit: (label: string) => void;
}

const HUE_GRADIENT =
  'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)';

export const ColorGradingPanel: React.FC<ColorGradingPanelProps> = ({
  shadowHue,
  shadowSat,
  highlightHue,
  highlightSat,
  gradingBalance,
  onChange,
  onCommit,
}) => {
  return (
    <div className="grading-panel">
      <div className="grading-group">
        <div className="grading-subtitle">
          <span>Shadows</span>
          <span
            className="grading-dot"
            style={{ backgroundColor: `hsl(${shadowHue}, ${Math.max(25, shadowSat)}%, 52%)` }}
          />
        </div>
        <SliderControl
          label="Hue"
          value={shadowHue}
          min={0}
          max={360}
          defaultValue={220}
          unit="°"
          gradient={HUE_GRADIENT}
          onChange={(v) => onChange('shadowHue', v)}
          onCommit={() => onCommit('Shadow Hue')}
        />
        <SliderControl
          label="Saturation"
          value={shadowSat}
          min={0}
          max={100}
          defaultValue={0}
          onChange={(v) => onChange('shadowSat', v)}
          onCommit={() => onCommit('Shadow Saturation')}
        />
      </div>

      <div className="grading-group">
        <div className="grading-subtitle">
          <span>Highlights</span>
          <span
            className="grading-dot"
            style={{ backgroundColor: `hsl(${highlightHue}, ${Math.max(25, highlightSat)}%, 52%)` }}
          />
        </div>
        <SliderControl
          label="Hue"
          value={highlightHue}
          min={0}
          max={360}
          defaultValue={40}
          unit="°"
          gradient={HUE_GRADIENT}
          onChange={(v) => onChange('highlightHue', v)}
          onCommit={() => onCommit('Highlight Hue')}
        />
        <SliderControl
          label="Saturation"
          value={highlightSat}
          min={0}
          max={100}
          defaultValue={0}
          onChange={(v) => onChange('highlightSat', v)}
          onCommit={() => onCommit('Highlight Saturation')}
        />
      </div>

      <SliderControl
        label="Balance"
        value={gradingBalance}
        min={-100}
        max={100}
        defaultValue={0}
        onChange={(v) => onChange('gradingBalance', v)}
        onCommit={() => onCommit('Grading Balance')}
      />
    </div>
  );
};
