import { useState } from 'react';
import { Check, LayoutGrid, RotateCw, Search, Shuffle } from 'lucide-react';
import {
  BROADCAST_SETS,
  SCORE_STYLE_LABELS,
  SET_CATEGORY_LABELS,
  type BroadcastSet,
  type SetCategory,
} from '../data/broadcastSets';
import type { FlagSize, FlagSpinStyle } from '../types/cricket';

interface BroadcastSetGalleryProps {
  selectedSetId: string;
  flagSize: FlagSize;
  flagSpinStyle: FlagSpinStyle;
  animationsEnabled: boolean;
  onSelectSet: (set: BroadcastSet) => void;
  onSetFlagSize: (size: FlagSize) => void;
  onSetFlagSpinStyle: (style: FlagSpinStyle) => void;
}

const CATEGORIES: Array<'ALL' | SetCategory> = [
  'ALL',
  't20',
  'ipl',
  'cyber',
  'royal',
  'classic',
  'modern',
];

function badgePreviewClass(style: BroadcastSet['badgeStyle']): string {
  switch (style) {
    case 'circle':
      return 'rounded-full w-6 h-6';
    case 'pill':
      return 'rounded-full w-8 h-5';
    case 'hex':
      return 'set-clip-hex w-7 h-6';
    case 'shield':
      return 'set-clip-shield w-7 h-6';
    case 'skew':
      return '-skew-x-12 rounded-sm w-7 h-5';
    default:
      return 'rounded w-7 h-5';
  }
}

export function BroadcastSetGallery({
  selectedSetId,
  flagSize,
  flagSpinStyle,
  animationsEnabled,
  onSelectSet,
  onSetFlagSize,
  onSetFlagSpinStyle,
}: BroadcastSetGalleryProps) {
  const [category, setCategory] = useState<'ALL' | SetCategory>('ALL');
  const [query, setQuery] = useState('');

  const filtered = BROADCAST_SETS.filter((s) => {
    if (category !== 'ALL' && s.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.scoreStyle.toLowerCase().includes(q) ||
      s.badgeStyle.toLowerCase().includes(q)
    );
  });

  const handleRandom = () => {
    const others = BROADCAST_SETS.filter((s) => s.id !== selectedSetId);
    const pick = others[Math.floor(Math.random() * others.length)] || BROADCAST_SETS[0];
    onSelectSet(pick);
  };

  return (
    <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LayoutGrid className="w-5 h-5 text-amber-300 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-white leading-tight">
              Unique Match Design Sets ({BROADCAST_SETS.length})
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              Every set changes frame shapes, badge cut, player cards, background &amp; colors together
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRandom}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-black shadow-lg active:scale-95 transition-transform"
        >
          <Shuffle className="w-4 h-4" />
          Random Match Look
        </button>
      </div>

      {/* Circular Flag Sticker Size & Spin Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-900/90 border border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <RotateCw className={`w-4 h-4 text-amber-300 ${animationsEnabled ? 'animate-flag-rotate' : ''}`} />
            Circular Flag Size:
          </span>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'md', label: 'Medium' },
                { id: 'lg', label: 'Large' },
                { id: 'xl', label: 'XL Hero' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetFlagSize(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  flagSize === opt.id
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-200">Spin Mode:</span>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'rotate', label: '360° Spin' },
                { id: 'coin', label: '3D Coin' },
                { id: 'ring', label: 'Glow Ring' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetFlagSpinStyle(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  flagSpinStyle === opt.id
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gold, cyber, glass, test..."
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
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? `All (${BROADCAST_SETS.length})` : SET_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* 60 Mini-Scoreboard Preview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[440px] overflow-y-auto pr-1">
        {filtered.map((s) => {
          const active = s.id === selectedSetId;
          const ct = s.colorTheme;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSet(s)}
              className={`group rounded-2xl overflow-hidden border-2 text-left transition-all active:scale-[0.98] ${
                active
                  ? 'border-amber-400 ring-2 ring-amber-400/40'
                  : 'border-slate-700/80 hover:border-slate-400'
              }`}
            >
              {/* Mini Broadcast Scoreboard Preview */}
              <div
                className="p-2.5 space-y-1.5 relative"
                style={{
                  background: `linear-gradient(135deg, ${ct.barBgColor} 0%, ${ct.eqBgStart} 100%)`,
                }}
              >
                <div className="flex items-center gap-1.5">
                  {/* Left circular flag dot */}
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 border-2 ${
                      animationsEnabled ? 'animate-flag-rotate' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle, ${ct.batBoxBg}, ${ct.barBgColor})`,
                      borderColor: ct.borderColor,
                    }}
                  />
                  {/* Bat Box */}
                  <div
                    className={`flex-1 h-6 px-1.5 flex items-center justify-center text-[10px] font-black font-broadcast border ${
                      s.scoreStyle === 'capsule'
                        ? 'rounded-full'
                        : s.scoreStyle === 'skew'
                        ? '-skew-x-12 rounded-sm'
                        : s.scoreStyle === 'cyber'
                        ? 'set-clip-cyber'
                        : s.scoreStyle === 'bevel'
                        ? 'set-clip-bevel'
                        : 'rounded'
                    }`}
                    style={{
                      background: ct.batBoxBg,
                      color: ct.scoreTextColor,
                      borderColor: ct.borderColor,
                    }}
                  >
                    128/5
                  </div>
                  {/* Center Badge */}
                  <div
                    className={`shrink-0 flex items-center justify-center text-[8px] font-black bg-white text-red-700 ${badgePreviewClass(
                      s.badgeStyle
                    )}`}
                  >
                    ●
                  </div>
                  {/* Bowl Box */}
                  <div
                    className={`flex-1 h-6 px-1.5 flex items-center justify-center text-[10px] font-black font-broadcast border ${
                      s.scoreStyle === 'capsule'
                        ? 'rounded-full'
                        : s.scoreStyle === 'skew'
                        ? '-skew-x-12 rounded-sm'
                        : s.scoreStyle === 'cyber'
                        ? 'set-clip-cyber'
                        : s.scoreStyle === 'bevel'
                        ? 'set-clip-bevel'
                        : 'rounded'
                    }`}
                    style={{
                      background: ct.bowlBoxBg,
                      color: ct.scoreTextColor,
                      borderColor: ct.borderColor,
                    }}
                  >
                    169-7
                  </div>
                  {/* Right circular flag dot */}
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 border-2 ${
                      animationsEnabled ? 'animate-flag-rotate' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle, ${ct.bowlBoxBg}, ${ct.barBgColor})`,
                      borderColor: ct.borderColor,
                    }}
                  />
                </div>
                {/* Mini Equation + Ticker Strip */}
                <div
                  className="h-2.5 rounded-sm"
                  style={{
                    background: `linear-gradient(90deg, ${ct.eqBgStart}, ${ct.eqBgEnd})`,
                  }}
                />
                {/* Mini 3 Player Cards */}
                <div className="grid grid-cols-3 gap-1">
                  <div
                    className="h-3.5 rounded-sm border"
                    style={{ background: ct.batBoxBg, borderColor: `${ct.borderColor}88` }}
                  />
                  <div
                    className="h-3.5 rounded-sm border-2"
                    style={{ background: ct.eqBgEnd, borderColor: ct.borderColor }}
                  />
                  <div
                    className="h-3.5 rounded-sm border"
                    style={{ background: ct.bowlBoxBg, borderColor: `${ct.borderColor}88` }}
                  />
                </div>

                {active && (
                  <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Card Label */}
              <div className="px-2.5 py-2 bg-slate-900 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white truncate">{s.name}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                  {SCORE_STYLE_LABELS[s.scoreStyle]}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
