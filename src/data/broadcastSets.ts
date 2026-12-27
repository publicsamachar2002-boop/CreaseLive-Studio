import type { BroadcastColorTheme, FlagSpinStyle } from '../types/cricket';

export type SetCategory = 't20' | 'ipl' | 'cyber' | 'royal' | 'classic' | 'modern';

export type ScoreFrameStyle =
  | 'classic'
  | 'skew'
  | 'capsule'
  | 'bevel'
  | 'neon'
  | 'double'
  | 'minimal'
  | 'cyber'
  | 'glass'
  | 'stripe';

export type BadgeFrameStyle = 'rect' | 'pill' | 'circle' | 'hex' | 'skew' | 'shield';

export type PlayerCardStyle =
  | 'classic'
  | 'angled'
  | 'glass'
  | 'capsule'
  | 'cyber'
  | 'royal'
  | 'minimal'
  | 'floating'
  | 'neon'
  | 'split';

export type BarFrameStyle = 'solid' | 'skew' | 'pill' | 'neon' | 'glass' | 'double';

export interface BroadcastSet {
  id: string;
  name: string;
  category: SetCategory;
  scoreStyle: ScoreFrameStyle;
  badgeStyle: BadgeFrameStyle;
  cardStyle: PlayerCardStyle;
  barStyle: BarFrameStyle;
  bgPresetId: string;
  flagSpinStyle: FlagSpinStyle;
  colorTheme: BroadcastColorTheme;
}

export const SET_CATEGORY_LABELS: Record<SetCategory, string> = {
  t20: 'T20 & Leagues',
  ipl: 'Pro TV Style',
  cyber: 'Neon Cyber',
  royal: 'Royal & Gold',
  classic: 'Classic Test',
  modern: 'Glass & Bold',
};

export const SCORE_STYLE_LABELS: Record<ScoreFrameStyle, string> = {
  classic: 'Classic',
  skew: 'Slanted',
  capsule: 'Rounded',
  bevel: 'Beveled',
  neon: 'Neon Rim',
  double: 'Royal Double',
  minimal: 'Clean Flat',
  cyber: 'Cyber Cut',
  glass: 'Glass',
  stripe: 'Speed Stripe',
};

function makeSet(
  id: string,
  name: string,
  category: SetCategory,
  scoreStyle: ScoreFrameStyle,
  badgeStyle: BadgeFrameStyle,
  cardStyle: PlayerCardStyle,
  barStyle: BarFrameStyle,
  bgPresetId: string,
  flagSpinStyle: FlagSpinStyle,
  c: [string, string, string, string, string, string, string, string, string, string, string]
): BroadcastSet {
  // c = [scoreText, accentText, barBg, eqStart, eqEnd, tickerBg, tickerText, cardFooter, border, batBox, bowlBox]
  return {
    id,
    name,
    category,
    scoreStyle,
    badgeStyle,
    cardStyle,
    barStyle,
    bgPresetId,
    flagSpinStyle,
    colorTheme: {
      scoreTextColor: c[0],
      accentTextColor: c[1],
      barBgColor: c[2],
      eqBgStart: c[3],
      eqBgEnd: c[4],
      tickerBgColor: c[5],
      tickerTextColor: c[6],
      cardFooterBg: c[7],
      borderColor: c[8],
      useCustomBoxColors: true,
      batBoxBg: c[9],
      bowlBoxBg: c[10],
    },
  };
}

export const BROADCAST_SETS: BroadcastSet[] = [
  // ================= 1. T20 & WORLD LEAGUES (10) =================
  makeSet('t20-bbl-blast', 'Big Bash Blast', 't20', 'classic', 'rect', 'classic', 'solid', 'stad-daylight', 'rotate',
    ['#ffffff', '#fde047', '#0b1020', '#4c1d95', '#1d4ed8', '#064e3b', '#ffffff', '#090d16', '#facc15', '#066d8c', '#a21caf']),
  makeSet('t20-slam-skew', 'Slam Velocity', 't20', 'skew', 'skew', 'angled', 'skew', 'stad-electric', 'coin',
    ['#f0f9ff', '#38bdf8', '#041226', '#0369a1', '#0e7490', '#0c4a6e', '#e0f2fe', '#020b18', '#38bdf8', '#0284c7', '#4f46e5']),
  makeSet('t20-island-pop', 'Island Pop', 't20', 'capsule', 'pill', 'capsule', 'pill', 'stad-monsoon', 'rotate',
    ['#ecfdf5', '#fde047', '#022c22', '#047857', '#0d9488', '#115e59', '#ccfbf1', '#021c16', '#2dd4bf', '#059669', '#0284c7']),
  makeSet('t20-desert-storm', 'Desert Storm', 't20', 'bevel', 'hex', 'cyber', 'solid', 'stad-desert', 'coin',
    ['#fff7ed', '#fdba74', '#271005', '#c2410c', '#b45309', '#7c2d12', '#ffedd5', '#1c0b03', '#fb923c', '#ea580c', '#7c2d12']),
  makeSet('t20-emerald-rush', 'Emerald Rush', 't20', 'stripe', 'shield', 'split', 'neon', 'neon-matrix', 'rotate',
    ['#f0fdf4', '#a3e635', '#052e16', '#15803d', '#047857', '#14532d', '#d9f99d', '#031c0e', '#4ade80', '#16a34a', '#0f766e']),
  makeSet('t20-caribbean-vibe', 'Caribbean Vibe', 't20', 'capsule', 'circle', 'floating', 'pill', 'ocean-sunrise', 'coin',
    ['#fffbeb', '#fde047', '#1e1b4b', '#be185d', '#f59e0b', '#701a75', '#fef3c7', '#131033', '#f472b6', '#db2777', '#1d4ed8']),
  makeSet('t20-lanka-flame', 'Island Fire', 't20', 'skew', 'shield', 'angled', 'skew', 'royal-lava', 'rotate',
    ['#fef2f2', '#facc15', '#2a0707', '#991b1b', '#d97706', '#450a0a', '#fecaca', '#1c0404', '#f87171', '#1e3a8a', '#b91c1c']),
  makeSet('t20-kiwi-night', 'Kiwi Midnight', 't20', 'minimal', 'circle', 'minimal', 'solid', 'stad-night', 'ring',
    ['#f8fafc', '#5eead4', '#090d16', '#0f172a', '#0f766e', '#111827', '#e2e8f0', '#030712', '#2dd4bf', '#111827', '#0f766e']),
  makeSet('t20-proteas-volt', 'Volt Green T20', 't20', 'cyber', 'hex', 'cyber', 'neon', 'neon-lime', 'rotate',
    ['#f7fee7', '#fde047', '#06210c', '#15803d', '#65a30d', '#14532d', '#ecfccb', '#041407', '#a3e635', '#15803d', '#b45309']),
  makeSet('t20-thunder-cup', 'Thunder Cup', 't20', 'bevel', 'skew', 'neon', 'double', 'fx-vortex', 'coin',
    ['#f0f9ff', '#22d3ee', '#020617', '#1d4ed8', '#0891b2', '#1e3a8a', '#bae6fd', '#01040e', '#38bdf8', '#2563eb', '#06b6d4']),

  // ================= 2. IPL & PRO TV STYLE (10) =================
  makeSet('ipl-prime-gold', 'Prime League Gold', 'ipl', 'double', 'shield', 'royal', 'double', 'royal-sapphire', 'coin',
    ['#fef9c3', '#facc15', '#09122b', '#1d4ed8', '#d97706', '#1e3a8a', '#fef08a', '#050a18', '#facc15', '#1d4ed8', '#b45309']),
  makeSet('ipl-super-blue', 'Super Blue Pro', 'ipl', 'skew', 'hex', 'angled', 'skew', 'pro-navy', 'rotate',
    ['#ffffff', '#fde047', '#081226', '#1e40af', '#0284c7', '#172554', '#dbeafe', '#050b18', '#60a5fa', '#1d4ed8', '#0369a1']),
  makeSet('ipl-crimson-star', 'Star Crimson TV', 'ipl', 'bevel', 'rect', 'split', 'solid', 'neon-hyper-red', 'coin',
    ['#fff1f2', '#fbbf24', '#1f0507', '#b91c1c', '#ea580c', '#450a0a', '#fecdd3', '#140304', '#f87171', '#dc2626', '#9a3412']),
  makeSet('ipl-purple-night', 'Knight Purple TV', 'ipl', 'double', 'circle', 'royal', 'double', 'royal-imperial', 'rotate',
    ['#faf5ff', '#facc15', '#1c0736', '#581c87', '#d97706', '#3b0764', '#f3e8ff', '#120424', '#facc15', '#6b21a8', '#b45309']),
  makeSet('ipl-orange-heat', 'Orange Heat Pro', 'ipl', 'stripe', 'skew', 'angled', 'skew', 'neon-solar', 'coin',
    ['#fff7ed', '#fef08a', '#260b02', '#ea580c', '#b45309', '#7c2d12', '#ffedd5', '#170601', '#fb923c', '#c2410c', '#dc2626']),
  makeSet('ipl-titan-edge', 'Titan Silver TV', 'ipl', 'minimal', 'rect', 'minimal', 'glass', 'pro-titanium', 'ring',
    ['#ffffff', '#38bdf8', '#141418', '#27272a', '#0284c7', '#18181b', '#e4e4e7', '#0c0c0f', '#e4e4e7', '#3f3f46', '#0369a1']),
  makeSet('ipl-studio-desk', 'Broadcast Desk', 'ipl', 'classic', 'pill', 'floating', 'solid', 'pro-slate', 'rotate',
    ['#f8fafc', '#fbbf24', '#0f172a', '#1e293b', '#334155', '#0f172a', '#bae6fd', '#080d18', '#38bdf8', '#0284c7', '#475569']),
  makeSet('ipl-ruby-broadcast', 'Ruby Network', 'ipl', 'glass', 'shield', 'glass', 'glass', 'royal-ruby', 'coin',
    ['#fff1f2', '#fda4af', '#240510', '#881337', '#e11d48', '#4c0519', '#ffe4e6', '#16030a', '#fb7185', '#9f1239', '#be123c']),
  makeSet('ipl-mega-chase', 'Mega Chase Live', 'ipl', 'skew', 'circle', 'split', 'neon', 'fx-sunset-wave', 'rotate',
    ['#fffbeb', '#fde047', '#240736', '#be123c', '#f59e0b', '#4c0519', '#fef08a', '#14031f', '#f43f5e', '#e11d48', '#d97706']),
  makeSet('ipl-finale-arena', 'Grand Finale TV', 'ipl', 'double', 'hex', 'royal', 'double', 'fx-confetti', 'coin',
    ['#ffffff', '#fde047', '#081226', '#1d4ed8', '#059669', '#0f172a', '#fef08a', '#040a16', '#facc15', '#1d4ed8', '#047857']),

  // ================= 3. NEON & CYBER SPORTS (10) =================
  makeSet('cyber-neon-grid', 'Neon Pulse Grid', 'cyber', 'cyber', 'hex', 'cyber', 'neon', 'neon-electric', 'rotate',
    ['#e0f2fe', '#22d3ee', '#020b18', '#0369a1', '#06b6d4', '#082f49', '#67e8f9', '#010710', '#22d3ee', '#0284c7', '#0891b2']),
  makeSet('cyber-synthwave', 'Synthwave 80s', 'cyber', 'neon', 'skew', 'neon', 'neon', 'neon-synth', 'coin',
    ['#fdf2f8', '#f472b6', '#0f0426', '#7c3aed', '#f43f5e', '#2e1065', '#fbcfe8', '#090218', '#f43f5e', '#6d28d9', '#e11d48']),
  makeSet('cyber-laser-red', 'Laser Strike', 'cyber', 'cyber', 'shield', 'cyber', 'neon', 'fx-laser', 'rotate',
    ['#fef2f2', '#f87171', '#070914', '#b91c1c', '#1e293b', '#1c0508', '#fecaca', '#04050b', '#ef4444', '#dc2626', '#334155']),
  makeSet('cyber-plasma', 'Plasma Vortex', 'cyber', 'neon', 'circle', 'neon', 'glass', 'neon-plasma', 'coin',
    ['#faf5ff', '#d8b4fe', '#140b33', '#6d28d9', '#a855f7', '#2e1065', '#e9d5ff', '#0b061d', '#c084fc', '#7c3aed', '#9333ea']),
  makeSet('cyber-magenta', 'Magenta Drive', 'cyber', 'skew', 'pill', 'angled', 'neon', 'neon-magenta', 'rotate',
    ['#fdf2f8', '#f9a8d4', '#180421', '#9d174d', '#ec4899', '#500724', '#fce7f3', '#0e0214', '#f472b6', '#be185d', '#a21caf']),
  makeSet('cyber-arctic', 'Arctic Hologram', 'cyber', 'glass', 'hex', 'glass', 'glass', 'neon-arctic', 'ring',
    ['#ecfeff', '#67e8f9', '#051f30', '#0284c7', '#22d3ee', '#083344', '#cffafe', '#03131f', '#67e8f9', '#0369a1', '#0e7490']),
  makeSet('cyber-uv-arena', 'Ultraviolet X', 'cyber', 'cyber', 'circle', 'neon', 'neon', 'neon-uv', 'coin',
    ['#fdf4ff', '#e879f9', '#090418', '#4f46e5', '#d946ef', '#1e1b4b', '#f5d0fe', '#05020e', '#e879f9', '#4338ca', '#a21caf']),
  makeSet('cyber-gold-edge', 'Gold Matrix', 'cyber', 'cyber', 'hex', 'cyber', 'double', 'neon-gold-cyber', 'rotate',
    ['#fefce8', '#facc15', '#0a0a08', '#854d0e', '#ca8a04', '#1c1917', '#fef08a', '#050504', '#facc15', '#a16207', '#3f3f46']),
  makeSet('cyber-aura-pulse', 'Energy Aura', 'cyber', 'neon', 'pill', 'floating', 'neon', 'fx-aura', 'coin',
    ['#f0f9ff', '#22d3ee', '#09041d', '#4f46e5', '#06b6d4', '#1e1b4b', '#a5f3fc', '#050212', '#38bdf8', '#4338ca', '#0891b2']),
  makeSet('cyber-pulse-grid', 'Cyber Grid FX', 'cyber', 'stripe', 'rect', 'cyber', 'neon', 'fx-cyber-pulse', 'rotate',
    ['#ffffff', '#e879f9', '#030712', '#0ea5e9', '#d946ef', '#0f172a', '#bae6fd', '#01040b', '#38bdf8', '#0284c7', '#c026d3']),

  // ================= 4. ROYAL, GOLD & FINALS (10) =================
  makeSet('royal-trophy-gold', 'Trophy Gold', 'royal', 'double', 'shield', 'royal', 'double', 'royal-gold', 'coin',
    ['#fef9c3', '#fde047', '#1a1103', '#92400e', '#d97706', '#451a03', '#fef08a', '#120b02', '#facc15', '#b45309', '#78350f']),
  makeSet('royal-phoenix', 'Phoenix Rising', 'royal', 'bevel', 'hex', 'split', 'double', 'royal-phoenix', 'rotate',
    ['#fffbeb', '#fbbf24', '#290540', '#be123c', '#f59e0b', '#4c0519', '#fde68a', '#1a032b', '#fbbf24', '#be123c', '#b45309']),
  makeSet('royal-velvet', 'Velvet Crown', 'royal', 'double', 'circle', 'royal', 'pill', 'royal-velvet', 'coin',
    ['#faf5ff', '#d8b4fe', '#160421', '#581c87', '#9333ea', '#3b0764', '#f3e8ff', '#0d0214', '#c084fc', '#6b21a8', '#4c1d95']),
  makeSet('royal-rosegold', 'Rose Gold Luxe', 'royal', 'capsule', 'circle', 'glass', 'pill', 'royal-rosegold', 'ring',
    ['#fff1f2', '#fecdd3', '#240c14', '#9f1239', '#e11d48', '#4c0519', '#ffe4e6', '#17070c', '#fda4af', '#be123c', '#881337']),
  makeSet('royal-bronze-cup', 'Bronze Cup', 'royal', 'bevel', 'shield', 'royal', 'double', 'royal-bronze', 'rotate',
    ['#fffbeb', '#fcd34d', '#1c120a', '#78350f', '#b45309', '#451a03', '#fde68a', '#120b06', '#f59e0b', '#92400e', '#451a03']),
  makeSet('royal-ember-king', 'Ember King', 'royal', 'stripe', 'hex', 'angled', 'solid', 'royal-ember', 'coin',
    ['#fef2f2', '#fb923c', '#120707', '#7f1d1d', '#dc2626', '#450a0a', '#fee2e2', '#0a0404', '#f87171', '#991b1b', '#c2410c']),
  makeSet('royal-gold-sparks', 'Golden Sparks', 'royal', 'double', 'pill', 'royal', 'double', 'fx-sparks', 'rotate',
    ['#fefce8', '#facc15', '#0f0a03', '#78350f', '#ca8a04', '#291505', '#fef08a', '#090602', '#fde047', '#b45309', '#854d0e']),
  makeSet('royal-firework', 'Celebration Fire', 'royal', 'capsule', 'circle', 'floating', 'pill', 'fx-firework', 'coin',
    ['#fef9c3', '#fde047', '#170426', '#701a75', '#eab308', '#3b0764', '#fef08a', '#0f021a', '#facc15', '#86198f', '#ca8a04']),
  makeSet('royal-charcoal-gold', 'Obsidian Gold', 'royal', 'minimal', 'rect', 'royal', 'double', 'pro-charcoal', 'ring',
    ['#fefce8', '#facc15', '#0c0c0f', '#453512', '#a16207', '#18181b', '#fef08a', '#070709', '#facc15', '#27272a', '#713f12']),
  makeSet('royal-twilight', 'Twilight Monarch', 'royal', 'glass', 'shield', 'glass', 'double', 'stad-twilight', 'rotate',
    ['#faf5ff', '#f0abfc', '#160d33', '#7e22ce', '#15803d', '#2e1065', '#f5d0fe', '#0d0720', '#e879f9', '#6b21a8', '#166534']),

  // ================= 5. CLASSIC & TEST ARENA (10) =================
  makeSet('classic-lords-white', 'Test Heritage', 'classic', 'minimal', 'rect', 'minimal', 'solid', 'stad-classic', 'ring',
    ['#ffffff', '#fde68a', '#162738', '#1e3a5f', '#4d7c0f', '#0f172a', '#f8fafc', '#0e1924', '#ffffff', '#1e3a5f', '#365314']),
  makeSet('classic-gabba-day', 'Morning Test', 'classic', 'classic', 'rect', 'classic', 'solid', 'stad-dawn', 'rotate',
    ['#ffffff', '#fde047', '#1a173d', '#312e81', '#be185d', '#1e1b4b', '#fce7f3', '#100e26', '#f472b6', '#3730a3', '#15803d']),
  makeSet('classic-olive-turf', 'Turf Classic', 'classic', 'bevel', 'shield', 'split', 'solid', 'pro-olive', 'rotate',
    ['#f0fdf4', '#bef264', '#0e1a0c', '#1e3a1b', '#2d5724', '#14532d', '#dcfce7', '#081007', '#86efac', '#1e3a1b', '#14532d']),
  makeSet('classic-royal-park', 'Pavilion Blue', 'classic', 'classic', 'circle', 'classic', 'double', 'stad-royal', 'ring',
    ['#eff6ff', '#93c5fd', '#0a1126', '#1e3a8a', '#15803d', '#172554', '#dbeafe', '#060a18', '#60a5fa', '#1e3a8a', '#166534']),
  makeSet('classic-golden-hour', 'Golden Session', 'classic', 'double', 'pill', 'royal', 'solid', 'stad-golden', 'rotate',
    ['#fffbeb', '#fde047', '#2b1203', '#78350f', '#3f6212', '#451a03', '#fef3c7', '#1a0a02', '#fbbf24', '#92400e', '#3f6212']),
  makeSet('classic-steel-blue', 'Steel Pavilion', 'classic', 'minimal', 'rect', 'minimal', 'solid', 'pro-steel', 'ring',
    ['#f0f9ff', '#7dd3fc', '#0b192c', '#1d3b5c', '#2b5876', '#0c4a6e', '#e0f2fe', '#07101c', '#7dd3fc', '#1d3b5c', '#334155']),
  makeSet('classic-carbon', 'Carbon Matchday', 'classic', 'bevel', 'hex', 'minimal', 'double', 'pro-carbon', 'coin',
    ['#ffffff', '#cbd5e1', '#0a0a0c', '#1f2937', '#374151', '#111827', '#e5e7eb', '#060608', '#94a3b8', '#1f2937', '#111827']),
  makeSet('classic-deep-teal', 'Deep Teal Classic', 'classic', 'classic', 'shield', 'split', 'solid', 'pro-teal', 'rotate',
    ['#f0fdfa', '#5eead4', '#042625', '#115e59', '#0f766e', '#134e4a', '#ccfbf1', '#021817', '#2dd4bf', '#0f766e', '#115e59']),
  makeSet('classic-sunset-test', 'Dusk Test Match', 'classic', 'bevel', 'circle', 'floating', 'glass', 'stad-sunset', 'coin',
    ['#fff7ed', '#fde68a', '#291221', '#7e22ce', '#d97706', '#4c1d3d', '#ffedd5', '#190b14', '#f59e0b', '#9d174d', '#b45309']),
  makeSet('classic-graphite', 'Graphite Press', 'classic', 'minimal', 'pill', 'minimal', 'double', 'pro-graphite', 'ring',
    ['#f8fafc', '#fbbf24', '#111827', '#1f2937', '#374151', '#0f172a', '#fde68a', '#0a0f18', '#fbbf24', '#1f2937', '#374151']),

  // ================= 6. SHORTS, GLASS & BOLD (10) =================
  makeSet('mod-glass-aurora', 'Aurora Glass', 'modern', 'glass', 'circle', 'glass', 'glass', 'ocean-aurora', 'rotate',
    ['#ecfdf5', '#6ee7b7', '#041c21', '#059669', '#6366f1', '#064e3b', '#d1fae5', '#021114', '#5eead4', '#059669', '#4f46e5']),
  makeSet('mod-glacier-ice', 'Glacier Crystal', 'modern', 'glass', 'pill', 'glass', 'pill', 'ocean-glacier', 'ring',
    ['#f0f9ff', '#e0f2fe', '#0b1526', '#0e7490', '#38bdf8', '#0c4a6e', '#e0f2fe', '#070e1a', '#bae6fd', '#0e7490', '#0369a1']),
  makeSet('mod-pacific-wave', 'Pacific Breeze', 'modern', 'capsule', 'pill', 'capsule', 'pill', 'ocean-pacific', 'rotate',
    ['#f0f9ff', '#38bdf8', '#041826', '#0369a1', '#0284c7', '#082f49', '#bae6fd', '#020e17', '#38bdf8', '#0284c7', '#0369a1']),
  makeSet('mod-lagoon-fresh', 'Lagoon Fresh', 'modern', 'capsule', 'circle', 'floating', 'pill', 'ocean-lagoon', 'coin',
    ['#f0fdfa', '#5eead4', '#042625', '#0f766e', '#2dd4bf', '#134e4a', '#ccfbf1', '#021716', '#5eead4', '#0d9488', '#0f766e']),
  makeSet('mod-cosmos-float', 'Midnight Float', 'modern', 'glass', 'circle', 'floating', 'glass', 'ocean-cosmos', 'rotate',
    ['#eef2ff', '#a5b4fc', '#05081f', '#1e1b4b', '#312e81', '#1e1b4b', '#e0e7ff', '#030514', '#818cf8', '#312e81', '#1e1b4b']),
  makeSet('mod-galaxy-nebula', 'Galaxy Nebula', 'modern', 'neon', 'hex', 'glass', 'neon', 'ocean-galaxy', 'coin',
    ['#fdf2f8', '#f472b6', '#0b041c', '#4c1d95', '#be185d', '#3b0764', '#fbcfe8', '#060211', '#f472b6', '#6d28d9', '#be185d']),
  makeSet('mod-starlight', 'Starfield Clean', 'modern', 'minimal', 'circle', 'floating', 'glass', 'ocean-starfield', 'ring',
    ['#f8fafc', '#7dd3fc', '#040814', '#111827', '#0c4a6e', '#0f172a', '#e0f2fe', '#02040b', '#7dd3fc', '#0c4a6e', '#1e293b']),
  makeSet('mod-rainbow-fx', 'Rainbow Live FX', 'modern', 'capsule', 'pill', 'capsule', 'pill', 'fx-rainbow', 'rotate',
    ['#ffffff', '#fef08a', '#180c2e', '#ec4899', '#3b82f6', '#4c1d95', '#ffffff', '#0f071f', '#ffffff', '#db2777', '#2563eb']),
  makeSet('mod-aurora-drift', 'Aurora Drift', 'modern', 'glass', 'skew', 'glass', 'glass', 'fx-aurora-drift', 'coin',
    ['#f0fdfa', '#5eead4', '#03201c', '#0284c7', '#a855f7', '#064e3b', '#ccfbf1', '#021412', '#5eead4', '#0284c7', '#7e22ce']),
  makeSet('mod-storm-indigo', 'Storm Indigo', 'modern', 'stripe', 'shield', 'split', 'double', 'ocean-storm', 'rotate',
    ['#eef2ff', '#818cf8', '#090e1c', '#1e293b', '#3730a3', '#1e1b4b', '#e0e7ff', '#050811', '#818cf8', '#312e81', '#1e293b']),
];

export function findBroadcastSet(id?: string): BroadcastSet | undefined {
  if (!id) return undefined;
  return BROADCAST_SETS.find((s) => s.id === id);
}
