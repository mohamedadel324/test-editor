import type { CurvePoint } from '../types/editor';

/**
 * Evaluates a monotone cubic Hermite spline (Fritsch-Carlson) for a sorted list of CurvePoints.
 * Returns a 256-entry Float32Array mapped to [0, 1].
 */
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

  // Secant slopes
  const d: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    d[i] = dx > 1e-6 ? (ys[i + 1] - ys[i]) / dx : 0;
  }

  // Tangents
  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (d[i - 1] + d[i]) * 0.5;
    }
  }

  // Enforce monotonicity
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
        const h00 = 2 * t3 - 3 * t2 + 1;
        const h10 = t3 - 2 * t2 + t;
        const h01 = -2 * t3 + 3 * t2;
        const h11 = t3 - t2;
        y = h00 * ys[seg] + h10 * dx * m[seg] + h01 * ys[seg + 1] + h11 * dx * m[seg + 1];
      }
    }
    lut[i] = Math.max(0, Math.min(255, Math.round(y * 255)));
  }

  return lut;
}

/**
 * Packs R, G, B, and Master RGB curves into a 256x1 RGBA Uint8Array texture.
 * Channel R = red curve, G = green curve, B = blue curve, A = master RGB curve.
 */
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
