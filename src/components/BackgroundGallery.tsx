import { useState } from 'react';
import { ImagePlus, Palette, RotateCw, Search, Sparkles, Trash2 } from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  BG_CATEGORY_LABELS,
  FULL_COLOR_THEMES,
  findBackgroundPreset,
  getAutoColorThemeForBg,
  type BgCategory,
} from '../data/backgrounds';
import type { BroadcastColorTheme, FlagSpinStyle } from '../types/cricket';
import { compressImageToDataUrl } from '../utils/cricketMath';
import { validateImageFile } from '../utils/security';

interface BackgroundGalleryProps {
  selectedBgId: string;
  customBgUrl?: string;
  animationsEnabled: boolean;
  autoMatchBgColors: boolean;
  colorTheme: BroadcastColorTheme;
  flagSpinStyle: FlagSpinStyle;
  onSelectPreset: (bgPresetId: string) => void;
  onUploadCustomBg: (dataUrl: string | undefined) => void;
  onToggleAnimations: () => void;
  onToggleAutoMatchColors: () => void;
  onUpdateColorTheme: (patch: Partial<BroadcastColorTheme>) => void;
  onSetFlagSpinStyle: (style: FlagSpinStyle) => void;
}

const CATEGORIES: Array<'ALL' | BgCategory> = [
  'ALL',
  'stadium',
  'neon',
  'royal',
  'ocean',
  'studio',
  'fx',
];

const COLOR_FIELDS: Array<{ key: keyof Omit<BroadcastColorTheme, 'useCustomBoxColors'>; label: string }> = [
  { key: 'scoreTextColor', label: 'Score & Text' },
  { key: 'accentTextColor', label: 'Overs & Highlight' },
  { key: 'borderColor', label: 'Glow Border' },
  { key: 'barBgColor', label: 'Bars BG' },
  { key: 'eqBgStart', label: 'Equation Left' },
  { key: 'eqBgEnd', label: 'Equation Right' },
  { key: 'tickerBgColor', label: 'Ticker BG' },
  { key: 'tickerTextColor', label: 'Ticker Text' },
  { key: 'cardFooterBg', label: 'Card Footer' },
  { key: 'batBoxBg', label: 'Batting Box' },
  { key: 'bowlBoxBg', label: 'Bowling Box' },
];

export function BackgroundGallery({
  selectedBgId,
  customBgUrl,
  animationsEnabled,
  autoMatchBgColors,
  colorTheme,
  flagSpinStyle,
  onSelectPreset,
  onUploadCustomBg,
  onToggleAnimations,
  onToggleAutoMatchColors,
  onUpdateColorTheme,
  onSetFlagSpinStyle,
}: BackgroundGalleryProps) {
  const [category, setCategory] = useState<'ALL' | BgCategory>('ALL');
  const [query, setQuery] = useState('');
  const [showColorPickers, setShowColorPickers] = useState(false);

  const handleBgUpload = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.ok) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1280, 0.8);
      onUploadCustomBg(dataUrl);
    } catch {
      // ignore invalid file
    }
  };

  const activePalette = autoMatchBgColors
    ? getAutoColorThemeForBg(findBackgroundPreset(selectedBgId))
    : colorTheme;

  const filtered = BACKGROUND_PRESETS.filter((b) => {
    if (category !== 'ALL' && b.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      {/* FULL COLOR THEME & CIRCULAR FLAG SPIN CONTROLS */}
      <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                Full Colors &amp; Flag Spin
              </h3>
              <p className="text-xs text-slate-400">
                Change score box, bars, ticker, glow border &amp; text colors together
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoMatchColors}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                autoMatchBgColors
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {autoMatchBgColors ? 'Auto-Match BG: ON' : 'Custom Colors: ON'}
            </button>
            <button
              type="button"
              onClick={() => setShowColorPickers((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white"
            >
              {showColorPickers ? 'Hide Pickers' : 'Pick Every Color'}
            </button>
          </div>
        </div>

        {/* One-Tap Full Color Presets */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FULL_COLOR_THEMES.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                if (autoMatchBgColors) onToggleAutoMatchColors();
                onUpdateColorTheme(preset.theme);
              }}
              className="shrink-0 group rounded-xl border border-slate-700 hover:border-amber-400 overflow-hidden text-left transition-transform active:scale-95"
            >
              <div className="w-24 h-8" style={{ background: preset.preview }} />
              <div className="px-2 py-1 bg-slate-900 text-[11px] font-bold text-white whitespace-nowrap">
                {preset.name}
              </div>
            </button>
          ))}
        </div>

        {/* Circular Spinning Flag Style */}
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-200">
            <RotateCw className={`w-4 h-4 text-sky-400 ${animationsEnabled ? 'animate-flag-rotate' : ''}`} />
            Circular Flag Spin:
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'rotate', label: '360° Rotate' },
                { id: 'coin', label: '3D Coin Spin' },
                { id: 'ring', label: 'Glow Ring Spin' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetFlagSpinStyle(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  flagSpinStyle === opt.id
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Manual Color Pickers for every box & text element */}
        {showColorPickers && (
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-white">Override Team Box Colors</div>
                <div className="text-[11px] text-slate-400">
                  Turn ON to color batting &amp; bowling boxes manually instead of team colors
                </div>
              </div>
              <input
                type="checkbox"
                checked={activePalette.useCustomBoxColors}
                onChange={(e) => {
                  if (autoMatchBgColors) onToggleAutoMatchColors();
                  onUpdateColorTheme({
                    ...activePalette,
                    useCustomBoxColors: e.target.checked,
                  });
                }}
                className="w-4 h-4 accent-amber-400"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {COLOR_FIELDS.map((field) => (
                <label
                  key={field.key}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {field.label}
                  </span>
                  <input
                    type="color"
                    value={activePalette[field.key]}
                    onChange={(e) => {
                      if (autoMatchBgColors) onToggleAutoMatchColors();
                      onUpdateColorTheme({
                        ...activePalette,
                        [field.key]: e.target.value,
                      });
                    }}
                    className="w-7 h-7 rounded bg-transparent cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 64 LIVE BACKGROUNDS GALLERY */}
      <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white">
              Live Backgrounds ({BACKGROUND_PRESETS.length})
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              Tap any background to switch live instantly — colors &amp; effects update automatically
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleAnimations}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                animationsEnabled
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {animationsEnabled ? 'Animations: ON' : 'Animations: OFF'}
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs sm:text-sm font-bold text-white cursor-pointer">
              <ImagePlus className="w-4 h-4" />
              Upload Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBgUpload(file);
                  e.target.value = '';
                }}
              />
            </label>

            {customBgUrl && (
              <button
                type="button"
                onClick={() => onUploadCustomBg(undefined)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600/20 text-red-300 text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>

        {/* Search + Category Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gold, neon, night, rainbow..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                  category === cat
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {cat === 'ALL'
                  ? `All (${BACKGROUND_PRESETS.length})`
                  : BG_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Background Swatch Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
          {filtered.map((bg) => {
            const active = !customBgUrl && selectedBgId === bg.id;
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => onSelectPreset(bg.id)}
                className={`group rounded-xl overflow-hidden border-2 text-left transition-transform active:scale-95 ${
                  active
                    ? 'border-amber-400 ring-2 ring-amber-400/40'
                    : 'border-slate-700/80 hover:border-slate-400'
                }`}
              >
                <div
                  className={`h-14 w-full relative ${
                    bg.animated && animationsEnabled ? 'animate-gradient-flow' : ''
                  }`}
                  style={{ background: bg.swatch }}
                >
                  {bg.animated && (
                    <span className="absolute top-1 right-1 px-1 py-[1px] rounded bg-black/65 text-[9px] font-black text-amber-300 tracking-wide">
                      FX
                    </span>
                  )}
                </div>
                <div className="px-2 py-1.5 bg-slate-900 text-[11px] font-bold text-white truncate">
                  {bg.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
