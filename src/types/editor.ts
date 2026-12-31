export type CurvePoint = {
  x: number;
  y: number;
};

export type HslBandKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'aqua'
  | 'blue'
  | 'purple'
  | 'magenta';

export type HslBand = {
  hue: number; // -100 to 100
  sat: number; // -100 to 100
  lum: number; // -100 to 100
};

export type CropRect = {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
};

export type EditSettings = {
  // Basic / Light
  exposure: number; // -5 to 5
  contrast: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100

  // Color
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  vibrance: number; // -100 to 100
  saturation: number; // -100 to 100

  // Presence & Detail
  clarity: number; // -100 to 100
  dehaze: number; // -100 to 100
  sharpen: number; // 0 to 100

  // Tone Curve
  curveRgb: CurvePoint[];
  curveRed: CurvePoint[];
  curveGreen: CurvePoint[];
  curveBlue: CurvePoint[];

  // HSL Mixer
  hsl: Record<HslBandKey, HslBand>;

  // Color Grading (Split Toning)
  shadowHue: number; // 0 to 360
  shadowSat: number; // 0 to 100
  highlightHue: number; // 0 to 360
  highlightSat: number; // 0 to 100
  gradingBalance: number; // -100 to 100

  // Effects
  vignetteAmount: number; // -100 to 100
  vignetteMidpoint: number; // 0 to 100
  vignetteFeather: number; // 0 to 100
  grainAmount: number; // 0 to 100
  grainSize: number; // 1 to 100

  // Crop & Transform
  rotate90: 0 | 1 | 2 | 3;
  straighten: number; // -45 to 45
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
  aspectRatio: string;
};

export type HistoryEntry = {
  id: string;
  label: string;
  timestamp: number;
  settings: EditSettings;
};

export type PhotoItem = {
  id: string;
  name: string;
  width: number;
  height: number;
  url: string;
  thumbnailUrl: string;
  fileSize?: number;
  settings: EditSettings;
  history: HistoryEntry[];
  historyIndex: number;
};

export type Preset = {
  id: string;
  name: string;
  category: string;
  isCustom?: boolean;
  settings: Partial<EditSettings>;
};

export type HistogramData = {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
  maxCount: number;
  shadowClipped: boolean;
  highlightClipped: boolean;
};

export const DEFAULT_CURVE: CurvePoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
];

export const DEFAULT_HSL: Record<HslBandKey, HslBand> = {
  red: { hue: 0, sat: 0, lum: 0 },
  orange: { hue: 0, sat: 0, lum: 0 },
  yellow: { hue: 0, sat: 0, lum: 0 },
  green: { hue: 0, sat: 0, lum: 0 },
  aqua: { hue: 0, sat: 0, lum: 0 },
  blue: { hue: 0, sat: 0, lum: 0 },
  purple: { hue: 0, sat: 0, lum: 0 },
  magenta: { hue: 0, sat: 0, lum: 0 },
};

export function createDefaultSettings(): EditSettings {
  return {
    exposure: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    temperature: 0,
    tint: 0,
    vibrance: 0,
    saturation: 0,
    clarity: 0,
    dehaze: 0,
    sharpen: 0,
    curveRgb: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    curveRed: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    curveGreen: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    curveBlue: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    hsl: {
      red: { hue: 0, sat: 0, lum: 0 },
      orange: { hue: 0, sat: 0, lum: 0 },
      yellow: { hue: 0, sat: 0, lum: 0 },
      green: { hue: 0, sat: 0, lum: 0 },
      aqua: { hue: 0, sat: 0, lum: 0 },
      blue: { hue: 0, sat: 0, lum: 0 },
      purple: { hue: 0, sat: 0, lum: 0 },
      magenta: { hue: 0, sat: 0, lum: 0 },
    },
    shadowHue: 220,
    shadowSat: 0,
    highlightHue: 40,
    highlightSat: 0,
    gradingBalance: 0,
    vignetteAmount: 0,
    vignetteMidpoint: 50,
    vignetteFeather: 50,
    grainAmount: 0,
    grainSize: 25,
    rotate90: 0,
    straighten: 0,
    flipH: false,
    flipV: false,
    crop: { x: 0, y: 0, w: 1, h: 1 },
    aspectRatio: 'original',
  };
}

export function cloneSettings(s: EditSettings): EditSettings {
  return {
    ...s,
    curveRgb: s.curveRgb.map((p) => ({ ...p })),
    curveRed: s.curveRed.map((p) => ({ ...p })),
    curveGreen: s.curveGreen.map((p) => ({ ...p })),
    curveBlue: s.curveBlue.map((p) => ({ ...p })),
    hsl: {
      red: { ...s.hsl.red },
      orange: { ...s.hsl.orange },
      yellow: { ...s.hsl.yellow },
      green: { ...s.hsl.green },
      aqua: { ...s.hsl.aqua },
      blue: { ...s.hsl.blue },
      purple: { ...s.hsl.purple },
      magenta: { ...s.hsl.magenta },
    },
    crop: { ...s.crop },
  };
}
