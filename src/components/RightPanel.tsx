import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Crop, Wand2 } from 'lucide-react';
import type { CurvePoint, EditSettings, HistogramData, HslBand, HslBandKey } from '../types/editor';
import { Histogram } from './Histogram';
import { SliderControl } from './SliderControl';
import { ToneCurveEditor } from './ToneCurveEditor';
import { HslPanel } from './HslPanel';
import { ColorGradingPanel } from './ColorGradingPanel';
import { CropPanel } from './CropPanel';

interface RightPanelProps {
  settings: EditSettings;
  histogram: HistogramData | null;
  showClipping: boolean;
  cropMode: boolean;
  onToggleClipping: () => void;
  onToggleCropMode: () => void;
  onAutoTone: () => void;
  onUpdateSetting: <K extends keyof EditSettings>(key: K, value: EditSettings[K]) => void;
  onCommitHistory: (label: string) => void;
  onCurveChange: (ch: 'rgb' | 'red' | 'green' | 'blue', pts: CurvePoint[]) => void;
  onCurveCommit: (ch: 'rgb' | 'red' | 'green' | 'blue', pts: CurvePoint[]) => void;
  onHslChange: (band: HslBandKey, prop: keyof HslBand, val: number) => void;
  onAspectChange: (ratio: string) => void;
  onRotate90: (dir: 1 | -1) => void;
  onFlip: (axis: 'h' | 'v') => void;
  onResetCrop: () => void;
}

type SectionKey =
  | 'light'
  | 'color'
  | 'presence'
  | 'curve'
  | 'hsl'
  | 'grading'
  | 'effects'
  | 'crop';

export const RightPanel: React.FC<RightPanelProps> = ({
  settings,
  histogram,
  showClipping,
  cropMode,
  onToggleClipping,
  onToggleCropMode,
  onAutoTone,
  onUpdateSetting,
  onCommitHistory,
  onCurveChange,
  onCurveCommit,
  onHslChange,
  onAspectChange,
  onRotate90,
  onFlip,
  onResetCrop,
}) => {
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    light: true,
    color: true,
    presence: false,
    curve: false,
    hsl: false,
    grading: false,
    effects: false,
    crop: false,
  });

  const toggle = (key: SectionKey) => {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderSection = (key: SectionKey, title: string, children: React.ReactNode) => (
    <div className="accordion-section">
      <button type="button" className="accordion-header" onClick={() => toggle(key)}>
        <span>{title}</span>
        {open[key] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open[key] && <div className="accordion-body">{children}</div>}
    </div>
  );

  return (
    <aside className="right-panel">
      <Histogram
        data={histogram}
        showClipping={showClipping}
        onToggleClipping={onToggleClipping}
      />

      <div className="develop-quick-bar">
        <button type="button" className="quick-btn" onClick={onAutoTone} title="Auto Tone">
          <Wand2 size={14} /> Auto
        </button>
        <button
          type="button"
          className={`quick-btn ${cropMode ? 'is-active' : ''}`}
          onClick={() => {
            onToggleCropMode();
            if (!cropMode) setOpen((p) => ({ ...p, crop: true }));
          }}
          title="Crop & Straighten (C)"
        >
          <Crop size={14} /> {cropMode ? 'Done Crop' : 'Crop'}
        </button>
      </div>

      <div className="panel-scroll">
        {renderSection(
          'light',
          'Light',
          <>
            <SliderControl
              label="Exposure"
              value={settings.exposure}
              min={-5}
              max={5}
              step={0.05}
              onChange={(v) => onUpdateSetting('exposure', v)}
              onCommit={() => onCommitHistory('Exposure')}
            />
            <SliderControl
              label="Contrast"
              value={settings.contrast}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('contrast', v)}
              onCommit={() => onCommitHistory('Contrast')}
            />
            <SliderControl
              label="Highlights"
              value={settings.highlights}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('highlights', v)}
              onCommit={() => onCommitHistory('Highlights')}
            />
            <SliderControl
              label="Shadows"
              value={settings.shadows}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('shadows', v)}
              onCommit={() => onCommitHistory('Shadows')}
            />
            <SliderControl
              label="Whites"
              value={settings.whites}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('whites', v)}
              onCommit={() => onCommitHistory('Whites')}
            />
            <SliderControl
              label="Blacks"
              value={settings.blacks}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('blacks', v)}
              onCommit={() => onCommitHistory('Blacks')}
            />
          </>
        )}

        {renderSection(
          'color',
          'Color',
          <>
            <SliderControl
              label="Temperature"
              value={settings.temperature}
              min={-100}
              max={100}
              gradient="linear-gradient(to right, #3b82f6, #71717a, #f59e0b)"
              onChange={(v) => onUpdateSetting('temperature', v)}
              onCommit={() => onCommitHistory('Temperature')}
            />
            <SliderControl
              label="Tint"
              value={settings.tint}
              min={-100}
              max={100}
              gradient="linear-gradient(to right, #22c55e, #71717a, #ec4899)"
              onChange={(v) => onUpdateSetting('tint', v)}
              onCommit={() => onCommitHistory('Tint')}
            />
            <SliderControl
              label="Vibrance"
              value={settings.vibrance}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('vibrance', v)}
              onCommit={() => onCommitHistory('Vibrance')}
            />
            <SliderControl
              label="Saturation"
              value={settings.saturation}
              min={-100}
              max={100}
              gradient="linear-gradient(to right, #52525b, #ef4444, #eab308, #22c55e, #3b82f6)"
              onChange={(v) => onUpdateSetting('saturation', v)}
              onCommit={() => onCommitHistory('Saturation')}
            />
          </>
        )}

        {renderSection(
          'presence',
          'Presence & Detail',
          <>
            <SliderControl
              label="Clarity"
              value={settings.clarity}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('clarity', v)}
              onCommit={() => onCommitHistory('Clarity')}
            />
            <SliderControl
              label="Dehaze"
              value={settings.dehaze}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('dehaze', v)}
              onCommit={() => onCommitHistory('Dehaze')}
            />
            <SliderControl
              label="Sharpen"
              value={settings.sharpen}
              min={0}
              max={100}
              onChange={(v) => onUpdateSetting('sharpen', v)}
              onCommit={() => onCommitHistory('Sharpen')}
            />
          </>
        )}

        {renderSection(
          'curve',
          'Tone Curve',
          <ToneCurveEditor
            curveRgb={settings.curveRgb}
            curveRed={settings.curveRed}
            curveGreen={settings.curveGreen}
            curveBlue={settings.curveBlue}
            onChange={onCurveChange}
            onCommit={onCurveCommit}
          />
        )}

        {renderSection(
          'hsl',
          'Color Mixer (HSL)',
          <HslPanel
            hsl={settings.hsl}
            onChange={onHslChange}
            onCommit={onCommitHistory}
          />
        )}

        {renderSection(
          'grading',
          'Color Grading',
          <ColorGradingPanel
            shadowHue={settings.shadowHue}
            shadowSat={settings.shadowSat}
            highlightHue={settings.highlightHue}
            highlightSat={settings.highlightSat}
            gradingBalance={settings.gradingBalance}
            onChange={(k, v) => onUpdateSetting(k as keyof EditSettings, v as never)}
            onCommit={onCommitHistory}
          />
        )}

        {renderSection(
          'effects',
          'Effects',
          <>
            <SliderControl
              label="Vignette"
              value={settings.vignetteAmount}
              min={-100}
              max={100}
              onChange={(v) => onUpdateSetting('vignetteAmount', v)}
              onCommit={() => onCommitHistory('Vignette')}
            />
            <SliderControl
              label="Midpoint"
              value={settings.vignetteMidpoint}
              min={0}
              max={100}
              defaultValue={50}
              onChange={(v) => onUpdateSetting('vignetteMidpoint', v)}
              onCommit={() => onCommitHistory('Vignette Midpoint')}
            />
            <SliderControl
              label="Feather"
              value={settings.vignetteFeather}
              min={0}
              max={100}
              defaultValue={50}
              onChange={(v) => onUpdateSetting('vignetteFeather', v)}
              onCommit={() => onCommitHistory('Vignette Feather')}
            />
            <SliderControl
              label="Film Grain"
              value={settings.grainAmount}
              min={0}
              max={100}
              onChange={(v) => onUpdateSetting('grainAmount', v)}
              onCommit={() => onCommitHistory('Film Grain')}
            />
            <SliderControl
              label="Grain Size"
              value={settings.grainSize}
              min={1}
              max={100}
              defaultValue={25}
              onChange={(v) => onUpdateSetting('grainSize', v)}
              onCommit={() => onCommitHistory('Grain Size')}
            />
          </>
        )}

        {renderSection(
          'crop',
          'Crop & Transform',
          <CropPanel
            aspectRatio={settings.aspectRatio}
            straighten={settings.straighten}
            flipH={settings.flipH}
            flipV={settings.flipV}
            onAspectChange={onAspectChange}
            onRotate90={onRotate90}
            onFlip={onFlip}
            onStraighten={(v) => onUpdateSetting('straighten', v)}
            onCommitStraighten={() => onCommitHistory('Straighten')}
            onResetCrop={onResetCrop}
          />
        )}
      </div>
    </aside>
  );
};
