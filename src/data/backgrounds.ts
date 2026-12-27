import type { BroadcastColorTheme } from '../types/cricket';

export type BgCategory = 'stadium' | 'neon' | 'royal' | 'ocean' | 'studio' | 'fx';

export interface StadiumPalette {
  skyTop: string;
  skyBottom: string;
  tier1: string;
  tier2: string;
  crowdAccent: string;
  grassLight: string;
  grassDark: string;
  boundaryRing: string;
  pitchColor: string;
  floodlight: string;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: BgCategory;
  swatch: string;
  accentColor: string;
  animated?: boolean;
  overlayType?: 'stadium' | 'grid' | 'stars' | 'beams' | 'sparks' | 'confetti' | 'waves';
  stadiumPalette?: StadiumPalette;
}

export const BG_CATEGORY_LABELS: Record<BgCategory, string> = {
  stadium: 'Stadiums',
  neon: 'Neon Sports',
  royal: 'Fire & Gold',
  ocean: 'Ocean & Sky',
  studio: 'Pro Studio',
  fx: 'Animated FX',
};

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  // ============ 1. CRICKET STADIUMS (12) ============
  {
    id: 'stad-daylight',
    name: 'Daylight Green',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#0d4e7a 0%,#65b4df 45%,#4f9a26 55%,#143211 100%)',
    accentColor: '#4ade80',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#0d4e7a', skyBottom: '#65b4df', tier1: '#1d3347', tier2: '#2d4b63', crowdAccent: '#e2e8f0', grassLight: '#4f9a26', grassDark: '#3f831c', boundaryRing: '#f8fafc', pitchColor: '#d9c296', floodlight: 'rgba(255,255,255,0.28)' },
  },
  {
    id: 'stad-night',
    name: 'Floodlit Night',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#030816 0%,#0f2342 45%,#28641d 55%,#0a1e09 100%)',
    accentColor: '#38bdf8',
    animated: true,
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#030816', skyBottom: '#0f2342', tier1: '#0c1626', tier2: '#162844', crowdAccent: '#94a3b8', grassLight: '#28641d', grassDark: '#1e4f16', boundaryRing: '#38bdf8', pitchColor: '#ccb080', floodlight: 'rgba(186,230,253,0.4)' },
  },
  {
    id: 'stad-sunset',
    name: 'Sunset Arena',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#4c1d3d 0%,#f59e0b 45%,#4d7c1e 55%,#1c2e0a 100%)',
    accentColor: '#f59e0b',
    animated: true,
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#4c1d3d', skyBottom: '#f59e0b', tier1: '#2a1829', tier2: '#42233d', crowdAccent: '#fde68a', grassLight: '#4d7c1e', grassDark: '#3a6216', boundaryRing: '#fef3c7', pitchColor: '#d8b67b', floodlight: 'rgba(254,215,170,0.38)' },
  },
  {
    id: 'stad-royal',
    name: 'Royal Blue Park',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#0b1026 0%,#1e3a8a 45%,#1c5a44 55%,#0c261d 100%)',
    accentColor: '#60a5fa',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#0b1026', skyBottom: '#1e3a8a', tier1: '#111936', tier2: '#1b2b5e', crowdAccent: '#bfdbfe', grassLight: '#1c5a44', grassDark: '#154735', boundaryRing: '#60a5fa', pitchColor: '#cbb68e', floodlight: 'rgba(147,197,253,0.34)' },
  },
  {
    id: 'stad-golden',
    name: 'Golden Hour',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#78350f 0%,#fbbf24 45%,#3f6212 55%,#1a2e05 100%)',
    accentColor: '#fbbf24',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#78350f', skyBottom: '#fbbf24', tier1: '#451a03', tier2: '#5c2606', crowdAccent: '#fef3c7', grassLight: '#5c8a1f', grassDark: '#3f6212', boundaryRing: '#fde047', pitchColor: '#dfc492', floodlight: 'rgba(254,240,138,0.4)' },
  },
  {
    id: 'stad-twilight',
    name: 'Twilight Haze',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#1e1b4b 0%,#7e22ce 45%,#166534 55%,#052e16 100%)',
    accentColor: '#c084fc',
    animated: true,
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#1e1b4b', skyBottom: '#7e22ce', tier1: '#1f163b', tier2: '#312061', crowdAccent: '#e9d5ff', grassLight: '#1e6b3d', grassDark: '#14532d', boundaryRing: '#e879f9', pitchColor: '#cfb48c', floodlight: 'rgba(232,121,249,0.34)' },
  },
  {
    id: 'stad-monsoon',
    name: 'Monsoon Emerald',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#134e4a 0%,#2dd4bf 45%,#047857 55%,#022c22 100%)',
    accentColor: '#2dd4bf',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#134e4a', skyBottom: '#2dd4bf', tier1: '#0f2f2e', tier2: '#1a4543', crowdAccent: '#ccfbf1', grassLight: '#10b981', grassDark: '#047857', boundaryRing: '#f0fdfa', pitchColor: '#cdb68a', floodlight: 'rgba(153,246,228,0.3)' },
  },
  {
    id: 'stad-desert',
    name: 'Desert Lights',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#7c2d12 0%,#fb923c 45%,#365314 55%,#1a2e05 100%)',
    accentColor: '#fb923c',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#431407', skyBottom: '#ea580c', tier1: '#29150c', tier2: '#432011', crowdAccent: '#fed7aa', grassLight: '#4d7c0f', grassDark: '#365314', boundaryRing: '#fdba74', pitchColor: '#e4cca1', floodlight: 'rgba(255,237,213,0.36)' },
  },
  {
    id: 'stad-classic',
    name: 'Classic Test Ground',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#1e3a5f 0%,#93c5fd 45%,#65a30d 55%,#365314 100%)',
    accentColor: '#84cc16',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#1e3a5f', skyBottom: '#93c5fd', tier1: '#334155', tier2: '#475569', crowdAccent: '#f8fafc', grassLight: '#65a30d', grassDark: '#4d7c0f', boundaryRing: '#ffffff', pitchColor: '#e7d5ad', floodlight: 'rgba(255,255,255,0.22)' },
  },
  {
    id: 'stad-cyber',
    name: 'Cyber Turf Arena',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#09090b 0%,#be185d 45%,#0f766e 55%,#042f2e 100%)',
    accentColor: '#f43f5e',
    animated: true,
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#09090b', skyBottom: '#9d174d', tier1: '#18181b', tier2: '#27272a', crowdAccent: '#f9a8d4', grassLight: '#0d9488', grassDark: '#0f766e', boundaryRing: '#f43f5e', pitchColor: '#b99f77', floodlight: 'rgba(244,63,94,0.36)' },
  },
  {
    id: 'stad-dawn',
    name: 'Morning Dawn Bowl',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#312e81 0%,#f9a8d4 45%,#15803d 55%,#052e16 100%)',
    accentColor: '#f472b6',
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#312e81', skyBottom: '#f472b6', tier1: '#1e1b4b', tier2: '#3730a3', crowdAccent: '#fce7f3', grassLight: '#22c55e', grassDark: '#15803d', boundaryRing: '#fdf2f8', pitchColor: '#dfc699', floodlight: 'rgba(251,207,232,0.32)' },
  },
  {
    id: 'stad-electric',
    name: 'T20 Electric Night',
    category: 'stadium',
    swatch: 'linear-gradient(180deg,#020617 0%,#0284c7 45%,#16a34a 55%,#052e16 100%)',
    accentColor: '#facc15',
    animated: true,
    overlayType: 'stadium',
    stadiumPalette: { skyTop: '#020617', skyBottom: '#0369a1', tier1: '#0f172a', tier2: '#1e293b', crowdAccent: '#fde047', grassLight: '#16a34a', grassDark: '#15803d', boundaryRing: '#facc15', pitchColor: '#d1b584', floodlight: 'rgba(56,189,248,0.44)' },
  },

  // ============ 2. NEON & CYBER SPORTS (12) ============
  { id: 'neon-electric', name: 'Electric Blue-Cyan', category: 'neon', swatch: 'linear-gradient(135deg,#020617 0%,#0369a1 50%,#06b6d4 100%)', accentColor: '#22d3ee', animated: true, overlayType: 'grid' },
  { id: 'neon-magenta', name: 'Magenta Pulse', category: 'neon', swatch: 'linear-gradient(135deg,#180421 0%,#9d174d 50%,#ec4899 100%)', accentColor: '#f472b6', animated: true, overlayType: 'grid' },
  { id: 'neon-lime', name: 'Laser Lime Turf', category: 'neon', swatch: 'linear-gradient(135deg,#052e16 0%,#15803d 50%,#84cc16 100%)', accentColor: '#a3e635', animated: true, overlayType: 'grid' },
  { id: 'neon-synth', name: 'Synthwave Grid', category: 'neon', swatch: 'linear-gradient(135deg,#0f0728 0%,#7c3aed 48%,#f43f5e 100%)', accentColor: '#f43f5e', animated: true, overlayType: 'grid' },
  { id: 'neon-plasma', name: 'Plasma Violet', category: 'neon', swatch: 'linear-gradient(135deg,#1e1b4b 0%,#6d28d9 50%,#a855f7 100%)', accentColor: '#c084fc', animated: true, overlayType: 'beams' },
  { id: 'neon-hyper-red', name: 'Hyper Red Sport', category: 'neon', swatch: 'linear-gradient(135deg,#1f0407 0%,#b91c1c 50%,#f97316 100%)', accentColor: '#f87171', animated: true, overlayType: 'beams' },
  { id: 'neon-arctic', name: 'Arctic Neon', category: 'neon', swatch: 'linear-gradient(135deg,#082f49 0%,#0284c7 50%,#67e8f9 100%)', accentColor: '#67e8f9', animated: true, overlayType: 'waves' },
  { id: 'neon-solar', name: 'Solar Orange', category: 'neon', swatch: 'linear-gradient(135deg,#2a0d04 0%,#c2410c 50%,#facc15 100%)', accentColor: '#fb923c', animated: true, overlayType: 'beams' },
  { id: 'neon-matrix', name: 'Emerald Matrix', category: 'neon', swatch: 'linear-gradient(135deg,#021a12 0%,#059669 50%,#34d399 100%)', accentColor: '#34d399', animated: true, overlayType: 'grid' },
  { id: 'neon-crimson', name: 'Crimson Voltage', category: 'neon', swatch: 'linear-gradient(135deg,#090512 0%,#881337 50%,#ef4444 100%)', accentColor: '#fb7185', animated: true, overlayType: 'sparks' },
  { id: 'neon-gold-cyber', name: 'Gold Cyber Edge', category: 'neon', swatch: 'linear-gradient(135deg,#0a0a0a 0%,#713f12 50%,#facc15 100%)', accentColor: '#facc15', animated: true, overlayType: 'grid' },
  { id: 'neon-uv', name: 'Ultraviolet Arena', category: 'neon', swatch: 'linear-gradient(135deg,#090418 0%,#4f46e5 50%,#d946ef 100%)', accentColor: '#e879f9', animated: true, overlayType: 'waves' },

  // ============ 3. FIRE, GOLD & ROYAL (10) ============
  { id: 'royal-gold', name: 'Championship Gold', category: 'royal', swatch: 'linear-gradient(135deg,#1c1304 0%,#92400e 50%,#facc15 100%)', accentColor: '#fde047', animated: true, overlayType: 'sparks' },
  { id: 'royal-lava', name: 'Molten Lava', category: 'royal', swatch: 'linear-gradient(135deg,#1a0404 0%,#991b1b 48%,#ea580c 100%)', accentColor: '#fb923c', animated: true, overlayType: 'sparks' },
  { id: 'royal-phoenix', name: 'Phoenix Flame', category: 'royal', swatch: 'linear-gradient(135deg,#3b0764 0%,#be123c 50%,#f59e0b 100%)', accentColor: '#fbbf24', animated: true, overlayType: 'sparks' },
  { id: 'royal-velvet', name: 'Royal Velvet', category: 'royal', swatch: 'linear-gradient(135deg,#1a0526 0%,#581c87 50%,#9333ea 100%)', accentColor: '#d8b4fe', overlayType: 'beams' },
  { id: 'royal-imperial', name: 'Imperial Purple-Gold', category: 'royal', swatch: 'linear-gradient(135deg,#2e1065 0%,#6b21a8 52%,#d97706 100%)', accentColor: '#facc15', animated: true, overlayType: 'sparks' },
  { id: 'royal-rosegold', name: 'Rose Gold Luxe', category: 'royal', swatch: 'linear-gradient(135deg,#2a1019 0%,#9f1239 50%,#fda4af 100%)', accentColor: '#fecdd3', overlayType: 'waves' },
  { id: 'royal-bronze', name: 'Bronze Trophy', category: 'royal', swatch: 'linear-gradient(135deg,#1c140d 0%,#78350f 50%,#d97706 100%)', accentColor: '#fcd34d', overlayType: 'beams' },
  { id: 'royal-ember', name: 'Ember Glow', category: 'royal', swatch: 'linear-gradient(135deg,#0f0909 0%,#7f1d1d 50%,#dc2626 100%)', accentColor: '#f87171', animated: true, overlayType: 'sparks' },
  { id: 'royal-ruby', name: 'Ruby Crown', category: 'royal', swatch: 'linear-gradient(135deg,#260511 0%,#881337 50%,#e11d48 100%)', accentColor: '#fda4af', animated: true, overlayType: 'stars' },
  { id: 'royal-sapphire', name: 'Sapphire & Gold', category: 'royal', swatch: 'linear-gradient(135deg,#09122b 0%,#1d4ed8 56%,#f59e0b 100%)', accentColor: '#facc15', animated: true, overlayType: 'beams' },

  // ============ 4. OCEAN, ICE & SKY (10) ============
  { id: 'ocean-pacific', name: 'Deep Pacific', category: 'ocean', swatch: 'linear-gradient(135deg,#041c2c 0%,#0369a1 50%,#0284c7 100%)', accentColor: '#38bdf8', overlayType: 'waves' },
  { id: 'ocean-aurora', name: 'Aurora Borealis', category: 'ocean', swatch: 'linear-gradient(135deg,#021c22 0%,#059669 45%,#6366f1 100%)', accentColor: '#6ee7b7', animated: true, overlayType: 'waves' },
  { id: 'ocean-glacier', name: 'Glacier Ice', category: 'ocean', swatch: 'linear-gradient(135deg,#0f172a 0%,#0e7490 50%,#bae6fd 100%)', accentColor: '#e0f2fe', overlayType: 'stars' },
  { id: 'ocean-lagoon', name: 'Tropical Lagoon', category: 'ocean', swatch: 'linear-gradient(135deg,#042f2e 0%,#0f766e 50%,#2dd4bf 100%)', accentColor: '#5eead4', overlayType: 'waves' },
  { id: 'ocean-storm', name: 'Stormy Indigo', category: 'ocean', swatch: 'linear-gradient(135deg,#0b1120 0%,#1e293b 48%,#3730a3 100%)', accentColor: '#818cf8', animated: true, overlayType: 'beams' },
  { id: 'ocean-cosmos', name: 'Midnight Cosmos', category: 'ocean', swatch: 'linear-gradient(135deg,#020617 0%,#1e1b4b 55%,#312e81 100%)', accentColor: '#a5b4fc', animated: true, overlayType: 'stars' },
  { id: 'ocean-galaxy', name: 'Galaxy Nebula', category: 'ocean', swatch: 'linear-gradient(135deg,#090418 0%,#4c1d95 45%,#be185d 100%)', accentColor: '#f472b6', animated: true, overlayType: 'stars' },
  { id: 'ocean-starfield', name: 'Cosmic Starfield', category: 'ocean', swatch: 'linear-gradient(135deg,#030712 0%,#111827 50%,#0c4a6e 100%)', accentColor: '#7dd3fc', animated: true, overlayType: 'stars' },
  { id: 'ocean-sunrise', name: 'Sunrise Clouds', category: 'ocean', swatch: 'linear-gradient(135deg,#1e3a8a 0%,#db2777 50%,#f59e0b 100%)', accentColor: '#fde68a', animated: true, overlayType: 'waves' },
  { id: 'ocean-twilight', name: 'Twilight Violet', category: 'ocean', swatch: 'linear-gradient(135deg,#0f172a 0%,#4338ca 50%,#9333ea 100%)', accentColor: '#c4b5fd', overlayType: 'stars' },

  // ============ 5. MINIMAL PRO BROADCAST (10) ============
  { id: 'pro-carbon', name: 'Carbon Broadcast', category: 'studio', swatch: 'linear-gradient(135deg,#0a0a0c 0%,#1c1f26 50%,#111827 100%)', accentColor: '#94a3b8', overlayType: 'grid' },
  { id: 'pro-obsidian', name: 'Matte Obsidian', category: 'studio', swatch: 'linear-gradient(135deg,#050506 0%,#141418 50%,#26262e 100%)', accentColor: '#facc15', overlayType: 'beams' },
  { id: 'pro-slate', name: 'Slate Newsroom', category: 'studio', swatch: 'linear-gradient(135deg,#0f172a 0%,#1e293b 50%,#334155 100%)', accentColor: '#38bdf8', overlayType: 'grid' },
  { id: 'pro-titanium', name: 'Titanium Silver', category: 'studio', swatch: 'linear-gradient(135deg,#18181b 0%,#3f3f46 50%,#52525b 100%)', accentColor: '#e4e4e7', overlayType: 'beams' },
  { id: 'pro-teal', name: 'Deep Teal TV', category: 'studio', swatch: 'linear-gradient(135deg,#042f2e 0%,#115e59 50%,#134e4a 100%)', accentColor: '#2dd4bf', overlayType: 'grid' },
  { id: 'pro-navy', name: 'Navy Desk Pro', category: 'studio', swatch: 'linear-gradient(135deg,#091224 0%,#172554 50%,#1e3a8a 100%)', accentColor: '#60a5fa', overlayType: 'beams' },
  { id: 'pro-graphite', name: 'Graphite Studio', category: 'studio', swatch: 'linear-gradient(135deg,#111827 0%,#1f2937 50%,#374151 100%)', accentColor: '#fbbf24', overlayType: 'grid' },
  { id: 'pro-steel', name: 'Steel Blue Arena', category: 'studio', swatch: 'linear-gradient(135deg,#0c1e35 0%,#1d3b5c 50%,#2b5876 100%)', accentColor: '#7dd3fc', overlayType: 'waves' },
  { id: 'pro-olive', name: 'Dark Olive Turf', category: 'studio', swatch: 'linear-gradient(135deg,#101d0e 0%,#1e3a1b 50%,#2d5724 100%)', accentColor: '#86efac', overlayType: 'grid' },
  { id: 'pro-charcoal', name: 'Charcoal Gold TV', category: 'studio', swatch: 'linear-gradient(135deg,#0e0e11 0%,#23201b 55%,#453512 100%)', accentColor: '#facc15', overlayType: 'beams' },

  // ============ 6. SPECIAL ANIMATED FX (10) ============
  { id: 'fx-rainbow', name: 'Rainbow Shift FX', category: 'fx', swatch: 'linear-gradient(135deg,#ec4899 0%,#f59e0b 25%,#10b981 50%,#3b82f6 75%,#8b5cf6 100%)', accentColor: '#ffffff', animated: true, overlayType: 'waves' },
  { id: 'fx-laser', name: 'Moving Laser Beams', category: 'fx', swatch: 'linear-gradient(135deg,#050814 0%,#0f172a 40%,#dc2626 100%)', accentColor: '#f87171', animated: true, overlayType: 'beams' },
  { id: 'fx-sparks', name: 'Floating Gold Sparks', category: 'fx', swatch: 'linear-gradient(135deg,#0b0905 0%,#451a03 50%,#b45309 100%)', accentColor: '#facc15', animated: true, overlayType: 'sparks' },
  { id: 'fx-aura', name: 'Pulsing Energy Aura', category: 'fx', swatch: 'linear-gradient(135deg,#0b0520 0%,#4f46e5 45%,#06b6d4 100%)', accentColor: '#22d3ee', animated: true, overlayType: 'waves' },
  { id: 'fx-sunset-wave', name: 'Shifting Sunset Wave', category: 'fx', swatch: 'linear-gradient(135deg,#3b0764 0%,#e11d48 45%,#facc15 100%)', accentColor: '#fde047', animated: true, overlayType: 'waves' },
  { id: 'fx-aurora-drift', name: 'Aurora Drift Live', category: 'fx', swatch: 'linear-gradient(135deg,#022c22 0%,#0284c7 48%,#a855f7 100%)', accentColor: '#5eead4', animated: true, overlayType: 'waves' },
  { id: 'fx-cyber-pulse', name: 'Cyber Pulse Grid', category: 'fx', swatch: 'linear-gradient(135deg,#030712 0%,#0ea5e9 50%,#d946ef 100%)', accentColor: '#e879f9', animated: true, overlayType: 'grid' },
  { id: 'fx-vortex', name: 'Blue Vortex Motion', category: 'fx', swatch: 'linear-gradient(135deg,#020617 0%,#1d4ed8 48%,#22d3ee 100%)', accentColor: '#38bdf8', animated: true, overlayType: 'beams' },
  { id: 'fx-firework', name: 'Firework Celebration', category: 'fx', swatch: 'linear-gradient(135deg,#090518 0%,#701a75 50%,#eab308 100%)', accentColor: '#fde047', animated: true, overlayType: 'sparks' },
  { id: 'fx-confetti', name: 'Championship Confetti', category: 'fx', swatch: 'linear-gradient(135deg,#0b132b 0%,#1d4ed8 45%,#059669 100%)', accentColor: '#facc15', animated: true, overlayType: 'confetti' },
];

export function findBackgroundPreset(id?: string): BackgroundPreset {
  if (id) {
    const found = BACKGROUND_PRESETS.find((b) => b.id === id);
    if (found) return found;
  }
  return BACKGROUND_PRESETS[0];
}

export interface FullColorPreset {
  id: string;
  name: string;
  preview: string;
  theme: BroadcastColorTheme;
}

export const FULL_COLOR_THEMES: FullColorPreset[] = [
  {
    id: 'gold-luxe',
    name: 'Gold Luxe',
    preview: 'linear-gradient(135deg,#78350f,#facc15,#1c1304)',
    theme: {
      scoreTextColor: '#fef9c3',
      accentTextColor: '#facc15',
      barBgColor: '#1a1205',
      eqBgStart: '#713f12',
      eqBgEnd: '#b45309',
      tickerBgColor: '#451a03',
      tickerTextColor: '#fef08a',
      cardFooterBg: '#120c03',
      borderColor: '#facc15',
      useCustomBoxColors: true,
      batBoxBg: '#92400e',
      bowlBoxBg: '#451a03',
    },
  },
  {
    id: 'electric-cyan',
    name: 'Electric Cyan',
    preview: 'linear-gradient(135deg,#082f49,#06b6d4,#020617)',
    theme: {
      scoreTextColor: '#f0f9ff',
      accentTextColor: '#22d3ee',
      barBgColor: '#041726',
      eqBgStart: '#0369a1',
      eqBgEnd: '#0891b2',
      tickerBgColor: '#083344',
      tickerTextColor: '#a5f3fc',
      cardFooterBg: '#03101a',
      borderColor: '#22d3ee',
      useCustomBoxColors: true,
      batBoxBg: '#0369a1',
      bowlBoxBg: '#0e7490',
    },
  },
  {
    id: 'crimson-fire',
    name: 'Crimson Fire',
    preview: 'linear-gradient(135deg,#7f1d1d,#ef4444,#f97316)',
    theme: {
      scoreTextColor: '#fff7ed',
      accentTextColor: '#fb923c',
      barBgColor: '#1c0608',
      eqBgStart: '#991b1b',
      eqBgEnd: '#c2410c',
      tickerBgColor: '#450a0a',
      tickerTextColor: '#fed7aa',
      cardFooterBg: '#140406',
      borderColor: '#f97316',
      useCustomBoxColors: true,
      batBoxBg: '#b91c1c',
      bowlBoxBg: '#c2410c',
    },
  },
  {
    id: 'emerald-pro',
    name: 'Emerald Live',
    preview: 'linear-gradient(135deg,#022c22,#10b981,#064e3b)',
    theme: {
      scoreTextColor: '#ecfdf5',
      accentTextColor: '#34d399',
      barBgColor: '#021a14',
      eqBgStart: '#047857',
      eqBgEnd: '#0d9488',
      tickerBgColor: '#064e3b',
      tickerTextColor: '#a7f3d0',
      cardFooterBg: '#021410',
      borderColor: '#34d399',
      useCustomBoxColors: true,
      batBoxBg: '#047857',
      bowlBoxBg: '#0f766e',
    },
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    preview: 'linear-gradient(135deg,#2e1065,#9333ea,#ec4899)',
    theme: {
      scoreTextColor: '#faf5ff',
      accentTextColor: '#e879f9',
      barBgColor: '#170929',
      eqBgStart: '#6b21a8',
      eqBgEnd: '#be185d',
      tickerBgColor: '#3b0764',
      tickerTextColor: '#f5d0fe',
      cardFooterBg: '#110620',
      borderColor: '#e879f9',
      useCustomBoxColors: true,
      batBoxBg: '#6d28d9',
      bowlBoxBg: '#be185d',
    },
  },
  {
    id: 'sunset-amber',
    name: 'Sunset Orange',
    preview: 'linear-gradient(135deg,#4c1d3d,#f59e0b,#ea580c)',
    theme: {
      scoreTextColor: '#fffbeb',
      accentTextColor: '#fde047',
      barBgColor: '#210e1b',
      eqBgStart: '#9d174d',
      eqBgEnd: '#d97706',
      tickerBgColor: '#7c2d12',
      tickerTextColor: '#fde68a',
      cardFooterBg: '#160912',
      borderColor: '#fbbf24',
      useCustomBoxColors: true,
      batBoxBg: '#c2410c',
      bowlBoxBg: '#9d174d',
    },
  },
  {
    id: 'ice-white',
    name: 'Platinum Ice',
    preview: 'linear-gradient(135deg,#1e293b,#94a3b8,#e2e8f0)',
    theme: {
      scoreTextColor: '#ffffff',
      accentTextColor: '#bae6fd',
      barBgColor: '#0f172a',
      eqBgStart: '#334155',
      eqBgEnd: '#0284c7',
      tickerBgColor: '#1e293b',
      tickerTextColor: '#e2e8f0',
      cardFooterBg: '#0a0f1d',
      borderColor: '#e2e8f0',
      useCustomBoxColors: true,
      batBoxBg: '#1e3a5f',
      bowlBoxBg: '#334155',
    },
  },
  {
    id: 'neon-pink',
    name: 'Cyber Pink',
    preview: 'linear-gradient(135deg,#1f0524,#ec4899,#38bdf8)',
    theme: {
      scoreTextColor: '#fdf2f8',
      accentTextColor: '#f472b6',
      barBgColor: '#1a0621',
      eqBgStart: '#be185d',
      eqBgEnd: '#4f46e5',
      tickerBgColor: '#500724',
      tickerTextColor: '#fbcfe8',
      cardFooterBg: '#120417',
      borderColor: '#f472b6',
      useCustomBoxColors: true,
      batBoxBg: '#db2777',
      bowlBoxBg: '#4f46e5',
    },
  },
  {
    id: 'lime-arena',
    name: 'Laser Lime',
    preview: 'linear-gradient(135deg,#052e16,#65a30d,#facc15)',
    theme: {
      scoreTextColor: '#f7fee7',
      accentTextColor: '#a3e635',
      barBgColor: '#071f0f',
      eqBgStart: '#15803d',
      eqBgEnd: '#4d7c0f',
      tickerBgColor: '#14532d',
      tickerTextColor: '#d9f99d',
      cardFooterBg: '#05150a',
      borderColor: '#a3e635',
      useCustomBoxColors: true,
      batBoxBg: '#15803d',
      bowlBoxBg: '#4d7c0f',
    },
  },
  {
    id: 'classic-blue',
    name: 'Team Colors',
    preview: 'linear-gradient(135deg,#066d8c,#3b0764,#a21caf)',
    theme: {
      scoreTextColor: '#ffffff',
      accentTextColor: '#fde047',
      barBgColor: '#0b1020',
      eqBgStart: '#3b0764',
      eqBgEnd: '#1d4ed8',
      tickerBgColor: '#064e3b',
      tickerTextColor: '#ffffff',
      cardFooterBg: '#090d16',
      borderColor: '#facc15',
      useCustomBoxColors: false,
      batBoxBg: '#056d8c',
      bowlBoxBg: '#a21caf',
    },
  },
];

function extractHexStops(gradient: string): string[] {
  const matches = gradient.match(/#[0-9a-fA-F]{6}/g);
  return matches && matches.length > 0 ? matches : ['#0f172a', '#1e3a8a', '#38bdf8'];
}

export function getAutoColorThemeForBg(preset: BackgroundPreset): BroadcastColorTheme {
  const stops = extractHexStops(preset.swatch);
  const dark = stops[0];
  const mid = stops[Math.min(1, stops.length - 1)];
  const bright = stops[stops.length - 1];
  const accent = preset.accentColor || '#facc15';

  // Ensure crisp readable light score text on all dark/vivid gradients
  const isBrightGold =
    preset.id.includes('gold') || preset.id.includes('solar') || preset.id.includes('bronze');

  return {
    scoreTextColor: isBrightGold ? '#fef9c3' : '#ffffff',
    accentTextColor: accent,
    barBgColor: dark,
    eqBgStart: mid,
    eqBgEnd: preset.category === 'stadium' ? dark : bright,
    tickerBgColor: dark,
    tickerTextColor: isBrightGold ? '#fef08a' : '#f8fafc',
    cardFooterBg: dark,
    borderColor: accent,
    useCustomBoxColors: preset.category !== 'stadium',
    batBoxBg: mid,
    bowlBoxBg: bright === mid ? dark : bright,
  };
}

