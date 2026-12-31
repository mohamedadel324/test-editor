import { createDefaultSettings, type PhotoItem } from '../types/editor';

function drawAlpineSunset(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#0f1c3f');
  sky.addColorStop(0.38, '#2b4570');
  sky.addColorStop(0.68, '#b4536a');
  sky.addColorStop(0.88, '#f08a4b');
  sky.addColorStop(1, '#fbd38d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun glow
  const sunX = w * 0.62;
  const sunY = h * 0.44;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, w * 0.35);
  sunGlow.addColorStop(0, 'rgba(255, 245, 210, 0.95)');
  sunGlow.addColorStop(0.15, 'rgba(255, 200, 120, 0.55)');
  sunGlow.addColorStop(0.5, 'rgba(235, 110, 80, 0.18)');
  sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Distant mountain range
  const drawRange = (baseY: number, amp: number, color: string, seed: number) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const t = x / w;
      const y =
        baseY -
        Math.sin(t * 7 + seed) * amp -
        Math.sin(t * 17 + seed * 2.1) * (amp * 0.42) -
        Math.cos(t * 31 + seed) * (amp * 0.15);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  drawRange(h * 0.58, h * 0.14, '#3d3456', 1.2);
  drawRange(h * 0.64, h * 0.12, '#28243e', 2.8);
  drawRange(h * 0.72, h * 0.10, '#181929', 4.5);

  // Alpine lake reflection
  const lakeY = h * 0.72;
  const lake = ctx.createLinearGradient(0, lakeY, 0, h);
  lake.addColorStop(0, '#2a2a44');
  lake.addColorStop(0.35, '#593b5e');
  lake.addColorStop(0.7, '#21253a');
  lake.addColorStop(1, '#0d101d');
  ctx.fillStyle = lake;
  ctx.fillRect(0, lakeY, w, h - lakeY);

  // Sun reflection shimmer on water
  for (let i = 0; i < 42; i++) {
    const ry = lakeY + (i / 42) * (h - lakeY);
    const rw = (1 - i / 50) * (w * 0.14) + Math.sin(i * 1.9) * 18;
    ctx.fillStyle = `rgba(255, 200, 130, ${0.28 - (i / 42) * 0.22})`;
    ctx.fillRect(sunX - rw * 0.5 + Math.sin(i * 3.1) * 12, ry, rw, 2.5);
  }

  // Foreground pine silhouettes
  ctx.fillStyle = '#0a0d16';
  for (let i = 0; i < 36; i++) {
    const px = (i / 35) * w + Math.sin(i * 7) * 15;
    const treeH = h * (0.08 + ((i * 13) % 7) * 0.018);
    ctx.beginPath();
    ctx.moveTo(px, h);
    ctx.lineTo(px - treeH * 0.22, h);
    ctx.lineTo(px, h - treeH);
    ctx.lineTo(px + treeH * 0.22, h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawNeonPortraitScene(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Deep studio backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#09111e');
  bg.addColorStop(0.5, '#13162a');
  bg.addColorStop(1, '#1d0e24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Cyan & Magenta studio rim lights
  const cyanLight = ctx.createRadialGradient(w * 0.2, h * 0.35, 20, w * 0.2, h * 0.35, w * 0.55);
  cyanLight.addColorStop(0, 'rgba(0, 230, 255, 0.55)');
  cyanLight.addColorStop(0.5, 'rgba(0, 140, 255, 0.15)');
  cyanLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cyanLight;
  ctx.fillRect(0, 0, w, h);

  const magLight = ctx.createRadialGradient(w * 0.82, h * 0.45, 20, w * 0.82, h * 0.45, w * 0.55);
  magLight.addColorStop(0, 'rgba(255, 45, 145, 0.58)');
  magLight.addColorStop(0.5, 'rgba(180, 20, 120, 0.16)');
  magLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = magLight;
  ctx.fillRect(0, 0, w, h);

  // Bokeh circles
  const bokehs = [
    [0.18, 0.22, 34, 'rgba(0,220,255,0.28)'],
    [0.28, 0.72, 48, 'rgba(0,180,255,0.18)'],
    [0.78, 0.25, 42, 'rgba(255,60,160,0.25)'],
    [0.85, 0.75, 55, 'rgba(255,120,80,0.20)'],
    [0.64, 0.18, 24, 'rgba(255,210,120,0.24)'],
    [0.12, 0.55, 28, 'rgba(120,255,210,0.20)'],
  ] as const;

  for (const [bx, by, br, col] of bokehs) {
    ctx.beginPath();
    ctx.arc(w * bx, h * by, br, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  // Stylized geometric subject silhouette + warm skin-tone lit center
  const cx = w * 0.5;
  const cy = h * 0.46;
  const faceGrad = ctx.createRadialGradient(cx - 18, cy - 20, 10, cx, cy, w * 0.18);
  faceGrad.addColorStop(0, '#f3c19d');
  faceGrad.addColorStop(0.65, '#c9886b');
  faceGrad.addColorStop(1, '#583242');

  // Shoulders
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.92, w * 0.25, h * 0.28, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#151828';
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.105, h * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Neon rim highlight
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.105, Math.PI * 0.65, Math.PI * 1.45);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 60, 160, 0.65)';
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.105, -Math.PI * 0.35, Math.PI * 0.35);
  ctx.stroke();
}

function drawCoastalGoldenHour(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#2c5f8a');
  sky.addColorStop(0.45, '#689ab8');
  sky.addColorStop(0.8, '#e8b98a');
  sky.addColorStop(1, '#ffe4b5');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Ocean
  const sea = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.78);
  sea.addColorStop(0, '#2a6f7f');
  sea.addColorStop(0.5, '#1d5263');
  sea.addColorStop(1, '#3c7a7c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.52, w, h * 0.28);

  // Sandy beach
  const sand = ctx.createLinearGradient(0, h * 0.74, 0, h);
  sand.addColorStop(0, '#d9c2a3');
  sand.addColorStop(0.4, '#b8946e');
  sand.addColorStop(1, '#6f523b');
  ctx.fillStyle = sand;
  ctx.fillRect(0, h * 0.75, w, h * 0.25);

  // Seafoam wave
  ctx.beginPath();
  ctx.moveTo(0, h * 0.75);
  for (let x = 0; x <= w; x += 20) {
    ctx.lineTo(x, h * 0.75 + Math.sin(x * 0.018) * 9);
  }
  ctx.lineTo(w, h * 0.78);
  ctx.lineTo(0, h * 0.78);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.75)';
  ctx.fill();

  // Cliff / headland on left
  ctx.beginPath();
  ctx.moveTo(0, h * 0.36);
  ctx.lineTo(w * 0.26, h * 0.45);
  ctx.lineTo(w * 0.34, h * 0.56);
  ctx.lineTo(0, h * 0.56);
  ctx.closePath();
  ctx.fillStyle = '#2d3b32';
  ctx.fill();
}

function makeSamplePhoto(
  id: string,
  name: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): PhotoItem {
  const w = 1440;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const url = canvas.toDataURL('image/jpeg', 0.92);

  // Thumbnail
  const thumb = document.createElement('canvas');
  thumb.width = 180;
  thumb.height = 120;
  const tctx = thumb.getContext('2d')!;
  tctx.drawImage(canvas, 0, 0, 180, 120);
  const thumbnailUrl = thumb.toDataURL('image/jpeg', 0.8);

  const settings = createDefaultSettings();
  return {
    id,
    name,
    width: w,
    height: h,
    url,
    thumbnailUrl,
    settings,
    history: [
      {
        id: `${id}-init`,
        label: 'Original Import',
        timestamp: Date.now(),
        settings: createDefaultSettings(),
      },
    ],
    historyIndex: 0,
  };
}

export function createSamplePhotos(): PhotoItem[] {
  return [
    makeSamplePhoto('sample-alpine', 'Alpine_Sunset.jpg', drawAlpineSunset),
    makeSamplePhoto('sample-coastal', 'Coastal_Golden_Hour.jpg', drawCoastalGoldenHour),
    makeSamplePhoto('sample-neon', 'Studio_Neon_Portrait.jpg', drawNeonPortraitScene),
  ];
}
