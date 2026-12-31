import React from 'react';
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react';
import { SliderControl } from './SliderControl';

interface CropPanelProps {
  aspectRatio: string;
  straighten: number;
  flipH: boolean;
  flipV: boolean;
  onAspectChange: (ratio: string) => void;
  onRotate90: (dir: 1 | -1) => void;
  onFlip: (axis: 'h' | 'v') => void;
  onStraighten: (val: number) => void;
  onCommitStraighten: () => void;
  onResetCrop: () => void;
}

const ASPECTS = [
  { id: 'original', label: 'Original' },
  { id: 'free', label: 'Free' },
  { id: '1:1', label: '1:1' },
  { id: '4:3', label: '4:3' },
  { id: '3:2', label: '3:2' },
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
];

export const CropPanel: React.FC<CropPanelProps> = ({
  aspectRatio,
  straighten,
  flipH,
  flipV,
  onAspectChange,
  onRotate90,
  onFlip,
  onStraighten,
  onCommitStraighten,
  onResetCrop,
}) => {
  return (
    <div className="crop-panel">
      <div className="crop-section-label">Aspect Ratio</div>
      <div className="aspect-grid">
        {ASPECTS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`aspect-btn ${aspectRatio === a.id ? 'is-active' : ''}`}
            onClick={() => onAspectChange(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="crop-section-label">Orientation</div>
      <div className="transform-actions">
        <button type="button" className="icon-action-btn" onClick={() => onRotate90(-1)} title="Rotate 90° Left">
          <RotateCcw size={15} /> 90° L
        </button>
        <button type="button" className="icon-action-btn" onClick={() => onRotate90(1)} title="Rotate 90° Right">
          <RotateCw size={15} /> 90° R
        </button>
        <button
          type="button"
          className={`icon-action-btn ${flipH ? 'is-active' : ''}`}
          onClick={() => onFlip('h')}
          title="Flip Horizontal"
        >
          <FlipHorizontal2 size={15} />
        </button>
        <button
          type="button"
          className={`icon-action-btn ${flipV ? 'is-active' : ''}`}
          onClick={() => onFlip('v')}
          title="Flip Vertical"
        >
          <FlipVertical2 size={15} />
        </button>
      </div>

      <SliderControl
        label="Straighten"
        value={straighten}
        min={-45}
        max={45}
        step={0.5}
        defaultValue={0}
        unit="°"
        onChange={onStraighten}
        onCommit={onCommitStraighten}
      />

      <button type="button" className="reset-crop-btn" onClick={onResetCrop}>
        Reset Crop &amp; Transform
      </button>
    </div>
  );
};
