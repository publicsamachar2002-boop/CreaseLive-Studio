import { useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Camera,
  CameraOff,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  MessageSquare,
  Mic,
  Mic2,
  MicOff,
  Monitor,
  Palette,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  Type,
  Undo2,
  Upload,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectMode,
  BannerState,
  ExtraType,
  GraphicsSettings,
  MatchState,
  OverlayFontScale,
  StreamOverlayMode,
} from '../types/cricket';
import type { SfxType } from '../utils/soundFx';
import { BackgroundGallery } from './BackgroundGallery';
import { BroadcastSetGallery } from './BroadcastSetGallery';

type StudioCategory = 'score' | 'sets' | 'players' | 'backgrounds' | 'audio' | 'banners' | 'screen';

interface ScoringDeckProps {
  state: MatchState;
  canUndo: boolean;
  cameraActive: boolean;
  micActive: boolean;
  commentarySlot?: ReactNode;
  onScore: (runsBat: number, extraType: ExtraType) => void;
  onOpenWicket: () => void;
  onOpenBowlerModal: () => void;
  onEditPlayerPhoto: (teamId: 'teamA' | 'teamB', playerId: string) => void;
  onEditTeamLogo?: (teamId: 'teamA' | 'teamB') => void;
  onOpenTeamLibrary?: (teamId: 'teamA' | 'teamB', initialTab?: 'create' | 'saved') => void;
  onGoToSquads?: () => void;
  onUndo: () => void;
  onSwapStrike: () => void;
  onChangeStriker: (playerId: string) => void;
  onChangeNonStriker: (playerId: string) => void;
  onChangeBowler: (playerId: string) => void;
  onTriggerBanner: (text: string, tone: BannerState['tone'], flash?: boolean, subtext?: string) => void;
  onPlaySfx: (sfx: SfxType) => void;
  onToggleSound: () => void;
  onToggleAmbience: () => void;
  onAmbienceVolume: (vol: number) => void;
  onSetAspectMode: (mode: AspectMode) => void;
  onSetFontScale: (scale: OverlayFontScale) => void;
  onUpdateGraphics?: (patch: Partial<GraphicsSettings>) => void;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onStartSecondInnings: () => void;
  onSetStreamOverlay: (mode: StreamOverlayMode) => void;
  onPinComment: (handle: string, message: string, isSuperChat: boolean, amount: string) => void;
  onTogglePinnedComment: (visible: boolean) => void;
  onDeleteSavedComment: (id: string) => void;
}

export function ScoringDeck({
  state,
  canUndo,
  cameraActive,
  micActive,
  commentarySlot,
  onScore,
  onOpenWicket,
  onOpenBowlerModal,
  onEditPlayerPhoto,
  onEditTeamLogo,
  onOpenTeamLibrary,
  onGoToSquads,
  onUndo,
  onSwapStrike,
  onChangeStriker,
  onChangeNonStriker,
  onChangeBowler,
  onTriggerBanner,
  onPlaySfx,
  onToggleSound,
  onToggleAmbience,
  onAmbienceVolume,
  onSetAspectMode,
  onSetFontScale,
  onUpdateGraphics,
  onToggleCamera,
  onToggleMic,
  onStartSecondInnings,
  onSetStreamOverlay,
  onPinComment,
  onTogglePinnedComment,
  onDeleteSavedComment,
}: ScoringDeckProps) {
  const battingTeam = state.teams[state.battingTeamId];
  const bowlingTeam = state.teams[state.bowlingTeamId];

  const [category, setCategory] = useState<StudioCategory>('score');
  const [customBanner, setCustomBanner] = useState('');
  const [commentHandle, setCommentHandle] = useState(state.pinnedComment.handle || '@VIEWER');
  const [commentText, setCommentText] = useState('');
  const [isSuperChat, setIsSuperChat] = useState(false);
  const [superAmount, setSuperAmount] = useState('₹100');

  const overEnded =
    state.legalBalls > 0 && state.legalBalls % 6 === 0 && state.currentOverBalls.length === 0;

  const categories: Array<{ id: StudioCategory; label: string; icon: ReactNode; activeCls: string }> = [
    {
      id: 'score',
      label: 'Score',
      icon: <Target className="w-4 h-4" />,
      activeCls: 'bg-amber-400 text-slate-950 border-amber-300',
    },
    {
      id: 'sets',
      label: 'Sets (60)',
      icon: <LayoutGrid className="w-4 h-4" />,
      activeCls: 'bg-indigo-500 text-white border-indigo-300',
    },
    {
      id: 'players',
      label: 'Players & Teams',
      icon: <Users className="w-4 h-4" />,
      activeCls: 'bg-emerald-500 text-slate-950 border-emerald-400',
    },
    {
      id: 'backgrounds',
      label: 'Colors & BGs (64)',
      icon: <Palette className="w-4 h-4" />,
      activeCls: 'bg-pink-500 text-white border-pink-400',
    },
    {
      id: 'audio',
      label: 'Commentary & Sound',
      icon: <Mic2 className="w-4 h-4" />,
      activeCls: 'bg-sky-500 text-slate-950 border-sky-400',
    },
    {
      id: 'banners',
      label: 'Banners & Chat',
      icon: <MessageSquare className="w-4 h-4" />,
      activeCls: 'bg-fuchsia-500 text-white border-fuchsia-400',
    },
    {
      id: 'screen',
      label: 'Size & Camera',
      icon: <Monitor className="w-4 h-4" />,
      activeCls: 'bg-orange-500 text-white border-orange-400',
    },
  ];

  return (
    <div className="space-y-4">
      {/* FIXED BOTTOM STUDIO CATEGORIES BAR (right above main app bottom nav) */}
      <div className="fixed bottom-[64px] inset-x-0 z-30 bg-[#101624]/98 backdrop-blur-lg border-t border-slate-700/80 px-2 py-2 shadow-[0_-6px_22px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1320px] mx-auto flex items-center sm:justify-center gap-1.5 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                category === cat.id
                  ? `${cat.activeCls} shadow-lg`
                  : 'bg-[#121826] border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================= CATEGORY 1: LIVE SCORE ================= */}
      {category === 'score' && (
        <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Live Scoring</h2>
              <p className="text-sm text-slate-300">
                Tap big buttons to add runs, wickets, and extras
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white"
              >
                <Undo2 className="w-4 h-4" />
                Undo
              </button>
              <button
                type="button"
                onClick={onSwapStrike}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-white"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Swap Strike
              </button>
              <button
                type="button"
                onClick={onStartSecondInnings}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                <RotateCcw className="w-4 h-4" />
                {state.inningsNumber === 1 ? 'Start 2nd Innings' : 'New Innings'}
              </button>
            </div>
          </div>

          {overEnded && (
            <div className="px-4 py-3 rounded-xl bg-amber-500/15 border border-amber-400/50 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-200">
              <span className="font-bold">
                Over {Math.floor(state.legalBalls / 6)} finished — select next bowler!
              </span>
              <button
                type="button"
                onClick={onOpenBowlerModal}
                className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 font-black"
              >
                Change Bowler
              </button>
            </div>
          )}

          {/* BIG Run Buttons */}
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
            {[
              { label: '0', sub: 'DOT', runs: 0, cls: 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600' },
              { label: '1', sub: 'RUN', runs: 1, cls: 'bg-slate-800 hover:bg-slate-700 text-white border-slate-500' },
              { label: '2', sub: 'RUNS', runs: 2, cls: 'bg-slate-800 hover:bg-slate-700 text-white border-slate-500' },
              { label: '3', sub: 'RUNS', runs: 3, cls: 'bg-slate-800 hover:bg-slate-700 text-white border-slate-500' },
              { label: '4', sub: 'FOUR', runs: 4, cls: 'bg-blue-600 hover:bg-blue-500 text-white border-blue-400' },
              { label: '6', sub: 'SIX', runs: 6, cls: 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200' },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => onScore(btn.runs, 'none')}
                className={`h-20 rounded-xl border-2 flex flex-col items-center justify-center transition-transform active:scale-95 ${btn.cls}`}
              >
                <span className="font-broadcast text-4xl font-black leading-none">{btn.label}</span>
                <span className="text-xs font-extrabold tracking-wider mt-1">{btn.sub}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={onOpenWicket}
              className="h-20 col-span-2 sm:col-span-1 rounded-xl border-2 border-red-300 bg-red-600 hover:bg-red-500 text-white flex flex-col items-center justify-center transition-transform active:scale-95"
            >
              <span className="font-broadcast text-4xl font-black leading-none">W</span>
              <span className="text-xs font-extrabold tracking-wider mt-1">OUT</span>
            </button>
          </div>

          {/* Extras Row */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => onScore(0, 'wide')}
              className="py-3 rounded-xl text-sm font-bold bg-orange-600/25 hover:bg-orange-600/40 border border-orange-500/60 text-orange-100"
            >
              Wide (+1)
            </button>
            <button
              type="button"
              onClick={() => onScore(0, 'noball')}
              className="py-3 rounded-xl text-sm font-bold bg-orange-600/25 hover:bg-orange-600/40 border border-orange-500/60 text-orange-100"
            >
              No Ball (+1)
            </button>
            <button
              type="button"
              onClick={() => onScore(4, 'noball')}
              className="py-3 rounded-xl text-sm font-bold bg-orange-600/25 hover:bg-orange-600/40 border border-orange-500/60 text-orange-100"
            >
              NB + 4
            </button>
            <button
              type="button"
              onClick={() => onScore(1, 'legbye')}
              className="py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white"
            >
              LB 1
            </button>
            <button
              type="button"
              onClick={() => onScore(1, 'bye')}
              className="py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white"
            >
              Bye 1
            </button>
            <button
              type="button"
              onClick={() => onScore(4, 'bye')}
              className="py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white"
            >
              Bye 4
            </button>
          </div>
        </div>
      )}

      {/* ================= CATEGORY: 60 UNIQUE MATCH DESIGN SETS ================= */}
      {category === 'sets' && (
        <BroadcastSetGallery
          selectedSetId={state.graphics.broadcastSetId}
          flagSize={state.graphics.flagSize}
          flagSpinStyle={state.graphics.flagSpinStyle}
          animationsEnabled={state.graphics.animationsEnabled}
          onSelectSet={(set) =>
            onUpdateGraphics?.({
              broadcastSetId: set.id,
              bgPresetId: set.bgPresetId,
              customBgUrl: undefined,
              autoMatchBgColors: false,
              colorTheme: set.colorTheme,
              flagSpinStyle: set.flagSpinStyle,
            })
          }
          onSetFlagSize={(flagSize) => onUpdateGraphics?.({ flagSize })}
          onSetFlagSpinStyle={(flagSpinStyle) => onUpdateGraphics?.({ flagSpinStyle })}
        />
      )}

      {/* ================= CATEGORY 2: PLAYERS & TEAMS ================= */}
      {category === 'players' && (
        <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-white">Players, Photos &amp; Teams</h2>
            <p className="text-sm text-slate-300">
              Switch batters or bowler, change photos, upload your own team flag/logo, or create a new team
            </p>
          </div>

          {/* Big Quick Team & Custom Logo Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {onEditTeamLogo && (
              <>
                <button
                  type="button"
                  onClick={() => onEditTeamLogo('teamA')}
                  className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold"
                >
                  <Upload className="w-4 h-4" />
                  {state.teams.teamA.shortCode} Flag / Logo
                </button>
                <button
                  type="button"
                  onClick={() => onEditTeamLogo('teamB')}
                  className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold"
                >
                  <Upload className="w-4 h-4" />
                  {state.teams.teamB.shortCode} Flag / Logo
                </button>
              </>
            )}
            {onOpenTeamLibrary && (
              <button
                type="button"
                onClick={() => onOpenTeamLibrary(state.battingTeamId, 'create')}
                className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold"
              >
                <Plus className="w-5 h-5" />
                Create New Team
              </button>
            )}
            {onGoToSquads && (
              <button
                type="button"
                onClick={onGoToSquads}
                className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black"
              >
                <Users className="w-5 h-5" />
                Edit All Players &amp; Teams
              </button>
            )}
          </div>

          {/* Active Players Dropdowns + Photo Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-amber-300">
                On-Strike Batter *
              </label>
              <select
                value={state.strikerId}
                onChange={(e) => onChangeStriker(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-white"
              >
                {battingTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.runs}/{p.balls}){p.isOut ? ' [OUT]' : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onEditPlayerPhoto(state.battingTeamId, state.strikerId)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-amber-300"
              >
                <ImageIcon className="w-4 h-4" />
                Edit Striker Photo
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-sky-300">
                Non-Striker Batter
              </label>
              <select
                value={state.nonStrikerId}
                onChange={(e) => onChangeNonStriker(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-white"
              >
                {battingTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.runs}/{p.balls}){p.isOut ? ' [OUT]' : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onEditPlayerPhoto(state.battingTeamId, state.nonStrikerId)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-sky-300"
              >
                <ImageIcon className="w-4 h-4" />
                Edit Non-Striker Photo
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-fuchsia-300">
                  Current Bowler
                </label>
                <button
                  type="button"
                  onClick={onOpenBowlerModal}
                  className="text-xs font-bold text-fuchsia-300 underline"
                >
                  Change Bowler
                </button>
              </div>
              <select
                value={state.bowlerId}
                onChange={(e) => onChangeBowler(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-white"
              >
                {bowlingTeam.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.wickets}-{p.runsConceded})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onEditPlayerPhoto(state.bowlingTeamId, state.bowlerId)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-fuchsia-300"
              >
                <ImageIcon className="w-4 h-4" />
                Edit Bowler Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CATEGORY 3: COLORS, FLAG SPIN & 64 LIVE BACKGROUNDS ================= */}
      {category === 'backgrounds' && (
        <BackgroundGallery
          selectedBgId={state.graphics.bgPresetId}
          customBgUrl={state.graphics.customBgUrl}
          animationsEnabled={state.graphics.animationsEnabled}
          autoMatchBgColors={state.graphics.autoMatchBgColors}
          colorTheme={state.graphics.colorTheme}
          flagSpinStyle={state.graphics.flagSpinStyle}
          onSelectPreset={(bgPresetId) =>
            onUpdateGraphics?.({ bgPresetId, customBgUrl: undefined })
          }
          onUploadCustomBg={(customBgUrl) => onUpdateGraphics?.({ customBgUrl })}
          onToggleAnimations={() =>
            onUpdateGraphics?.({ animationsEnabled: !state.graphics.animationsEnabled })
          }
          onToggleAutoMatchColors={() =>
            onUpdateGraphics?.({ autoMatchBgColors: !state.graphics.autoMatchBgColors })
          }
          onUpdateColorTheme={(patch) =>
            onUpdateGraphics?.({
              colorTheme: { ...state.graphics.colorTheme, ...patch },
            })
          }
          onSetFlagSpinStyle={(flagSpinStyle) => onUpdateGraphics?.({ flagSpinStyle })}
        />
      )}

      {/* ================= CATEGORY 4: COMMENTARY & GROUND SOUND ================= */}
      {category === 'audio' && (
        <div className="space-y-4">
          {commentarySlot}

          <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Cricket Ground Sound &amp; SFX</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-white"
                >
                  {state.graphics.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-amber-300" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  )}
                  {state.graphics.soundEnabled ? 'SFX ON' : 'SFX OFF'}
                </button>
                <button
                  type="button"
                  onClick={onToggleAmbience}
                  className={`px-4 py-2 rounded-xl text-sm font-bold ${
                    state.graphics.ambienceEnabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
                  }`}
                >
                  {state.graphics.ambienceEnabled ? 'Crowd ON' : 'Start Crowd Sound'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-300">
              <span className="shrink-0 font-semibold">Crowd Volume</span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={state.graphics.ambienceVolume}
                onChange={(e) => onAmbienceVolume(Number(e.target.value))}
                className="flex-1 accent-emerald-400"
              />
              <span className="w-12 text-right tabular-nums text-white font-bold">
                {Math.round(state.graphics.ambienceVolume * 100)}%
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {(
                [
                  { id: 'bat', label: 'Bat Crack' },
                  { id: 'four', label: '4 Roar' },
                  { id: 'six', label: '6 Horn' },
                  { id: 'wicket', label: 'Wicket' },
                  { id: 'cheer', label: 'Cheer' },
                  { id: 'appeal', label: 'Appeal' },
                  { id: 'whistle', label: 'Whistle' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onPlaySfx(s.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-white"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-amber-300" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= CATEGORY 4: BANNERS, OVERLAY & LIVE CHAT ================= */}
      {category === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-lg font-bold text-white">Event Banner &amp; Screen Cards</h3>

            {/* Live Overlay Switcher */}
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-300">Show On Live Screen:</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'none', label: 'Live View' },
                    { id: 'scorecard', label: 'Scorecard' },
                    { id: 'summary', label: 'Summary' },
                    { id: 'equation', label: 'Win %' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetStreamOverlay(opt.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-bold border ${
                      state.graphics.streamOverlayMode === opt.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-white border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <LayoutTemplate className="w-4 h-4" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <p className="text-sm font-semibold text-slate-300">Quick Center Banner:</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { text: 'BALL', tone: 'default' as const, flash: false },
                  { text: 'FREE HIT', tone: 'extra' as const, flash: true },
                  { text: 'APPEAL', tone: 'extra' as const, flash: false },
                  { text: 'THIRD UMP', tone: 'break' as const, flash: true },
                  { text: 'DRINKS', tone: 'break' as const, flash: false },
                  { text: 'TIMEOUT', tone: 'break' as const, flash: false },
                ].map((b) => (
                  <button
                    key={b.text}
                    type="button"
                    onClick={() => onTriggerBanner(b.text, b.tone, b.flash)}
                    className="py-2.5 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white"
                  >
                    {b.text}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={customBanner}
                  onChange={(e) => setCustomBanner(e.target.value)}
                  placeholder="Custom text (e.g., SUPER OVER)"
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customBanner.trim()) return;
                    onTriggerBanner(customBanner.trim().toUpperCase(), 'break', true);
                    setCustomBanner('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black shrink-0"
                >
                  Show
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-amber-300" />
                <h3 className="text-lg font-bold text-white">Pin Viewer Comment</h3>
              </div>
              <button
                type="button"
                onClick={() => onTogglePinnedComment(!state.pinnedComment.visible)}
                className={`px-3 py-1.5 rounded-lg text-sm font-bold ${
                  state.pinnedComment.visible
                    ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                {state.pinnedComment.visible ? 'Shown' : 'Hidden'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={commentHandle}
                onChange={(e) => setCommentHandle(e.target.value)}
                placeholder="@username"
                className="col-span-2 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
              <label className="flex items-center justify-center gap-2 px-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-bold text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSuperChat}
                  onChange={(e) => setIsSuperChat(e.target.checked)}
                  className="accent-amber-400"
                />
                Super
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Paste live chat comment..."
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
              {isSuperChat && (
                <input
                  type="text"
                  value={superAmount}
                  onChange={(e) => setSuperAmount(e.target.value)}
                  className="w-20 px-2 py-2.5 rounded-xl bg-slate-900 border border-amber-500/60 text-sm text-amber-300 font-bold text-center"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  if (!commentText.trim()) return;
                  onPinComment(
                    commentHandle.trim() || '@VIEWER',
                    commentText.trim(),
                    isSuperChat,
                    superAmount.trim()
                  );
                  setCommentText('');
                }}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shrink-0"
              >
                Pin
              </button>
            </div>

            {state.savedComments.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {state.savedComments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onPinComment(c.handle, c.message, Boolean(c.isSuperChat), c.amount || '')
                      }
                      className="flex-1 text-left truncate text-slate-200 hover:text-white"
                    >
                      <span
                        className={
                          c.isSuperChat ? 'text-amber-300 font-bold' : 'text-sky-300 font-bold'
                        }
                      >
                        {c.handle}
                      </span>{' '}
                      {c.message}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedComment(c.id)}
                      className="text-slate-500 hover:text-red-400 shrink-0"
                      aria-label="Delete comment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= CATEGORY 5: SCREEN SIZE & CAMERA ================= */}
      {category === 'screen' && (
        <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-white mb-3">Choose Live Video Size</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: '1:1' as const, label: '1:1 Square', sub: 'Pinned top + editing below', icon: <Monitor className="w-5 h-5" /> },
                { id: '9:16' as const, label: '9:16 Shorts / TikTok', sub: 'Vertical mobile screen share', icon: <Smartphone className="w-5 h-5" /> },
                { id: '16:9' as const, label: '16:9 YouTube Live', sub: 'Wide landscape broadcast', icon: <Monitor className="w-5 h-5" /> },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetAspectMode(opt.id)}
                  className={`p-4 rounded-xl border-2 text-left flex items-center gap-3 transition-colors ${
                    state.graphics.aspectMode === opt.id
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-white border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {opt.icon}
                  <div>
                    <p className="text-base font-black leading-tight">{opt.label}</p>
                    <p
                      className={`text-xs mt-0.5 ${
                        state.graphics.aspectMode === opt.id ? 'text-slate-800' : 'text-slate-400'
                      }`}
                    >
                      {opt.sub}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Screen Text / Font Size Option */}
          <div className="pt-4 border-t border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Type className="w-5 h-5 text-amber-300" />
              <h3 className="text-lg font-bold text-white">Live Screen Font Size (1:1 Text)</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'normal' as const, label: 'Normal', sub: 'Standard text' },
                { id: 'large' as const, label: 'Large', sub: 'Big & crisp' },
                { id: 'xlarge' as const, label: 'Extra Large', sub: 'Max phone readability' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetFontScale(opt.id)}
                  className={`p-3.5 rounded-xl border-2 text-center transition-colors ${
                    state.graphics.overlayFontScale === opt.id
                      ? 'bg-sky-500 text-slate-950 border-sky-200'
                      : 'bg-slate-900 text-white border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <p className="text-base font-black leading-tight">{opt.label}</p>
                  <p
                    className={`text-xs mt-0.5 ${
                      state.graphics.overlayFontScale === opt.id ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {opt.sub}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleCamera}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold ${
                cameraActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              {cameraActive ? <CameraOff className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
              {cameraActive ? 'Stop Camera' : 'Start Camera'}
            </button>
            <button
              type="button"
              onClick={onToggleMic}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-white"
            >
              {micActive ? (
                <Mic className="w-5 h-5 text-emerald-400" />
              ) : (
                <MicOff className="w-5 h-5 text-red-400" />
              )}
              {micActive ? 'Mic ON' : 'Mic OFF'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateGraphics?.({ animationsEnabled: !state.graphics.animationsEnabled })
              }
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold ${
                state.graphics.animationsEnabled
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              {state.graphics.animationsEnabled ? 'Score Animation ON' : 'Score Animation OFF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
