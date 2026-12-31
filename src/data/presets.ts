import type { Preset } from '../types/editor';

export interface MoodPreset extends Preset {
  gradient: [string, string];
  vibe: string;
  previewCss: string;
}

export const BUILTIN_PRESETS: MoodPreset[] = [
  // Signature / Pop
  {
    id: 'mood-paris',
    name: 'Paris',
    category: 'City',
    vibe: 'Soft Glow',
    gradient: ['#F9A8D4', '#FDE68A'],
    previewCss: 'brightness(1.08) contrast(0.95) saturate(1.18) sepia(0.08)',
    settings: { exposure: 0.25, contrast: -6, highlights: -24, shadows: 34, temperature: 8, tint: 10, vibrance: 22, clarity: -10 },
  },
  {
    id: 'mood-tokyo',
    name: 'Tokyo Neon',
    category: 'City',
    vibe: 'Electric',
    gradient: ['#312E81', '#EC4899'],
    previewCss: 'brightness(0.96) contrast(1.26) saturate(1.42) hue-rotate(-14deg)',
    settings: { exposure: -0.1, contrast: 28, highlights: -18, shadows: 24, temperature: -24, tint: 28, vibrance: 38, clarity: 24, shadowHue: 260, shadowSat: 42, highlightHue: 185, highlightSat: 34 },
  },
  {
    id: 'mood-oslo',
    name: 'Oslo',
    category: 'City',
    vibe: 'Nordic',
    gradient: ['#93C5FD', '#E2E8F0'],
    previewCss: 'brightness(1.05) contrast(1.08) saturate(0.84) hue-rotate(8deg)',
    settings: { exposure: 0.14, contrast: 10, highlights: -20, shadows: 26, temperature: -20, saturation: -16, clarity: 16 },
  },
  {
    id: 'mood-rio',
    name: 'Rio Sun',
    category: 'City',
    vibe: 'Tropical',
    gradient: ['#F59E0B', '#10B981'],
    previewCss: 'brightness(1.06) contrast(1.14) saturate(1.48) sepia(0.1)',
    settings: { exposure: 0.18, contrast: 16, highlights: -26, shadows: 30, temperature: 16, vibrance: 42, saturation: 16, clarity: 20 },
  },
  {
    id: 'mood-seoul',
    name: 'Seoul Milk',
    category: 'City',
    vibe: 'K-Clean',
    gradient: ['#FBCFE8', '#C7D2FE'],
    previewCss: 'brightness(1.12) contrast(0.92) saturate(0.94)',
    settings: { exposure: 0.3, contrast: -12, highlights: -32, shadows: 42, whites: 10, vibrance: 14, saturation: -10, clarity: -14 },
  },

  // Film
  {
    id: 'mood-portra-400',
    name: 'Kodak Portra',
    category: 'Film',
    vibe: 'Warm Skin',
    gradient: ['#D97706', '#FDE68A'],
    previewCss: 'brightness(1.05) contrast(1.05) saturate(1.08) sepia(0.14)',
    settings: { exposure: 0.14, contrast: 8, highlights: -24, shadows: 30, temperature: 14, tint: 6, vibrance: 16, saturation: -6, grainAmount: 16 },
  },
  {
    id: 'mood-kodak-gold',
    name: 'Kodak Gold',
    category: 'Film',
    vibe: '200 ISO',
    gradient: ['#B45309', '#FBBF24'],
    previewCss: 'brightness(1.04) contrast(1.12) saturate(1.22) sepia(0.24)',
    settings: { exposure: 0.1, contrast: 12, highlights: -22, shadows: 24, temperature: 26, tint: 4, vibrance: 20, grainAmount: 22 },
  },
  {
    id: 'mood-cinestill-800t',
    name: 'CineStill 800T',
    category: 'Film',
    vibe: 'Tungsten',
    gradient: ['#0F766E', '#FB7185'],
    previewCss: 'brightness(0.98) contrast(1.18) saturate(1.18) hue-rotate(-8deg)',
    settings: { contrast: 20, highlights: -18, shadows: 18, temperature: -18, tint: 10, vibrance: 20, shadowHue: 185, shadowSat: 34, highlightHue: 15, highlightSat: 24, grainAmount: 24 },
  },
  {
    id: 'mood-disposable',
    name: '90s Disposable',
    category: 'Film',
    vibe: 'Flash Snap',
    gradient: ['#059669', '#FDE047'],
    previewCss: 'brightness(1.06) contrast(1.16) saturate(1.12) sepia(0.18)',
    settings: { exposure: 0.12, contrast: 18, blacks: 12, temperature: 10, tint: -8, clarity: -6, grainAmount: 32, vignetteAmount: -24 },
  },
  {
    id: 'mood-polaroid',
    name: 'Polaroid 600',
    category: 'Film',
    vibe: 'Instant',
    gradient: ['#6D28D9', '#FDE68A'],
    previewCss: 'brightness(1.05) contrast(0.94) saturate(0.88) sepia(0.22)',
    settings: { contrast: -10, blacks: 18, temperature: 14, saturation: -14, curveRgb: [{ x: 0, y: 0.08 }, { x: 0.5, y: 0.52 }, { x: 1, y: 0.94 }], grainAmount: 20, vignetteAmount: -20 },
  },
  {
    id: 'mood-vhs',
    name: 'VHS 1998',
    category: 'Film',
    vibe: 'Analog Tape',
    gradient: ['#7C3AED', '#F43F5E'],
    previewCss: 'brightness(0.98) contrast(1.12) saturate(1.24) hue-rotate(10deg)',
    settings: { contrast: 10, blacks: 14, tint: 18, vibrance: 20, clarity: -18, grainAmount: 40, vignetteAmount: -28 },
  },

  // Cinematic
  {
    id: 'mood-teal-orange',
    name: 'Teal & Orange',
    category: 'Cinematic',
    vibe: 'Blockbuster',
    gradient: ['#0891B2', '#F97316'],
    previewCss: 'brightness(1.0) contrast(1.22) saturate(1.25) hue-rotate(-6deg)',
    settings: { contrast: 22, highlights: -26, shadows: 24, temperature: 10, vibrance: 22, shadowHue: 195, shadowSat: 44, highlightHue: 34, highlightSat: 38, vignetteAmount: -22 },
  },
  {
    id: 'mood-blade-runner',
    name: 'Blade Runner',
    category: 'Cinematic',
    vibe: '2049',
    gradient: ['#EA580C', '#0284C7'],
    previewCss: 'brightness(0.94) contrast(1.3) saturate(1.35) sepia(0.16)',
    settings: { exposure: -0.2, contrast: 30, highlights: -28, shadows: 14, temperature: 18, shadowHue: 195, shadowSat: 46, highlightHue: 28, highlightSat: 44, dehaze: 18, vignetteAmount: -32 },
  },
  {
    id: 'mood-matrix',
    name: 'Cyber Matrix',
    category: 'Cinematic',
    vibe: 'Emerald',
    gradient: ['#064E3B', '#22C55E'],
    previewCss: 'brightness(0.92) contrast(1.28) saturate(1.15) hue-rotate(55deg)',
    settings: { exposure: -0.15, contrast: 28, tint: -42, shadowHue: 135, shadowSat: 45, highlightHue: 120, highlightSat: 25, clarity: 26 },
  },
  {
    id: 'mood-bleach-bypass',
    name: 'Bleach Bypass',
    category: 'Cinematic',
    vibe: 'Silver',
    gradient: ['#3F3F46', '#A1A1AA'],
    previewCss: 'brightness(0.98) contrast(1.38) saturate(0.55)',
    settings: { contrast: 42, highlights: -15, shadows: -12, whites: 20, blacks: -22, saturation: -48, clarity: 45, dehaze: 18, grainAmount: 22, vignetteAmount: -32 },
  },

  // Warm
  {
    id: 'mood-golden-hour',
    name: 'Golden Hour',
    category: 'Warm',
    vibe: 'Sun-Kissed',
    gradient: ['#EA580C', '#FACC15'],
    previewCss: 'brightness(1.08) contrast(1.1) saturate(1.28) sepia(0.2)',
    settings: { exposure: 0.2, contrast: 12, highlights: -32, shadows: 36, temperature: 32, tint: 8, vibrance: 26, highlightHue: 42, highlightSat: 34, vignetteAmount: -14 },
  },
  {
    id: 'mood-honey-glow',
    name: 'Honey Glow',
    category: 'Warm',
    vibe: 'Amber',
    gradient: ['#D97706', '#FEF08A'],
    previewCss: 'brightness(1.06) contrast(1.06) saturate(1.22) sepia(0.28)',
    settings: { exposure: 0.16, contrast: 8, temperature: 36, vibrance: 20, highlightHue: 46, highlightSat: 30 },
  },
  {
    id: 'mood-sunset-blush',
    name: 'Sunset Blush',
    category: 'Warm',
    vibe: 'Peach',
    gradient: ['#E11D48', '#FB923C'],
    previewCss: 'brightness(1.04) contrast(1.12) saturate(1.32) hue-rotate(-10deg)',
    settings: { exposure: 0.15, contrast: 14, temperature: 22, tint: 22, vibrance: 30, highlightHue: 20, highlightSat: 34, shadowHue: 330, shadowSat: 22 },
  },
  {
    id: 'mood-desert-clay',
    name: 'Desert Clay',
    category: 'Warm',
    vibe: 'Terracotta',
    gradient: ['#9A3412', '#FDBA74'],
    previewCss: 'brightness(1.02) contrast(1.16) saturate(0.95) sepia(0.25)',
    settings: { contrast: 18, temperature: 24, tint: 10, saturation: -8, clarity: 22, shadowHue: 20, shadowSat: 24 },
  },

  // Moody
  {
    id: 'mood-velvet-noir',
    name: 'Velvet Noir',
    category: 'Moody',
    vibe: 'Luxury',
    gradient: ['#18181B', '#4F46E5'],
    previewCss: 'brightness(0.84) contrast(1.28) saturate(0.78)',
    settings: { exposure: -0.35, contrast: 28, highlights: -45, shadows: -16, blacks: -22, temperature: -8, saturation: -22, clarity: 26, dehaze: 22, vignetteAmount: -44 },
  },
  {
    id: 'mood-midnight',
    name: 'Midnight Blue',
    category: 'Moody',
    vibe: 'Deep Night',
    gradient: ['#0F172A', '#3B82F6'],
    previewCss: 'brightness(0.86) contrast(1.22) saturate(1.1) hue-rotate(15deg)',
    settings: { exposure: -0.28, contrast: 22, temperature: -34, shadowHue: 225, shadowSat: 40, clarity: 20, vignetteAmount: -35 },
  },
  {
    id: 'mood-forest',
    name: 'Moody Forest',
    category: 'Moody',
    vibe: 'Emerald',
    gradient: ['#064E3B', '#10B981'],
    previewCss: 'brightness(0.9) contrast(1.16) saturate(0.86) hue-rotate(18deg)',
    settings: { exposure: -0.2, contrast: 18, temperature: -6, tint: -16, saturation: -16, clarity: 22, shadowHue: 155, shadowSat: 30, vignetteAmount: -30 },
  },
  {
    id: 'mood-arctic',
    name: 'Arctic Ice',
    category: 'Moody',
    vibe: 'Frost',
    gradient: ['#1E3A8A', '#7DD3FC'],
    previewCss: 'brightness(1.04) contrast(1.16) saturate(1.05) hue-rotate(14deg)',
    settings: { exposure: 0.1, contrast: 20, temperature: -32, vibrance: 18, clarity: 28, dehaze: 16 },
  },

  // Dreamy
  {
    id: 'mood-pastel-dream',
    name: 'Pastel Dream',
    category: 'Dreamy',
    vibe: 'Airy',
    gradient: ['#F472B6', '#A78BFA'],
    previewCss: 'brightness(1.12) contrast(0.9) saturate(1.12)',
    settings: { exposure: 0.35, contrast: -14, highlights: -35, shadows: 45, vibrance: 16, saturation: -12, clarity: -18 },
  },
  {
    id: 'mood-lavender',
    name: 'Lavender Haze',
    category: 'Dreamy',
    vibe: 'Violet',
    gradient: ['#8B5CF6', '#F0ABFC'],
    previewCss: 'brightness(1.05) contrast(1.02) saturate(1.22) hue-rotate(-22deg)',
    settings: { exposure: 0.12, tint: 34, temperature: -14, shadowHue: 275, shadowSat: 34, highlightHue: 300, highlightSat: 24, clarity: -12 },
  },
  {
    id: 'mood-vaporwave',
    name: 'Vaporwave',
    category: 'Dreamy',
    vibe: 'Synth Pink',
    gradient: ['#EC4899', '#22D3EE'],
    previewCss: 'brightness(1.02) contrast(1.18) saturate(1.5) hue-rotate(-26deg)',
    settings: { contrast: 18, temperature: -18, tint: 42, vibrance: 38, shadowHue: 290, shadowSat: 44, highlightHue: 185, highlightSat: 38 },
  },

  // Vibrant
  {
    id: 'mood-vivid-earth',
    name: 'Vivid Pop',
    category: 'Vibrant',
    vibe: 'Rich',
    gradient: ['#0284C7', '#22C55E'],
    previewCss: 'brightness(1.04) contrast(1.16) saturate(1.42)',
    settings: { exposure: 0.15, contrast: 18, highlights: -35, shadows: 40, vibrance: 38, saturation: 14, clarity: 28, sharpen: 26 },
  },
  {
    id: 'mood-hdr-pro',
    name: 'HDR Pro',
    category: 'Vibrant',
    vibe: 'Ultra Crisp',
    gradient: ['#2563EB', '#06B6D4'],
    previewCss: 'brightness(1.02) contrast(1.28) saturate(1.3)',
    settings: { contrast: 20, highlights: -55, shadows: 55, whites: 18, blacks: -18, clarity: 44, dehaze: 24, vibrance: 26, sharpen: 40 },
  },

  // B&W
  {
    id: 'mood-bw-leica',
    name: 'Leica Mono',
    category: 'B&W',
    vibe: 'Silver',
    gradient: ['#27272A', '#E4E4E7'],
    previewCss: 'grayscale(1) contrast(1.35) brightness(1.02)',
    settings: { contrast: 38, highlights: -20, shadows: 22, whites: 26, blacks: -24, saturation: -100, clarity: 34, sharpen: 28, grainAmount: 18, vignetteAmount: -26 },
  },
  {
    id: 'mood-bw-noir',
    name: 'Noir Shadow',
    category: 'B&W',
    vibe: 'Dramatic',
    gradient: ['#09090B', '#52525B'],
    previewCss: 'grayscale(1) contrast(1.55) brightness(0.88)',
    settings: { exposure: -0.2, contrast: 52, blacks: -35, saturation: -100, clarity: 42, grainAmount: 24, vignetteAmount: -45 },
  },
  {
    id: 'mood-bw-soft',
    name: 'Silky B&W',
    category: 'B&W',
    vibe: 'Fine Art',
    gradient: ['#52525B', '#D4D4D8'],
    previewCss: 'grayscale(1) contrast(1.05) brightness(1.08)',
    settings: { exposure: 0.12, contrast: 14, highlights: -28, shadows: 34, saturation: -100, clarity: 12, grainAmount: 14 },
  },
];

const CUSTOM_PRESETS_KEY = 'luminalab_custom_presets_v1';

export function loadCustomPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: Preset[]): void {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore storage quota errors
  }
}
