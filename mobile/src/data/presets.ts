import { createDefaultSettings, type EditSettings, type FilterPreset } from '../types/editor';

export interface MobileMoodPreset extends FilterPreset {
  gradient: [string, string];
  vibe: string;
  tintOverlay: string;
}

export const FILTER_PRESETS: MobileMoodPreset[] = [
  { id: 'original', name: 'Original', category: 'Vibrant', vibe: 'Natural', accent: '#111315', gradient: ['#3F3F46', '#71717A'], tintOverlay: 'transparent', settings: {} },
  { id: 'paris', name: 'Paris', category: 'Portrait', vibe: 'Soft Glow', accent: '#F472B6', gradient: ['#F9A8D4', '#FDE68A'], tintOverlay: 'rgba(249, 168, 212, 0.22)', settings: { exposure: 0.25, contrast: -6, highlights: -24, shadows: 34, temperature: 8, tint: 10, vibrance: 22, clarity: -10 } },
  { id: 'tokyo', name: 'Tokyo Neon', category: 'Cinematic', vibe: 'Electric', accent: '#EC4899', gradient: ['#312E81', '#EC4899'], tintOverlay: 'rgba(236, 72, 153, 0.25)', settings: { exposure: -0.1, contrast: 28, highlights: -18, shadows: 24, temperature: -24, tint: 28, vibrance: 38, clarity: 24, shadowHue: 260, shadowSat: 42, highlightHue: 185, highlightSat: 34 } },
  { id: 'oslo', name: 'Oslo', category: 'Moody', vibe: 'Nordic', accent: '#60A5FA', gradient: ['#93C5FD', '#E2E8F0'], tintOverlay: 'rgba(147, 197, 253, 0.2)', settings: { exposure: 0.14, contrast: 10, highlights: -20, shadows: 26, temperature: -20, saturation: -16, clarity: 16 } },
  { id: 'rio', name: 'Rio Sun', category: 'Vibrant', vibe: 'Tropical', accent: '#10B981', gradient: ['#F59E0B', '#10B981'], tintOverlay: 'rgba(245, 158, 11, 0.2)', settings: { exposure: 0.18, contrast: 16, highlights: -26, shadows: 30, temperature: 16, vibrance: 42, saturation: 16, clarity: 20 } },
  { id: 'seoul', name: 'Seoul Milk', category: 'Portrait', vibe: 'K-Clean', accent: '#A78BFA', gradient: ['#FBCFE8', '#C7D2FE'], tintOverlay: 'rgba(251, 207, 232, 0.22)', settings: { exposure: 0.3, contrast: -12, highlights: -32, shadows: 42, whites: 10, vibrance: 14, saturation: -10, clarity: -14, fade: 18 } },
  { id: 'teal-orange', name: 'Teal & Orange', category: 'Cinematic', vibe: 'Cinema', accent: '#06B6D4', gradient: ['#0891B2', '#F97316'], tintOverlay: 'rgba(8, 145, 178, 0.22)', settings: { contrast: 22, highlights: -26, shadows: 24, temperature: 10, vibrance: 22, shadowHue: 195, shadowSat: 44, highlightHue: 34, highlightSat: 38, vignetteAmount: -22 } },
  { id: 'blade-runner', name: 'Blade Runner', category: 'Cinematic', vibe: '2049', accent: '#EA580C', gradient: ['#EA580C', '#0284C7'], tintOverlay: 'rgba(234, 88, 12, 0.24)', settings: { exposure: -0.2, contrast: 30, highlights: -28, shadows: 14, temperature: 18, shadowHue: 195, shadowSat: 46, highlightHue: 28, highlightSat: 44, dehaze: 18, vignetteAmount: -32 } },
  { id: 'matrix', name: 'Cyber Matrix', category: 'Cinematic', vibe: 'Emerald', accent: '#22C55E', gradient: ['#064E3B', '#22C55E'], tintOverlay: 'rgba(34, 197, 94, 0.24)', settings: { exposure: -0.15, contrast: 28, tint: -42, shadowHue: 135, shadowSat: 45, highlightHue: 120, highlightSat: 25, clarity: 26 } },
  { id: 'portra-400', name: 'Kodak Portra', category: 'Film', vibe: 'Warm Skin', accent: '#F59E0B', gradient: ['#D97706', '#FDE68A'], tintOverlay: 'rgba(245, 158, 11, 0.18)', settings: { exposure: 0.14, contrast: 8, highlights: -24, shadows: 30, temperature: 14, tint: 6, vibrance: 16, saturation: -6, fade: 14, grainAmount: 16 } },
  { id: 'kodak-gold', name: 'Kodak Gold', category: 'Film', vibe: '200 ISO', accent: '#D97706', gradient: ['#B45309', '#FBBF24'], tintOverlay: 'rgba(251, 191, 36, 0.22)', settings: { exposure: 0.1, contrast: 12, highlights: -22, shadows: 24, temperature: 26, tint: 4, vibrance: 20, grainAmount: 22 } },
  { id: 'cinestill', name: 'CineStill 800', category: 'Film', vibe: 'Tungsten', accent: '#14B8A6', gradient: ['#0F766E', '#FB7185'], tintOverlay: 'rgba(15, 118, 110, 0.24)', settings: { contrast: 20, highlights: -18, shadows: 18, temperature: -18, tint: 10, vibrance: 20, shadowHue: 185, shadowSat: 34, highlightHue: 15, highlightSat: 24, grainAmount: 24 } },
  { id: 'disposable', name: '90s Flash', category: 'Film', vibe: 'Retro', accent: '#059669', gradient: ['#059669', '#FDE047'], tintOverlay: 'rgba(5, 150, 105, 0.18)', settings: { exposure: 0.12, contrast: 18, blacks: 12, temperature: 10, tint: -8, clarity: -6, grainAmount: 32, vignetteAmount: -24 } },
  { id: 'polaroid', name: 'Polaroid 600', category: 'Film', vibe: 'Instant', accent: '#8B5CF6', gradient: ['#6D28D9', '#FDE68A'], tintOverlay: 'rgba(139, 92, 246, 0.2)', settings: { contrast: -10, blacks: 18, temperature: 14, saturation: -14, fade: 34, grainAmount: 20, vignetteAmount: -20 } },
  { id: 'vhs', name: 'VHS 1998', category: 'Film', vibe: 'Tape', accent: '#F43F5E', gradient: ['#7C3AED', '#F43F5E'], tintOverlay: 'rgba(244, 63, 94, 0.22)', settings: { contrast: 10, blacks: 14, tint: 18, vibrance: 20, clarity: -18, fade: 26, grainAmount: 40, vignetteAmount: -28 } },
  { id: 'golden-hour', name: 'Golden Hour', category: 'Portrait', vibe: 'Sunlit', accent: '#FB923C', gradient: ['#EA580C', '#FACC15'], tintOverlay: 'rgba(251, 146, 60, 0.24)', settings: { exposure: 0.2, contrast: 12, highlights: -32, shadows: 36, temperature: 32, tint: 8, vibrance: 26, highlightHue: 42, highlightSat: 34, vignetteAmount: -14 } },
  { id: 'honey-glow', name: 'Honey Glow', category: 'Portrait', vibe: 'Amber', accent: '#F59E0B', gradient: ['#D97706', '#FEF08A'], tintOverlay: 'rgba(250, 204, 21, 0.22)', settings: { exposure: 0.16, contrast: 8, temperature: 36, vibrance: 20, highlightHue: 46, highlightSat: 30 } },
  { id: 'sunset-blush', name: 'Sunset Blush', category: 'Portrait', vibe: 'Peach', accent: '#F43F5E', gradient: ['#E11D48', '#FB923C'], tintOverlay: 'rgba(244, 63, 94, 0.22)', settings: { exposure: 0.15, contrast: 14, temperature: 22, tint: 22, vibrance: 30, highlightHue: 20, highlightSat: 34, shadowHue: 330, shadowSat: 22 } },
  { id: 'velvet-noir', name: 'Velvet Noir', category: 'Moody', vibe: 'Luxury', accent: '#6366F1', gradient: ['#18181B', '#4F46E5'], tintOverlay: 'rgba(17, 19, 21, 0.35)', settings: { exposure: -0.35, contrast: 28, highlights: -45, shadows: -16, blacks: -22, temperature: -8, saturation: -22, clarity: 26, dehaze: 22, vignetteAmount: -44 } },
  { id: 'midnight', name: 'Midnight Blue', category: 'Moody', vibe: 'Night', accent: '#3B82F6', gradient: ['#0F172A', '#3B82F6'], tintOverlay: 'rgba(30, 58, 138, 0.3)', settings: { exposure: -0.28, contrast: 22, temperature: -34, shadowHue: 225, shadowSat: 40, clarity: 20, vignetteAmount: -35 } },
  { id: 'forest', name: 'Moody Forest', category: 'Moody', vibe: 'Emerald', accent: '#10B981', gradient: ['#064E3B', '#10B981'], tintOverlay: 'rgba(6, 78, 59, 0.28)', settings: { exposure: -0.2, contrast: 18, temperature: -6, tint: -16, saturation: -16, clarity: 22, shadowHue: 155, shadowSat: 30, vignetteAmount: -30 } },
  { id: 'arctic', name: 'Arctic Ice', category: 'Moody', vibe: 'Frost', accent: '#38BDF8', gradient: ['#1E3A8A', '#7DD3FC'], tintOverlay: 'rgba(56, 189, 248, 0.22)', settings: { exposure: 0.1, contrast: 20, temperature: -32, vibrance: 18, clarity: 28, dehaze: 16 } },
  { id: 'vaporwave', name: 'Vaporwave', category: 'Cinematic', vibe: 'Synth', accent: '#22D3EE', gradient: ['#EC4899', '#22D3EE'], tintOverlay: 'rgba(168, 85, 247, 0.24)', settings: { contrast: 18, temperature: -18, tint: 42, vibrance: 38, shadowHue: 290, shadowSat: 44, highlightHue: 185, highlightSat: 38 } },
  { id: 'vivid-pop', name: 'Vivid Pop', category: 'Vibrant', vibe: 'Rich', accent: '#0284C7', gradient: ['#0284C7', '#22C55E'], tintOverlay: 'rgba(2, 132, 199, 0.16)', settings: { exposure: 0.15, contrast: 18, highlights: -35, shadows: 40, vibrance: 38, saturation: 14, clarity: 28, sharpen: 26 } },
  { id: 'hdr-pro', name: 'HDR Pro', category: 'Vibrant', vibe: 'Detail', accent: '#0EA5E9', gradient: ['#2563EB', '#06B6D4'], tintOverlay: 'rgba(37, 99, 235, 0.16)', settings: { contrast: 20, highlights: -55, shadows: 55, whites: 18, blacks: -18, clarity: 44, dehaze: 24, vibrance: 26, sharpen: 40 } },
  { id: 'bw-leica', name: 'Leica Mono', category: 'B&W', vibe: 'Silver', accent: '#E4E4E7', gradient: ['#27272A', '#E4E4E7'], tintOverlay: 'rgba(24, 24, 27, 0.35)', settings: { contrast: 38, highlights: -20, shadows: 22, whites: 26, blacks: -24, saturation: -100, clarity: 34, sharpen: 28, grainAmount: 18, vignetteAmount: -26 } },
  { id: 'bw-noir', name: 'Noir Shadow', category: 'B&W', vibe: 'Dramatic', accent: '#52525B', gradient: ['#09090B', '#52525B'], tintOverlay: 'rgba(9, 9, 11, 0.45)', settings: { exposure: -0.2, contrast: 52, blacks: -35, saturation: -100, clarity: 42, grainAmount: 24, vignetteAmount: -45 } },
  { id: 'bw-soft', name: 'Silky B&W', category: 'B&W', vibe: 'Fine Art', accent: '#A1A1AA', gradient: ['#52525B', '#D4D4D8'], tintOverlay: 'rgba(82, 82, 91, 0.28)', settings: { exposure: 0.12, contrast: 14, highlights: -28, shadows: 34, saturation: -100, clarity: 12, fade: 18, grainAmount: 14 } },
];

export function applyPresetWithIntensity(
  preset: FilterPreset,
  intensity: number,
  currentTransform: Pick<EditSettings, 'crop' | 'rotate90' | 'straighten' | 'flipH' | 'flipV' | 'aspectRatio'>
): EditSettings {
  const base = createDefaultSettings();
  const t = Math.max(0, Math.min(1, intensity / 100));
  const lerp = (a: number, b: number | undefined) => (b === undefined ? a : a + (b - a) * t);

  return {
    ...base,
    ...currentTransform,
    exposure: lerp(base.exposure, preset.settings.exposure),
    contrast: lerp(base.contrast, preset.settings.contrast),
    highlights: lerp(base.highlights, preset.settings.highlights),
    shadows: lerp(base.shadows, preset.settings.shadows),
    whites: lerp(base.whites, preset.settings.whites),
    blacks: lerp(base.blacks, preset.settings.blacks),
    temperature: lerp(base.temperature, preset.settings.temperature),
    tint: lerp(base.tint, preset.settings.tint),
    vibrance: lerp(base.vibrance, preset.settings.vibrance),
    saturation: lerp(base.saturation, preset.settings.saturation),
    clarity: lerp(base.clarity, preset.settings.clarity),
    dehaze: lerp(base.dehaze, preset.settings.dehaze),
    sharpen: lerp(base.sharpen, preset.settings.sharpen),
    fade: lerp(base.fade, preset.settings.fade),
    vignetteAmount: lerp(base.vignetteAmount, preset.settings.vignetteAmount),
    vignetteMidpoint: lerp(base.vignetteMidpoint, preset.settings.vignetteMidpoint),
    vignetteFeather: lerp(base.vignetteFeather, preset.settings.vignetteFeather),
    grainAmount: lerp(base.grainAmount, preset.settings.grainAmount),
    grainSize: lerp(base.grainSize, preset.settings.grainSize),
    shadowHue: preset.settings.shadowHue ?? base.shadowHue,
    shadowSat: lerp(base.shadowSat, preset.settings.shadowSat),
    highlightHue: preset.settings.highlightHue ?? base.highlightHue,
    highlightSat: lerp(base.highlightSat, preset.settings.highlightSat),
    gradingBalance: lerp(base.gradingBalance, preset.settings.gradingBalance),
  };
}
