import type { CurvePoint } from '../types/editor';

export function evaluateCurveLut(points: CurvePoint[]): Uint8Array {
  const lut = new Uint8Array(256);
  const sorted = [...points].sort((a, b) => a.x - b.x);

  if (sorted.length < 2) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }

  const n = sorted.length;
  const xs = sorted.map((p) => p.x);
  const ys = sorted.map((p) => p.y);

  const d: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    d[i] = dx > 1e-6 ? (ys[i + 1] - ys[i]) / dx : 0;
  }

  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) * 0.5;
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-6) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const t = 3 / h;
        m[i] = t * a * d[i];
        m[i + 1] = t * b * d[i];
      }
    }
  }

  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let y: number;
    if (x <= xs[0]) {
      y = ys[0];
    } else if (x >= xs[n - 1]) {
      y = ys[n - 1];
    } else {
      let seg = 0;
      for (let j = 0; j < n - 1; j++) {
        if (x >= xs[j] && x <= xs[j + 1]) {
          seg = j;
          break;
        }
      }
      const dx = xs[seg + 1] - xs[seg];
      if (dx <= 1e-6) {
        y = ys[seg];
      } else {
        const t = (x - xs[seg]) / dx;
        const t2 = t * t;
        const t3 = t2 * t;
        y =
          (2 * t3 - 3 * t2 + 1) * ys[seg] +
          (t3 - 2 * t2 + t) * dx * m[seg] +
          (-2 * t3 + 3 * t2) * ys[seg + 1] +
          (t3 - t2) * dx * m[seg + 1];
      }
    }
    lut[i] = Math.max(0, Math.min(255, Math.round(y * 255)));
  }

  return lut;
}

export function buildCurveLutTexture(
  rgb: CurvePoint[],
  red: CurvePoint[],
  green: CurvePoint[],
  blue: CurvePoint[]
): Uint8Array {
  const lutRgb = evaluateCurveLut(rgb);
  const lutR = evaluateCurveLut(red);
  const lutG = evaluateCurveLut(green);
  const lutB = evaluateCurveLut(blue);

  const data = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    data[i * 4 + 0] = lutR[i];
    data[i * 4 + 1] = lutG[i];
    data[i * 4 + 2] = lutB[i];
    data[i * 4 + 3] = lutRgb[i];
  }
  return data;
}
